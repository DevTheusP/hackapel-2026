import { useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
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
import { useApp } from './Contexto';

export const cor = {
  azul: '#263db6',
  acao: '#263db6',
  fundo: '#f6f7fc',
  papel: '#ffffff',
  tinta: '#19011a',
  sec: '#595e77',
  linha: '#d9dff4',
  borda: '#787e9c',
  verde: '#006354',
  verdeFundo: '#def5eb',
  amarelo: '#924000',
  amareloFundo: '#fff0da',
  laranjaFundo: '#ffe8de',
  azulFundo: '#ebefff',
};

const TAMANHO = { normal: 17, sec: 15, forte: 16, titulo: 24, grande: 21 } as const;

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
}: {
  titulo: string;
  secao?: string;
  aoVoltar?: () => void;
  children: ReactNode;
  rodape?: ReactNode;
  aoAtualizar?: () => Promise<void>;
}) {
  const borda = useSafeAreaInsets();
  const { avisos, limparAvisos, online } = useApp();
  const [puxando, setPuxando] = useState(false);
  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: cor.fundo }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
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
            <View style={s.seta} />
          </Pressable>
        )}
        {aoVoltar ? (
          <Texto tipo="forte" accessibilityRole="header" style={s.tituloBarra} numberOfLines={2}>
            {secao ?? titulo}
          </Texto>
        ) : (
          <View style={s.marca}>
            <View accessible={false} style={s.casas}>
              <View style={s.casa}>
                <View style={s.telhado} />
              </View>
              <View style={[s.casa, s.vizinha]}>
                <View style={[s.telhado, s.telhadoMenor]} />
              </View>
            </View>
            <TextoRN style={s.nome}>
              NUPDEC <TextoRN style={s.pelotas}>Pelotas</TextoRN>
            </TextoRN>
          </View>
        )}
        <View style={[s.sinal, { backgroundColor: online ? cor.verdeFundo : cor.amareloFundo }]}>
          <TextoRN
            accessibilityLiveRegion="polite"
            style={[s.conexao, { color: online ? cor.verde : cor.amarelo }]}
          >
            {online ? 'Online' : 'Sem sinal'}
          </TextoRN>
        </View>
      </View>
      <Rede />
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
        {(secao || (!aoVoltar && titulo !== 'NUPDEC Pelotas')) && (
          <Texto tipo="titulo" style={s.tituloPagina}>
            {titulo}
          </Texto>
        )}
        {avisos.length > 0 && (
          <Aviso tipo="verde">
            {avisos.map((a) => (
              <Texto key={a}>{a}</Texto>
            ))}
            <Botao tipo="liso" onPress={limparAvisos}>
              Entendi
            </Botao>
          </Aviso>
        )}
        {children}
      </ScrollView>
      {rodape && <View style={[s.rodape, { paddingBottom: borda.bottom + 12 }]}>{rodape}</View>}
    </KeyboardAvoidingView>
  );
}

export const emMB = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB`;

/** A conexão aparece na barra. A faixa informa o que falta enviar. */
function Rede() {
  const { online, fila } = useApp();
  if (!fila.length) return null;
  const bytes = fila.reduce((t, i) => t + (i.tipo === 'relato' ? i.dados.bytes : 0), 0);
  const partes = [
    online ? null : 'Salvo no aparelho',
    `${fila.length} na fila`,
    bytes ? emMB(bytes) : null,
  ];
  return (
    <View style={s.rede}>
      <Texto tipo="sec" style={s.fila}>
        {partes.filter(Boolean).join(' · ')}
      </Texto>
    </View>
  );
}

export function Botao({
  children,
  onPress,
  tipo = 'principal',
  ocupado,
  desligado,
}: {
  children: string;
  onPress: () => void;
  tipo?: 'principal' | 'secundario' | 'liso';
  ocupado?: boolean;
  desligado?: boolean;
}) {
  const parado = ocupado || desligado;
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
        (pressed || parado) && { opacity: 0.6 },
      ]}
    >
      {ocupado && <ActivityIndicator color={tipo === 'principal' ? '#fff' : cor.azul} />}
      <TextoRN
        style={{
          fontSize: 16,
          fontWeight: '700',
          flexShrink: 1,
          textAlign: 'center',
          color: tipo === 'principal' ? '#fff' : cor.azul,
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
  ...resto
}: TextInputProps & { rotulo: string; ajuda?: string }) {
  return (
    <View style={{ gap: 5 }}>
      <Texto tipo="forte">{rotulo}</Texto>
      {ajuda && <Texto tipo="sec">{ajuda}</Texto>}
      <TextInput
        accessibilityLabel={rotulo}
        placeholderTextColor={cor.sec}
        selectionColor={cor.azul}
        {...resto}
        style={[
          s.entrada,
          resto.multiline && { minHeight: 96, textAlignVertical: 'top', paddingTop: 12 },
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
            style={[s.opcao, v === valor && { backgroundColor: cor.azul, borderColor: cor.azul }]}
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
      <View style={s.avancar} />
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

/** Executa uma ação guardando "enviando" e a mensagem de erro. */
export function useAcao() {
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const executar = async (acao: () => Promise<unknown>): Promise<boolean> => {
    setOcupado(true);
    setErro(null);
    try {
      await acao();
      return true;
    } catch (e) {
      setErro((e as Error).message);
      return false;
    } finally {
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
  marca: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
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
  sinal: { borderRadius: 20, paddingHorizontal: 14, paddingVertical: 5 },
  conexao: { fontSize: 13, fontWeight: '600' },
  tituloBarra: { flex: 1, fontSize: 17 },
  tituloPagina: { fontSize: 32, lineHeight: 39, letterSpacing: -0.6 },
  voltar: { width: 40, height: 46, marginLeft: -8, justifyContent: 'center', paddingLeft: 10 },
  seta: {
    width: 13,
    height: 13,
    borderLeftWidth: 2,
    borderBottomWidth: 2,
    borderColor: cor.tinta,
    transform: [{ rotate: '45deg' }],
  },
  rede: { backgroundColor: cor.amareloFundo, alignItems: 'center', padding: 8 },
  fila: { color: cor.amarelo, fontWeight: '600', textAlign: 'center' },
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
  secundario: { backgroundColor: cor.papel, borderWidth: 1.5, borderColor: cor.azul },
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
  marcar: { flexDirection: 'row', gap: 12, alignItems: 'center', minHeight: 48 },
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
  clicavel: { flexDirection: 'row', alignItems: 'center', paddingRight: 20 },
  conteudoCartao: { flex: 1, gap: 8 },
  avancar: {
    width: 10,
    height: 10,
    borderRightWidth: 2,
    borderTopWidth: 2,
    borderColor: cor.azul,
    transform: [{ rotate: '45deg' }],
  },
  aviso: { gap: 8, padding: 16, borderRadius: 14 },
});
