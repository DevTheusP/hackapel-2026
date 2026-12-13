import { Alert, StyleSheet, View } from 'react-native';
import { useApp } from '../Contexto';
import { Icone, type NomeIcone } from '../icones';
import { useNavegacao } from '../navegacao';
import type { ItemDaFila } from '../offline/banco';
import { Aviso, Botao, Cartao, cor, emMB, Erro, Secao, Selo, Tela, Texto, useAcao } from '../ui';

type TipoSelo = Parameters<typeof Selo>[0]['tipo'];

const quando = (iso: string) =>
  new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

function descrever(i: ItemDaFila): { icone: NomeIcone; texto: string } {
  if (i.tipo === 'interesse')
    return { icone: 'certo', texto: i.dados.interesse ? 'Confirmou que vai' : 'Desmarcou ida' };
  if (i.tipo === 'ninguem_atendeu') return { icone: 'porta', texto: 'Ninguém atendeu na visita' };
  return i.dados.video_local
    ? {
        icone: 'video',
        texto: `Relato em vídeo · ${i.dados.video_segundos} s (${emMB(i.dados.bytes)})`,
      }
    : { icone: 'escrever', texto: 'Relato escrito' };
}

function estadoDoItem(
  i: ItemDaFila,
  online: boolean,
  sincronizando: boolean,
): { tipo: TipoSelo; icone: NomeIcone; rotulo: string } {
  if (i.erro) return { tipo: 'laranja', icone: 'alerta', rotulo: 'Não aceito' };
  if (!online) return { tipo: 'amarelo', icone: 'semSinal', rotulo: 'Esperando sinal' };
  if (sincronizando) return { tipo: 'azul', icone: 'enviando', rotulo: 'Enviando' };
  return { tipo: 'azul', icone: 'relogio', rotulo: 'Na fila' };
}

function explicarErro(erro: string): string {
  const e = erro.trim();
  if (/não está mais no celular/i.test(e))
    return 'O vídeo não está mais salvo neste celular. Apague este item e grave um novo relato no chamado.';
  if (/passa de 10\s*mb|muito grande|413/i.test(e))
    return 'O vídeo passou do limite de 10 MB. Apague este item e grave um vídeo mais curto (até 1 minuto).';
  if (/vídeo não subiu|vídeo não chegou|continua no celular/i.test(e))
    return 'Não deu para enviar o vídeo, mas ele continua salvo no celular. Quando o sinal melhorar, toque em "Tentar de novo".';
  if (/conclu[íi]d|encerrad|não existe mais/i.test(e))
    return 'Este chamado já foi encerrado pela Defesa Civil. Você pode apagar este item da fila.';
  if (/outra pessoa/i.test(e))
    return 'Este registro já foi enviado por outro voluntário. Você pode apagar este item da fila.';
  const frase = e.charAt(0).toUpperCase() + e.slice(1).replace(/\.+$/, '');
  return `${frase}. Toque em "Tentar de novo" ou apague este item se não precisar mais enviar.`;
}

function CartaoItem({
  item,
  online,
  sincronizando,
  aoTentarDeNovo,
  aoApagar,
}: {
  item: ItemDaFila;
  online: boolean;
  sincronizando: boolean;
  aoTentarDeNovo: () => void;
  aoApagar: () => void;
}) {
  const estado = estadoDoItem(item, online, sincronizando);
  const detalhe = descrever(item);
  return (
    <Cartao>
      <View style={s.topoCartao}>
        <Selo tipo={estado.tipo} icone={estado.icone}>
          {estado.rotulo}
        </Selo>
        <Texto tipo="sec" style={s.hora}>
          {quando(item.criado_em)}
        </Texto>
      </View>
      <Texto tipo="forte">{item.titulo}</Texto>
      <View style={s.linhaIcone}>
        <Icone nome={detalhe.icone} cor={cor.sec} tamanho={17} />
        <Texto tipo="sec" style={{ flex: 1 }}>
          {detalhe.texto}
        </Texto>
      </View>
      {item.erro && (
        <>
          <Aviso tipo="laranja">
            <Texto style={s.textoErro}>{explicarErro(item.erro)}</Texto>
          </Aviso>
          <View style={s.lado}>
            <Botao tipo="secundario" compacto icone="enviando" onPress={aoTentarDeNovo}>
              Tentar de novo
            </Botao>
            <Botao tipo="liso" compacto icone="fechar" onPress={aoApagar}>
              Apagar
            </Botao>
          </View>
        </>
      )}
    </Cartao>
  );
}

export function Fila() {
  const { fila, online, sincronizando, sincronizar, tentarDeNovo, descartar } = useApp();
  const { voltar } = useNavegacao();
  const { erro, executar } = useAcao();
  const recusados = fila.filter((i) => i.erro);
  const esperando = fila.filter((i) => !i.erro);
  const temEsperando = esperando.length > 0;

  const confirmarApagar = (item: ItemDaFila) =>
    Alert.alert('Apagar este item?', 'O que está guardado neste celular será perdido.', [
      { text: 'Voltar', style: 'cancel' },
      { text: 'Apagar', style: 'destructive', onPress: () => void executar(() => descartar(item)) },
    ]);

  const renderItem = (item: ItemDaFila) => (
    <CartaoItem
      key={item.id}
      item={item}
      online={online}
      sincronizando={sincronizando}
      aoTentarDeNovo={() => void executar(() => tentarDeNovo(item))}
      aoApagar={() => confirmarApagar(item)}
    />
  );

  return (
    <Tela
      titulo={fila.length ? 'O que falta enviar' : 'Envios'}
      secao={fila.length ? 'Envios' : undefined}
      aoVoltar={voltar}
      faixa={false}
      rodape={
        temEsperando ? (
          <Botao
            ocupado={sincronizando}
            desligado={!online}
            icone={online ? 'enviando' : 'semSinal'}
            onPress={() => void sincronizar()}
          >
            {sincronizando ? 'Enviando…' : online ? 'Enviar agora' : 'Esperando sinal'}
          </Botao>
        ) : (
          <Botao tipo="secundario" icone="voltar" onPress={voltar}>
            Voltar
          </Botao>
        )
      }
    >
      <Erro>{erro}</Erro>
      {!fila.length ? (
        <View style={s.vazio}>
          <View style={s.certo}>
            <Icone nome="certo" cor={cor.verde} tamanho={40} traco={2.6} />
          </View>
          <Texto tipo="titulo" style={s.centralizado}>
            Tudo enviado
          </Texto>
          <Texto tipo="sec" style={s.centralizado}>
            Todos os seus relatos e registros já chegaram à Defesa Civil.
          </Texto>
        </View>
      ) : recusados.length > 0 && esperando.length > 0 ? (
        <>
          <Secao
            titulo="Precisam de você"
            ajuda="Não foram aceitos pela Defesa Civil e precisam da sua ação."
          />
          {recusados.map(renderItem)}
          <Secao
            titulo="Esperando envio"
            ajuda={
              online
                ? 'Serão enviados na ordem em que você salvou.'
                : 'Ficam guardados neste celular e sobem sozinhos quando o sinal voltar.'
            }
          />
          {esperando.map(renderItem)}
        </>
      ) : (
        <>
          <Texto tipo="sec">
            {recusados.length > 0
              ? 'Estes itens não foram aceitos pela Defesa Civil. Veja o motivo em cada um para tentar de novo ou apagar.'
              : online
                ? 'Estes itens estão na fila e serão enviados na ordem em que você salvou.'
                : 'Tudo está guardado neste celular. Enviamos sozinho assim que o sinal voltar.'}
          </Texto>
          {(recusados.length > 0 ? recusados : esperando).map(renderItem)}
        </>
      )}
    </Tela>
  );
}

const s = StyleSheet.create({
  topoCartao: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    flexWrap: 'wrap',
  },
  hora: { fontSize: 13 },
  linhaIcone: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  textoErro: { color: cor.erro, fontSize: 15, lineHeight: 21 },
  lado: { flexDirection: 'row', gap: 8 },
  vazio: { alignItems: 'center', gap: 12, paddingTop: 32, paddingHorizontal: 8 },
  certo: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: cor.verdeFundo,
  },
  centralizado: { textAlign: 'center' },
});
