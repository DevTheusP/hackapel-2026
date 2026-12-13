import { Alert, Linking, Pressable, StyleSheet, View } from 'react-native';
import type { Chamado, Pessoa } from '../api/tipos';
import { useApp } from '../Contexto';
import { Icone } from '../icones';
import { MapaOffline } from '../mapa/MapaOffline';
import { useNavegacao } from '../navegacao';
import { Aviso, Botao, Cartao, cor, Secao, Selo, Tela, Texto } from '../ui';
import { mascaraTelefone } from './telefone';

const quando = (iso: string) =>
  new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

const hora = (iso: string) =>
  new Date(iso).toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });

const ACAO = {
  retirada_antecipada: 'Ajudar a sair de casa antes da água chegar',
  checagem_pos_evento: 'Ver como a pessoa está depois da tempestade',
};

const comIdade = (p: Pessoa) => (p.idade === null ? p.nome : `${p.nome}, ${p.idade} anos`);

function condicoes(p: Pessoa): string[] {
  return [
    p.mora_sozinho && 'Mora sozinha',
    p.acamado && 'Acamada',
    p.mobilidade_reduzida && 'Dificuldade para andar',
    p.deficiencia && 'Tem deficiência',
  ].filter((x): x is string => Boolean(x));
}

/** "Rua X, 12 · Laranjal" já traz o bairro: não repete a zona. */
function endereco(c: Chamado): string {
  const rua = c.vulneravel?.endereco ?? c.endereco;
  if (!rua) return c.zona_nome ?? 'Sem endereço';
  if (!c.zona_nome || rua.includes(c.zona_nome)) return rua;
  return `${rua} · ${c.zona_nome}`;
}

function SeloInteresse({ c }: { c: Chamado }) {
  const n = c.interessados;
  if (c.eu_tenho_interesse)
    return (
      <Selo tipo="verde" icone="certo">
        {n > 1 ? `Você e mais ${n - 1} vão` : 'Você vai'}
      </Selo>
    );
  if (n === 0) return <Selo tipo="laranja">Ninguém vai ainda</Selo>;
  return <Selo tipo="cinza">{n === 1 ? '1 pessoa vai' : `${n} pessoas vão`}</Selo>;
}

/** Motivos que o cartão ainda não mostra (a idade já está no nome; "ninguém vai" no selo). */
function motivos(c: Chamado): string[] {
  return (c.prioridade?.motivos ?? []).filter(
    (m) => !/ anos$/.test(m) && m !== 'Ninguém vai ainda',
  );
}

function SeloPrioridade({ c }: { c: Chamado }) {
  const nivel = c.prioridade?.nivel;
  if (nivel === 'vida')
    return (
      <Selo tipo="laranja" icone="alerta">
        Prioridade máxima
      </Selo>
    );
  if (nivel === 'alta') return <Selo tipo="amarelo">Prioridade alta</Selo>;
  if (nivel === 'baixa')
    return (
      <Selo tipo="verde" icone="certo">
        Visitada: está bem
      </Selo>
    );
  return null;
}

const bloqueado = (c: Chamado) => c.liberado_em !== null && new Date(c.liberado_em) > new Date();

function CartaoChamado({ c }: { c: Chamado }) {
  const { ir } = useNavegacao();
  const p = c.vulneravel;
  const busca = c.origem === 'busca_ativa' && p;
  const porque = motivos(c);
  const detalhe = porque.length
    ? porque.join(' · ')
    : p
      ? condicoes(p).join(' · ') || ACAO[c.acao]
      : c.descricao;
  return (
    <Cartao onPress={() => ir({ tela: 'chamado', chamado: c })}>
      <Texto tipo="grande" style={{ fontWeight: '700' }}>
        {busca ? comIdade(p) : c.titulo}
      </Texto>
      {detalhe !== '' && <Texto numberOfLines={2}>{detalhe}</Texto>}
      <View style={s.linhaIcone}>
        <Icone nome="local" cor={cor.sec} tamanho={17} />
        <Texto tipo="sec" style={{ flex: 1 }} numberOfLines={1}>
          {endereco(c)}
        </Texto>
      </View>
      <View style={s.selos}>
        <SeloPrioridade c={c} />
        {(!c.eu_tenho_interesse || c.interessados > 1) && <SeloInteresse c={c} />}
        {bloqueado(c) && (
          <Selo tipo="amarelo" icone="relogio">
            {`Só depois das ${hora(c.liberado_em!)}`}
          </Selo>
        )}
      </View>
    </Cartao>
  );
}

function Grupo({ titulo, ajuda, lista }: { titulo: string; ajuda?: string; lista: Chamado[] }) {
  if (!lista.length) return null;
  return (
    <>
      <Secao titulo={titulo} ajuda={ajuda} />
      {lista.map((c) => (
        <CartaoChamado key={c.id} c={c} />
      ))}
    </>
  );
}

function BotaoConta() {
  const { ir } = useNavegacao();
  return (
    <Pressable
      onPress={() => ir({ tela: 'conta' })}
      accessibilityRole="button"
      accessibilityLabel="Minha conta"
      hitSlop={8}
      style={({ pressed }) => [s.conta, pressed && { backgroundColor: cor.azulFundo }]}
    >
      <Icone nome="pessoa" cor={cor.azul} tamanho={22} />
    </Pressable>
  );
}

export function ListaChamados() {
  const { chamados, baixado_em, sincronizar, sincronizando, eu } = useApp();
  const meus = chamados.filter((c) => c.eu_tenho_interesse);
  const outros = chamados.filter((c) => !c.eu_tenho_interesse);
  const buscas = outros.filter((c) => c.origem === 'busca_ativa');
  const pedidos = outros.filter((c) => c.origem !== 'busca_ativa');
  const primeiroNome = eu?.nome.split(' ')[0];
  return (
    <Tela titulo="Chamados" aoAtualizar={sincronizar} acao={<BotaoConta />}>
      <Texto tipo="sec" style={{ marginTop: -8 }}>
        {primeiroNome ? `Olá, ${primeiroNome}. ` : ''}
        {sincronizando
          ? 'Atualizando…'
          : baixado_em
            ? `Atualizado às ${hora(baixado_em)}. Puxe para baixo para atualizar.`
            : 'Nada baixado ainda.'}
      </Texto>
      {!chamados.length && (
        <Aviso tipo="azul">
          <Texto tipo="grande">Nenhum chamado agora</Texto>
          <Texto>Quando a Defesa Civil abrir um perto de você, ele aparece aqui.</Texto>
        </Aviso>
      )}
      <Grupo
        titulo="Você vai"
        ajuda="Na ordem de prioridade: quem corre mais risco vem primeiro."
        lista={meus}
      />
      <Grupo
        titulo="Buscas ativas"
        ajuda="Moradores fora do digital: não pediram ajuda, mas podem precisar. Quem corre mais risco vem primeiro."
        lista={buscas}
      />
      <Grupo titulo="Pedidos de ajuda" lista={pedidos} />
    </Tela>
  );
}

export function DetalheChamado({ inicial }: { inicial: Chamado }) {
  const { chamados, registrar, fila } = useApp();
  const { ir, voltar, recomecar } = useNavegacao();
  const c = chamados.find((x) => x.id === inicial.id);
  const { vulneravel: p, ...dados } = c ?? inicial;
  const ponto = p ?? (dados.lat !== null && dados.lon !== null ? dados : null);

  if (!c)
    return (
      <Tela titulo={inicial.titulo} secao="Chamado" aoVoltar={voltar}>
        <Aviso tipo="azul">Este chamado foi concluído ou saiu da lista.</Aviso>
      </Tela>
    );

  const visitaNaFila = fila.some(
    (i) => i.chamado_id === c.id && i.tipo === 'ninguem_atendeu' && !i.erro,
  );
  const vou = c.eu_tenho_interesse;
  const ninguemAtendeu = () =>
    Alert.alert(
      'Ninguém atendeu?',
      `Confirme só se você foi até a casa. A visita a ${p!.nome} termina como inconclusiva e não vai para a Defesa Civil. Se chegar outro chamado na área, ${p!.nome} entra de novo na busca ativa.`,
      [
        { text: 'Voltar', style: 'cancel' },
        {
          text: 'Confirmar',
          onPress: () => {
            void registrar(c, { tipo: 'ninguem_atendeu', dados: null });
            recomecar({ tela: 'chamados' });
          },
        },
      ],
    );
  const lista = p ? condicoes(p) : [];

  return (
    <Tela
      titulo={p ? comIdade(p) : c.titulo}
      secao={c.origem === 'busca_ativa' ? 'Busca ativa' : 'Pedido de ajuda'}
      aoVoltar={voltar}
      rodape={
        vou ? (
          <>
            <Botao icone="video" onPress={() => ir({ tela: 'relato', chamado: c })}>
              Cheguei: registrar a visita
            </Botao>
            <View style={s.lado}>
              {p && !visitaNaFila && (
                <Botao tipo="secundario" compacto icone="porta" onPress={ninguemAtendeu}>
                  Ninguém atendeu
                </Botao>
              )}
              <Botao
                tipo="secundario"
                compacto
                onPress={() =>
                  void registrar(c, {
                    tipo: 'interesse',
                    dados: { interesse: false },
                  })
                }
              >
                Não vou mais
              </Botao>
            </View>
          </>
        ) : (
          <>
            <Botao
              icone="certo"
              onPress={() => void registrar(c, { tipo: 'interesse', dados: { interesse: true } })}
            >
              Eu vou
            </Botao>
            {p && !visitaNaFila && (
              <Botao tipo="liso" icone="porta" onPress={ninguemAtendeu}>
                Ninguém atendeu
              </Botao>
            )}
          </>
        )
      }
    >
      <View style={{ gap: 10 }}>
        <Texto tipo="grande" style={s.acao}>
          {p ? ACAO[c.acao] : c.titulo}
        </Texto>
        <View style={s.selos}>
          <SeloInteresse c={c} />
          {c.origem === 'busca_ativa' && <Selo tipo="azul">Não pediu ajuda</Selo>}
        </View>
      </View>
      {visitaNaFila && (
        <Aviso tipo="azul">Visita sem resposta salva como inconclusiva. Não vai para a Defesa Civil.</Aviso>
      )}
      {bloqueado(c) && (
        <Aviso tipo="amarelo">
          <Texto tipo="forte">Liberado a partir de {quando(c.liberado_em!)}</Texto>
          <Texto>Não saia antes disso: ainda há risco.</Texto>
        </Aviso>
      )}
      {(c.prioridade?.nivel === 'vida' || c.prioridade?.nivel === 'alta') && (
        <Aviso tipo={c.prioridade.nivel === 'vida' ? 'laranja' : 'amarelo'}>
          <View style={s.linhaIcone}>
            <Icone nome="alerta" cor={cor.erro} tamanho={20} />
            <Texto tipo="forte">
              {c.prioridade.nivel === 'vida' ? 'Prioridade máxima' : 'Prioridade alta'}
            </Texto>
          </View>
          <Texto>{motivos(c).join(' · ')}</Texto>
        </Aviso>
      )}
      {p && <AntesDeIr p={p} />}
      {p && (p.observacao || lista.length > 0) && (
        <Cartao>
          <Texto tipo="forte">Antes de bater na porta</Texto>
          {p.observacao && <Texto tipo="grande">{p.observacao}</Texto>}
          {lista.length > 0 && (
            <View style={s.selos}>
              {lista.map((t) => (
                <Selo key={t} tipo="cinza">
                  {t}
                </Selo>
              ))}
            </View>
          )}
        </Cartao>
      )}
      <Cartao>
        <Texto tipo="forte">Onde</Texto>
        <Texto tipo="grande">{endereco(c)}</Texto>

        {ponto && ponto.lat !== null && ponto.lon !== null && (
          <MapaOffline lat={ponto.lat} lon={ponto.lon} />
        )}
        {ponto && (
          <View style={s.lado}>
            <Botao
              tipo="secundario"
              compacto
              icone="local"
              onPress={() => void abrirEmOutroApp(ponto)}
            >
              Rota em outro app
            </Botao>
          </View>
        )}
      </Cartao>
      {c.origem === 'busca_ativa'
        ? c.chamado_origem_titulo && (
            <Texto tipo="sec">Por que esta visita: {c.chamado_origem_titulo}</Texto>
          )
        : p &&
          c.descricao !== '' && (
            <Cartao>
              <Texto tipo="forte">{c.titulo}</Texto>
              <Texto>{c.descricao}</Texto>
            </Cartao>
          )}
      {!p && c.descricao !== '' && <Texto>{c.descricao}</Texto>}
      <View style={s.linhaIcone}>
        <Icone nome="alerta" cor={cor.sec} tamanho={17} />
        <Texto tipo="sec" style={{ flex: 1 }}>
          Sua segurança vem primeiro. Não entre em área de risco. Em emergência, ligue 199.
        </Texto>
      </View>
    </Tela>
  );
}

/**
 * O apoio (familiar ou vizinho, opcional) serve para checar antes de gastar a ida.
 * O app nunca liga nem avisa ninguém sozinho: o botão só abre o discador.
 */
function AntesDeIr({ p }: { p: Pessoa }) {
  const contato = p.apoio_contato;
  if (!contato && !p.apoio_nome)
    return (
      <Aviso tipo="azul">
        <Texto tipo="forte">Sem apoio: vá direto até a casa.</Texto>
      </Aviso>
    );
  const quem = [p.apoio_nome, contato && mascaraTelefone(contato)].filter(Boolean).join(' · ');
  return (
    <Aviso tipo="amarelo">
      <Texto tipo="forte">
        {contato
          ? 'Ligue para o apoio antes de ir. Se ninguém atender, vá até a casa.'
          : 'Apoio sem telefone: vá até a casa.'}
      </Texto>
      <Texto>Apoio (familiar ou vizinho): {quem}</Texto>
      {contato && (
        <Botao
          tipo="secundario"
          compacto
          icone="telefone"
          onPress={() => void Linking.openURL(`tel:${contato.replace(/[^0-9+]/g, '')}`)}
        >
          Ligar para o apoio
        </Botao>
      )}
    </Aviso>
  );
}

const s = StyleSheet.create({
  linhaIcone: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  selos: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  lado: { flexDirection: 'row', gap: 8 },
  acao: { color: cor.sec },
  conta: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: cor.linha,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

/** Abre o app de mapas do celular (rota, inclusive offline se ele tiver o mapa baixado). */
async function abrirEmOutroApp({ lat, lon }: { lat: number | null; lon: number | null }) {
  const geo = `geo:${lat},${lon}?q=${lat},${lon}`;
  try {
    await Linking.openURL(geo);
  } catch {
    await Linking.openURL(
      `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=18/${lat}/${lon}`,
    );
  }
}
