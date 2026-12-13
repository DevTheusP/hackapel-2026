import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text as TextoRN,
  TextInput,
  View,
  type TextInputProps,
  type TextProps,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Rect } from 'react-native-svg';
import { useApp } from './Contexto';
import { Icone, type NomeIcone } from './icones';
import { useNavegacao } from './navegacao';

export const cor = {
  azul: '#0b3d91',
  acao: '#0b3d91',
  fundo: '#f6f7fc',
  papel: '#ffffff',
  tinta: '#0b1f3a',
  sec: '#595e77',
  linha: '#d9dff4',
  borda: '#787e9c',
  verde: '#006354',
  verdeFundo: '#def5eb',
  amarelo: '#924000',
  amareloFundo: '#fff0da',
  laranjaFundo: '#ffe8de',
  azulFundo: '#ebefff',
  erro: '#a8321a',
};

const TAMANHO = {
  normal: 17,
  sec: 15,
  forte: 16,
  titulo: 24,
  grande: 21,
} as const;

export function Texto({
  tipo = 'normal',
  style,
  ...resto
}: TextProps & { tipo?: keyof typeof TAMANHO }) {
  return (
    <TextoRN
      {...resto}
      accessibilityRole={tipo === 'titulo' ? 'header' : resto.accessibilityRole}
      style={[
        {
          fontSize: TAMANHO[tipo],
          lineHeight: TAMANHO[tipo] * 1.4,
          color: tipo === 'sec' ? cor.sec : cor.tinta,
          fontWeight: tipo === 'forte' || tipo === 'titulo' ? '700' : '400',
        },
        style,
      ]}
    />
  );
}

export function Tela({
  titulo,
  secao,
  aoVoltar,
  children,
  rodape,
  aoAtualizar,
  acao,
  faixa = true,
  semRolagem,
}: {
  titulo: string;
  /** Botão à direita da barra (ex.: conta). */
  acao?: ReactNode;
  /** Faixa da fila de envio no topo. */
  faixa?: boolean;
  /** O conteúdo ocupa a tela toda (mapa), sem rolar. */
  semRolagem?: boolean;
  secao?: string;
  aoVoltar?: () => void;
  children: ReactNode;
  rodape?: ReactNode;
  aoAtualizar?: () => Promise<void>;
}) {
  const borda = useSafeAreaInsets();
  const { online } = useApp();
  const [puxando, setPuxando] = useState(false);
  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: cor.fundo }}
      // Android novo desenha o app atrás do teclado: sem isto, ele cobre o campo e o botão
      behavior="padding"
    >
      <View style={[s.barra, { paddingTop: borda.top + 6, minHeight: borda.top + 60 }]}>
        {aoVoltar && (
          <Pressable
            onPress={aoVoltar}
            accessibilityRole="button"
            accessibilityLabel="Voltar"
            hitSlop={12}
            style={s.voltar}
          >
            <Icone nome="voltar" cor={cor.tinta} tamanho={26} />
          </Pressable>
        )}
        {aoVoltar ? (
          <Texto tipo="forte" accessibilityRole="header" style={s.tituloBarra} numberOfLines={2}>
            {secao ?? titulo}
          </Texto>
        ) : (
          <View style={s.marca} accessible accessibilityLabel="FarolPel Pelotas">
            <TextoRN style={s.nome}>Farol</TextoRN>
            <GlifoFarol />
            <TextoRN style={[s.nome, { marginLeft: -2 }]}>el</TextoRN>
            <TextoRN style={[s.pelotas, { marginLeft: 6 }]}>Pelotas</TextoRN>
          </View>
        )}
        <View style={[s.sinal, { backgroundColor: online ? cor.verdeFundo : cor.amareloFundo }]}>
          {online ? (
            <View style={s.ponto} />
          ) : (
            <Icone nome="semSinal" cor={cor.amarelo} tamanho={15} traco={2.4} />
          )}
          <TextoRN
            accessibilityLiveRegion="polite"
            style={[s.conexao, { color: online ? cor.verde : cor.amarelo }]}
          >
            {online ? 'Online' : 'Sem sinal'}
          </TextoRN>
        </View>
        {acao}
      </View>
      {faixa && <Rede />}
      <Avisos />
      {semRolagem ? (
        <View style={{ flex: 1 }}>{children}</View>
      ) : (
      <ScrollView
        contentContainerStyle={[s.corpo, { paddingBottom: rodape ? 20 : borda.bottom + 24 }]}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          aoAtualizar && (
            <RefreshControl
              refreshing={puxando}
              onRefresh={() => {
                setPuxando(true);
                void aoAtualizar().finally(() => setPuxando(false));
              }}
            />
          )
        }
      >
        {(secao || (!aoVoltar && titulo !== 'FarolPel')) && (
          <Texto tipo="titulo" style={s.tituloPagina}>
            {titulo}
          </Texto>
        )}
        {children}
      </ScrollView>
      )}
      {rodape && <View style={[s.rodape, { paddingBottom: borda.bottom + 12 }]}>{rodape}</View>}
    </KeyboardAvoidingView>
  );
}

export const emMB = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB`;

const plural = (n: number, um: string, varios: string) => (n === 1 ? `1 ${um}` : `${n} ${varios}`);

/** A conexão aparece na barra. A faixa diz o que falta enviar e leva à fila. */
function Rede() {
  const { online, fila, sincronizando } = useApp();
  const { ir } = useNavegacao();
  if (!fila.length) return null;
  const recusados = fila.filter((i) => i.erro).length;
  const esperando = fila.length - recusados;
  const bytes = fila.reduce((t, i) => t + (i.tipo === 'relato' && !i.erro ? i.dados.bytes : 0), 0);
  const [icone, texto, fundo, tinta]: [NomeIcone, string, string, string] = recusados
    ? [
        'alerta',
        `${plural(recusados, 'envio precisa', 'envios precisam')} de você`,
        cor.laranjaFundo,
        cor.erro,
      ]
    : !online
      ? [
          'semSinal',
          `Sem sinal · ${plural(esperando, 'item guardado', 'itens guardados')}${bytes ? ` · ${emMB(bytes)}` : ''}`,
          cor.amareloFundo,
          cor.amarelo,
        ]
      : [
          'enviando',
          sincronizando
            ? `Enviando ${plural(esperando, 'item', 'itens')}…`
            : `${plural(esperando, 'item', 'itens')} para enviar`,
          cor.azulFundo,
          cor.azul,
        ];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${texto}. Ver a fila de envio`}
      onPress={() => ir({ tela: 'fila' })}
      style={({ pressed }) => [s.rede, { backgroundColor: fundo }, pressed && { opacity: 0.7 }]}
    >
      <Icone nome={icone} cor={tinta} tamanho={18} />
      <TextoRN style={[s.fila, { color: tinta }]}>{texto}</TextoRN>
      <Icone nome="avancar" cor={tinta} tamanho={18} />
    </Pressable>
  );
}

/** Confirmações rápidas ("Enviado", "Salvo na fila"): somem sozinhas. */
function Avisos() {
  const { avisos, limparAvisos } = useApp();
  useEffect(() => {
    if (!avisos.length) return;
    const t = setTimeout(limparAvisos, 6000);
    return () => clearTimeout(t);
  }, [avisos, limparAvisos]);
  if (!avisos.length) return null;
  return (
    <View accessibilityLiveRegion="polite" style={s.toast}>
      <Icone nome="certo" cor={cor.verde} tamanho={20} traco={2.6} />
      <View style={{ flex: 1, gap: 2 }}>
        {avisos.map((a) => (
          <TextoRN key={a} style={s.toastTexto}>
            {a}
          </TextoRN>
        ))}
      </View>
      <Pressable
        onPress={limparAvisos}
        accessibilityRole="button"
        accessibilityLabel="Fechar aviso"
        hitSlop={12}
      >
        <Icone nome="fechar" cor={cor.verde} tamanho={18} />
      </Pressable>
    </View>
  );
}

const SELO = {
  verde: [cor.verdeFundo, cor.verde],
  amarelo: [cor.amareloFundo, cor.amarelo],
  laranja: [cor.laranjaFundo, cor.erro],
  azul: [cor.azulFundo, cor.azul],
  cinza: ['#eceef4', cor.sec],
} as const;

/** Etiqueta curta de estado (quem vai, horário liberado...). */
export function Selo({
  tipo,
  icone,
  children,
}: {
  tipo: keyof typeof SELO;
  icone?: NomeIcone;
  children: string;
}) {
  const [fundo, tinta] = SELO[tipo];
  return (
    <View style={[s.selo, { backgroundColor: fundo }]}>
      {icone && <Icone nome={icone} cor={tinta} tamanho={15} traco={2.4} />}
      <TextoRN style={[s.seloTexto, { color: tinta }]}>{children}</TextoRN>
    </View>
  );
}

/** Título de um grupo dentro da tela. */
export const Secao = ({ titulo, ajuda }: { titulo: string; ajuda?: string }) => (
  <View style={{ gap: 2, marginTop: 8 }}>
    <Texto accessibilityRole="header" style={s.secao}>
      {titulo}
    </Texto>
    {ajuda && <Texto tipo="sec">{ajuda}</Texto>}
  </View>
);

export function Botao({
  children,
  onPress,
  tipo = 'principal',
  ocupado,
  desligado,
  icone,
  compacto,
}: {
  children: string;
  onPress: () => void;
  tipo?: 'principal' | 'secundario' | 'liso';
  ocupado?: boolean;
  desligado?: boolean;
  icone?: NomeIcone;
  /** Botão menor, para ações lado a lado. */
  compacto?: boolean;
}) {
  const parado = ocupado || desligado;
  const tinta = tipo === 'principal' ? '#fff' : cor.azul;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: parado, busy: ocupado }}
      disabled={parado}
      onPress={onPress}
      style={({ pressed }) => [
        s.botao,
        tipo === 'principal' && { backgroundColor: cor.acao },
        tipo === 'secundario' && s.secundario,
        tipo === 'liso' && { minHeight: 44 },
        compacto && s.compacto,
        pressed && { opacity: 0.75, transform: [{ scale: 0.98 }] },
        parado && { opacity: 0.45 },
      ]}
    >
      {ocupado ? (
        <ActivityIndicator color={tinta} />
      ) : (
        icone && <Icone nome={icone} cor={tinta} tamanho={compacto ? 19 : 22} />
      )}
      <TextoRN
        style={{
          fontSize: compacto ? 15 : 17,
          fontWeight: '700',
          flexShrink: 1,
          textAlign: 'center',
          color: tinta,
        }}
      >
        {children}
      </TextoRN>
    </Pressable>
  );
}

export function Campo({
  rotulo,
  ajuda,
  obrigatorio,
  ...resto
}: TextInputProps & { rotulo: string; ajuda?: string; obrigatorio?: boolean }) {
  return (
    <View style={{ gap: 5 }}>
      <Texto tipo="forte">
        {rotulo}
        {obrigatorio && <Asterisco />}
      </Texto>
      {ajuda && <Texto tipo="sec">{ajuda}</Texto>}
      <TextInput
        accessibilityLabel={rotulo}
        placeholderTextColor={cor.sec}
        selectionColor={cor.azul}
        {...resto}
        style={[
          s.entrada,
          resto.multiline && {
            minHeight: 96,
            textAlignVertical: 'top',
            paddingTop: 12,
          },
        ]}
      />
    </View>
  );
}

export function Opcoes<T>({
  rotulo,
  ajuda,
  opcoes,
  valor,
  aoMudar,
}: {
  rotulo: string;
  ajuda?: string;
  opcoes: [T, string][];
  valor: T | undefined;
  aoMudar: (v: T) => void;
}) {
  return (
    <View style={{ gap: 5 }} accessibilityRole="radiogroup" accessibilityLabel={rotulo}>
      <Texto tipo="forte">{rotulo}</Texto>
      {ajuda && <Texto tipo="sec">{ajuda}</Texto>}
      <View style={s.linha}>
        {opcoes.map(([v, texto]) => (
          <Pressable
            key={texto}
            accessibilityRole="radio"
            accessibilityState={{ checked: v === valor }}
            accessibilityLabel={`${rotulo} ${texto}`}
            onPress={() => aoMudar(v)}
            style={[
              s.opcao,
              v === valor && {
                backgroundColor: cor.azul,
                borderColor: cor.azul,
              },
            ]}
          >
            <Texto style={v === valor && { color: '#fff', fontWeight: '600' }}>{texto}</Texto>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

export function Marcar({
  marcado,
  aoMudar,
  children,
}: {
  marcado: boolean;
  aoMudar: (v: boolean) => void;
  children: string;
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: marcado }}
      accessibilityLabel={children}
      onPress={() => aoMudar(!marcado)}
      style={s.marcar}
    >
      <View style={[s.caixa, marcado && { backgroundColor: cor.azul, borderColor: cor.azul }]}>
        {marcado && <View style={s.certo} />}
      </View>
      <Texto style={{ flex: 1 }}>{children}</Texto>
    </Pressable>
  );
}

export function Cartao({ children, onPress }: { children: ReactNode; onPress?: () => void }) {
  if (!onPress) return <View style={s.cartao}>{children}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [s.cartao, s.clicavel, pressed && { backgroundColor: cor.azulFundo }]}
    >
      <View style={s.conteudoCartao}>{children}</View>
      <Icone nome="avancar" cor={cor.sec} tamanho={22} />
    </Pressable>
  );
}

export function Aviso({
  tipo,
  children,
}: {
  tipo: 'verde' | 'amarelo' | 'laranja' | 'azul';
  children: ReactNode;
}) {
  const fundo = {
    verde: cor.verdeFundo,
    amarelo: cor.amareloFundo,
    laranja: cor.laranjaFundo,
    azul: cor.azulFundo,
  }[tipo];
  return (
    <View accessibilityLiveRegion="polite" style={[s.aviso, { backgroundColor: fundo }]}>
      {typeof children === 'string' ? <Texto>{children}</Texto> : children}
    </View>
  );
}

export const Erro = ({ children }: { children: string | null }) =>
  children ? (
    <View accessibilityRole="alert">
      <Aviso tipo="laranja">{children}</Aviso>
    </View>
  ) : null;

/** Erro do celular (módulo nativo) vem em inglês e com nome de função: não mostra para a pessoa. */
function mensagemDe(e: unknown): string {
  if (e instanceof Error && !('code' in e)) return e.message;
  console.warn('Erro do celular:', String(e));
  return 'Não deu certo agora. Tente de novo.';
}

/** Marca de campo obrigatório. O leitor de tela ouve "obrigatório". */
export const Asterisco = () => (
  <TextoRN style={{ color: '#a3201a', fontWeight: '700' }} accessibilityLabel="obrigatório">
    {' *'}
  </TextoRN>
);

/** Executa uma ação guardando "enviando" e a mensagem de erro. */
export function useAcao() {
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const emCurso = useRef(false);
  const executar = async (acao: () => Promise<unknown>): Promise<boolean> => {
    // Toque duplo chega antes de o botão desligar: sem isto, o relato entrava duas vezes
    if (emCurso.current) return false;
    emCurso.current = true;
    setOcupado(true);
    setErro(null);
    try {
      await acao();
      return true;
    } catch (e) {
      setErro(mensagemDe(e));
      return false;
    } finally {
      emCurso.current = false;
      setOcupado(false);
    }
  };
  return { ocupado, erro, setErro, executar };
}

const s = StyleSheet.create({
  barra: {
    backgroundColor: cor.papel,
    borderBottomWidth: 1,
    borderBottomColor: cor.linha,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    paddingBottom: 6,
  },
  marca: { flex: 1, flexDirection: 'row', alignItems: 'flex-end' },
  casas: { width: 36, height: 26, justifyContent: 'flex-end', paddingLeft: 2 },
  casa: {
    width: 20,
    height: 15,
    backgroundColor: cor.papel,
    borderWidth: 2,
    borderTopWidth: 0,
    borderColor: cor.azul,
    borderRadius: 2,
  },
  telhado: {
    width: 16,
    height: 16,
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderColor: cor.azul,
    transform: [{ rotate: '45deg' }],
    top: -7,
    borderRadius: 2,
  },
  vizinha: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 16,
    height: 12,
    borderColor: cor.tinta,
  },
  telhadoMenor: {
    width: 12,
    height: 12,
    top: -5,
    backgroundColor: cor.papel,
    borderColor: cor.tinta,
  },
  nome: { flexShrink: 1, fontSize: 19, fontWeight: '700', color: cor.tinta },
  pelotas: { color: cor.azul, fontWeight: '400' },
  sinal: {
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ponto: { width: 8, height: 8, borderRadius: 4, backgroundColor: cor.verde },
  conexao: { fontSize: 13, fontWeight: '600' },
  tituloBarra: { flex: 1, fontSize: 17 },
  tituloPagina: { fontSize: 32, lineHeight: 39, letterSpacing: -0.6 },
  voltar: { width: 28, height: 46, marginLeft: -6, justifyContent: 'center' },
  rede: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 20,
    paddingVertical: 11,
  },
  fila: { flex: 1, fontSize: 15, fontWeight: '600' },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: 16,
    marginTop: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: cor.verdeFundo,
  },
  toastTexto: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '600',
    color: cor.verde,
  },
  selo: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  seloTexto: { fontSize: 14, lineHeight: 19, fontWeight: '700' },
  secao: {
    fontSize: 19,
    lineHeight: 25,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  compacto: {
    flex: 1,
    minHeight: 48,
    paddingHorizontal: 10,
    borderRadius: 12,
    gap: 7,
  },
  corpo: { padding: 20, paddingTop: 24, gap: 16 },
  rodape: {
    paddingHorizontal: 20,
    paddingTop: 10,
    gap: 8,
    backgroundColor: cor.fundo,
  },
  botao: {
    minHeight: 56,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 14,
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secundario: {
    backgroundColor: cor.papel,
    borderWidth: 1.5,
    borderColor: cor.azul,
  },
  entrada: {
    minHeight: 50,
    paddingHorizontal: 12,
    borderWidth: 1.5,
    borderColor: cor.borda,
    borderRadius: 10,
    backgroundColor: cor.papel,
    fontSize: 17,
    color: cor.tinta,
  },
  linha: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  opcao: {
    minHeight: 46,
    justifyContent: 'center',
    paddingHorizontal: 18,
    borderWidth: 1.5,
    borderColor: cor.borda,
    borderRadius: 99,
    backgroundColor: cor.papel,
  },
  marcar: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
    minHeight: 48,
  },
  caixa: {
    width: 28,
    height: 28,
    borderWidth: 2,
    borderColor: cor.borda,
    borderRadius: 6,
    backgroundColor: cor.papel,
    alignItems: 'center',
  },
  certo: {
    width: 9,
    height: 16,
    marginTop: 1,
    borderRightWidth: 3,
    borderBottomWidth: 3,
    borderColor: '#fff',
    transform: [{ rotate: '45deg' }],
  },
  cartao: {
    gap: 10,
    padding: 16,
    borderWidth: 1,
    borderColor: cor.linha,
    borderRadius: 16,
    backgroundColor: cor.papel,
  },
  clicavel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingRight: 10,
  },
  conteudoCartao: { flex: 1, gap: 8 },
  aviso: { gap: 8, padding: 16, borderRadius: 14 },
});

/** O "P" da marca FarolPel: a torre do farol é a haste e o facho é a barriga da letra. */
function GlifoFarol() {
  return (
    <Svg width={17} height={30} viewBox="0 0 80 140" style={{ marginBottom: 3 }}>
      <Path d="M50 30 H58 A26 26 0 0 1 58 82 H52" fill="none" stroke="#f58220" strokeWidth={12} strokeLinecap="round" />
      <Path d="M22 22 L35 9 L48 22 Z" fill="#0b1f3a" />
      <Rect x={24} y={22} width={22} height={15} rx={2} fill="#0b1f3a" />
      <Rect x={28} y={25} width={14} height={9} rx={1.5} fill="#ffd27a" />
      <Path d="M24 39 H46 L51 136 H19 Z" fill="#fff" />
      <Path d="M22.9 62 H47.1 L47.8 76 H22.2 Z" fill="#f58220" />
      <Path d="M21.2 96 H48.8 L49.5 110 H20.5 Z" fill="#f58220" />
      <Path d="M24 39 H46 L51 136 H19 Z" fill="none" stroke="#0b1f3a" strokeWidth={4} strokeLinejoin="round" />
    </Svg>
  );
}
