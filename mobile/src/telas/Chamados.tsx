import { Alert, Linking, View } from 'react-native';
import type { Chamado, Pessoa } from '../api/tipos';
import { useApp } from '../Contexto';
import { useNavegacao } from '../navegacao';
import { Aviso, Botao, Cartao, cor, Tela, Texto } from '../ui';

const quando = (iso: string) =>
  new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

const ACAO = {
  retirada_antecipada: 'Ajudar a sair de casa antes da água chegar',
  checagem_pos_evento: 'Ver como a pessoa está depois da tempestade',
};

const comIdade = (p: Pessoa) => (p.idade === null ? p.nome : `${p.nome}, ${p.idade} anos`);

function condicoes(p: Pessoa): string {
  const lista = [
    p.mora_sozinho && 'mora sozinha',
    p.acamado && 'acamada',
    p.mobilidade_reduzida && 'tem dificuldade para andar',
    p.deficiencia && 'tem deficiência',
  ].filter(Boolean);
  const texto = lista.join(', ');
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function Interessados({ c }: { c: Chamado }) {
  const n = c.interessados;
  const texto = c.eu_tenho_interesse
    ? n > 1
      ? `Você e mais ${n - 1} vão`
      : 'Você vai'
    : n === 0
      ? 'Ninguém vai ainda'
      : n === 1
        ? '1 pessoa vai'
        : `${n} pessoas vão`;
  return (
    <Texto
      tipo="forte"
      style={{ color: c.eu_tenho_interesse ? cor.verde : n === 0 ? cor.acao : cor.tinta }}
    >
      {texto}
    </Texto>
  );
}

const SeloBusca = () => (
  <View
    style={{
      alignSelf: 'flex-start',
      backgroundColor: cor.azulFundo,
      borderRadius: 8,
      paddingHorizontal: 10,
      paddingVertical: 4,
    }}
  >
    <Texto tipo="sec" style={{ color: cor.azul, fontWeight: '600', fontSize: 14 }}>
      Busca ativa: esta pessoa não pediu ajuda
    </Texto>
  </View>
);

const bloqueado = (c: Chamado) => c.liberado_em !== null && new Date(c.liberado_em) > new Date();

export function ListaChamados() {
  const { chamados, baixado_em, fila, sincronizar, sincronizando } = useApp();
  const { ir } = useNavegacao();
  return (
    <Tela
      titulo="Chamados"
      aoAtualizar={sincronizar}
      rodape={
        <>
          {fila.length > 0 && (
            <Botao onPress={() => ir({ tela: 'fila' })}>
              {fila.length === 1 ? 'Ver 1 item na fila' : `Ver ${fila.length} itens na fila`}
            </Botao>
          )}
          <Botao tipo="liso" onPress={() => ir({ tela: 'conta' })}>
            Minha conta
          </Botao>
        </>
      }
    >
      <Texto tipo="sec">
        {baixado_em ? `Salvos no celular em ${quando(baixado_em)}` : 'Nada baixado ainda'}
        {sincronizando ? ' · atualizando…' : ''}
      </Texto>
      {!chamados.length && (
        <Aviso tipo="azul">
          <Texto tipo="grande">Nenhum chamado agora</Texto>
          <Texto>Quando houver, ele aparece aqui. Puxe a tela para baixo para atualizar.</Texto>
        </Aviso>
      )}
      {chamados.map((c) => (
        <Cartao key={c.id} onPress={() => ir({ tela: 'chamado', chamado: c })}>
          {c.origem === 'busca_ativa' && <SeloBusca />}
          <Texto tipo="grande" style={{ fontWeight: '600' }}>
            {c.vulneravel && c.origem === 'busca_ativa' ? comIdade(c.vulneravel) : c.titulo}
          </Texto>
          {c.vulneravel ? (
            <Texto>{condicoes(c.vulneravel) || ACAO[c.acao]}</Texto>
          ) : (
            <Texto numberOfLines={2}>{c.descricao}</Texto>
          )}
          <Texto tipo="sec">
            {[c.endereco, c.zona_nome].filter(Boolean).join(' · ') || 'Sem endereço'}
          </Texto>
          {bloqueado(c) && (
            <Texto style={{ color: cor.acao }}>Não vá antes de {quando(c.liberado_em!)}</Texto>
          )}
          <Interessados c={c} />
        </Cartao>
      ))}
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
      <Tela titulo={inicial.titulo} aoVoltar={voltar}>
        <Aviso tipo="azul">Este chamado foi concluído ou saiu da lista.</Aviso>
      </Tela>
    );

  const visitaNaFila = fila.some(
    (i) => i.chamado_id === c.id && i.tipo === 'ninguem_atendeu' && !i.erro,
  );
  const ninguemAtendeu = () =>
    Alert.alert(
      'Ninguém atendeu?',
      `Confirme só se você foi até a casa. ${p!.nome} continua no mapa. A Defesa Civil receberá a sugestão de marcar a visita como inconclusiva e fazer uma nova visita.`,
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

  return (
    <Tela
      titulo={p ? comIdade(p) : c.titulo}
      secao="Chamados"
      aoVoltar={voltar}
      rodape={
        <>
          {c.eu_tenho_interesse ? (
            <Botao onPress={() => ir({ tela: 'relato', chamado: c })}>Cheguei, fazer relato</Botao>
          ) : (
            <Botao
              onPress={() => void registrar(c, { tipo: 'interesse', dados: { interesse: true } })}
            >
              Eu vou
            </Botao>
          )}
          {p && !visitaNaFila && (
            <Botao tipo="secundario" onPress={ninguemAtendeu}>
              Ninguém atendeu
            </Botao>
          )}
          {c.eu_tenho_interesse && (
            <Botao
              tipo="liso"
              onPress={() => void registrar(c, { tipo: 'interesse', dados: { interesse: false } })}
            >
              Não vou mais
            </Botao>
          )}
        </>
      }
    >
      {c.origem === 'busca_ativa' && <SeloBusca />}
      {visitaNaFila && <Aviso tipo="azul">Visita sem resposta salva na fila.</Aviso>}
      {bloqueado(c) && (
        <Aviso tipo="amarelo">
          <Texto tipo="forte">Liberado a partir de {quando(c.liberado_em!)}</Texto>
          <Texto>Não saia antes disso: ainda há risco.</Texto>
        </Aviso>
      )}
      {c.eu_tenho_interesse ? (
        <Aviso tipo="verde">
          <Interessados c={c} />
        </Aviso>
      ) : (
        <Interessados c={c} />
      )}
      {p && <Texto tipo="forte">{ACAO[c.acao]}</Texto>}
      {p && (
        <Cartao>
          {condicoes(p) !== '' && <Texto>{condicoes(p)}</Texto>}
          {p.observacao && <Texto tipo="forte">{p.observacao}</Texto>}
          {p.contato_referencia && (
            <Botao
              tipo="liso"
              onPress={() =>
                void Linking.openURL(`tel:${p.contato_referencia!.replace(/[^0-9+]/g, '')}`)
              }
            >
              {`Ligar para o contato: ${p.contato_referencia}`}
            </Botao>
          )}
        </Cartao>
      )}
      <Cartao>
        <Texto>{p?.endereco ?? c.endereco ?? 'Sem endereço'}</Texto>
        {c.zona_nome && <Texto tipo="sec">{c.zona_nome}</Texto>}
        {ponto && (
          <Botao
            tipo="liso"
            onPress={() =>
              void Linking.openURL(
                `https://www.openstreetmap.org/?mlat=${ponto.lat}&mlon=${ponto.lon}#map=18/${ponto.lat}/${ponto.lon}`,
              )
            }
          >
            Abrir no mapa
          </Botao>
        )}
      </Cartao>
      {c.origem === 'busca_ativa' ? (
        c.chamado_origem_titulo && (
          <Texto tipo="sec">Motivo da busca: {c.chamado_origem_titulo}</Texto>
        )
      ) : (
        <>
          {p && <Texto tipo="forte">{c.titulo}</Texto>}
          {c.descricao !== '' && <Texto>{c.descricao}</Texto>}
        </>
      )}
      <Texto tipo="sec">
        A sua segurança vem primeiro. Não entre em área de risco. Em emergência, ligue 199.
      </Texto>
    </Tela>
  );
}
