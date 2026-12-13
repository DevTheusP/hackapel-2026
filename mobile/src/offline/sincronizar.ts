import { api, API_URL, ErroDaApi } from '../api/cliente';
import { apagarVideo, existeVideo, subirVideo } from './arquivos';
import {
  atualizarDados,
  lerFila,
  marcarErro,
  tirarDaFila,
  type BancoOffline,
  type ItemDaFila,
  type ItemRelato,
} from './banco';

export type Resultado = {
  avisos: string[];
  /** Por que parou antes do fim. O que sobrou continua na fila. */
  parou: ErroDaApi | null;
};

/** Pode dar certo mais tarde: o item fica na fila e a ordem é mantida. */
const tentarDepois = (status: number) =>
  status === 0 || status === 401 || status === 403 || status === 408 || status === 429 || status >= 500;

/** Envia a fila, um item por vez e na ordem. O `id` de cada item evita duplicar no servidor. */
export async function enviarFila(db: BancoOffline, token: string): Promise<Resultado> {
  const resultado: Resultado = { avisos: [], parou: null };
  for (const item of await lerFila(db)) {
    if (item.erro) continue;
    try {
      await enviar(db, item, token);
      await concluir(db, item);
      if (item.tipo === 'relato') resultado.avisos.push(`Relato de "${item.titulo}": Enviado. A Defesa Civil vai analisar.`);
    } catch (e) {
      const erro = e instanceof ErroDaApi ? e : new ErroDaApi(0, 'Não deu para enviar agora');
      if (erro.status === 404) {
        await concluir(db, item);
        resultado.avisos.push(`"${item.titulo}" não existe mais. O que estava na fila foi apagado.`);
      } else if (tentarDepois(erro.status)) {
        resultado.parou = erro;
        break;
      } else {
        await marcarErro(db, item.id, erro.message);
        resultado.avisos.push(`"${item.titulo}" não foi aceito: ${erro.message}`);
      }
    }
  }
  return resultado;
}

async function concluir(db: BancoOffline, item: ItemDaFila) {
  await tirarDaFila(db, item.id);
  if (item.tipo === 'relato') apagarVideo(item.dados.video_local);
}

async function enviar(db: BancoOffline, item: ItemDaFila, token: string) {
  const { chamado_id, id, criado_em } = item;
  if (item.tipo === 'interesse')
    await api(`/chamados/${chamado_id}/interesse`, { metodo: 'PUT', corpo: item.dados, token });
  else if (item.tipo === 'ninguem_atendeu')
    await api(`/chamados/${chamado_id}/ninguem-atendeu`, {
      metodo: 'POST',
      corpo: { id, criado_em },
      token,
    });
  else await enviarRelato(db, item, token);
}

/** 1) pede a URL assinada; 2) sobe o vídeo; 3) manda os metadados. */
async function enviarRelato(db: BancoOffline, item: ItemRelato, token: string) {
  const { id, chamado_id, criado_em } = item;
  let { dados } = item;
  if (dados.video_local && !dados.video_chave) {
    if (!existeVideo(dados.video_local)) throw new ErroDaApi(422, 'o vídeo não está mais no celular');
    const { url, chave } = await api<{ url: string; chave: string }>(`/relatos/${id}/upload`, {
      metodo: 'POST',
      corpo: {
        chamado_id,
        content_type: 'video/mp4',
        bytes: dados.bytes,
        segundos: dados.video_segundos,
      },
      token,
    });
    const status = await subirVideo(
      dados.video_local,
      url.startsWith('/') ? `${API_URL}${url}` : url,
    );
    if (status === 413) throw new ErroDaApi(413, 'o vídeo passa de 10 MB');
    // Endereço vencido ou storage fora do ar: recomeça do passo 1 na próxima vez
    if (status < 200 || status > 299) throw new ErroDaApi(0, 'O vídeo não subiu. Tentaremos de novo.');
    dados = { ...dados, video_chave: chave };
    await atualizarDados(db, id, dados);
  }
  try {
    await api('/relatos', {
      metodo: 'POST',
      corpo: {
        id,
        chamado_id,
        criado_em,
        lat: dados.lat,
        lon: dados.lon,
        texto: dados.texto,
        video_chave: dados.video_chave,
        video_segundos: dados.video_segundos,
      },
      token,
    });
  } catch (e) {
    if (e instanceof ErroDaApi && e.status === 409 && dados.video_chave) {
      // O storage perdeu o vídeo: sobe de novo na próxima vez
      await atualizarDados(db, id, { ...dados, video_chave: null });
      throw new ErroDaApi(0, e.message);
    }
    throw e;
  }
}
