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
  azul: '#12355b',
  acao: '#b93c0a',
  fundo: '#f3f6f9',
  papel: '#ffffff',
  tinta: '#16212e',
  sec: '#4d5c6d',
  linha: '#cfd8e2',
  borda: '#8494a5',
  verde: '#17693f',
  verdeFundo: '#e0f2e7',
  amarelo: '#ffc53d',
  amareloFundo: '#fff3d1',
  laranjaFundo: '#fde6da',
  azulFundo: '#e2ebf4',
};

const TAMANHO = { normal: 17, sec: 15, forte: 17, titulo: 22, grande: 19 } as const;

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
          color: tipo === 'sec' ? cor.sec : tipo === 'titulo' ? cor.azul : cor.tinta,
          fontWeight: tipo === 'forte' || tipo === 'titulo' ? '600' : '400',
        },
        style,
      ]}
    />
  );
}

export function Tela({
  titulo,
  aoVoltar,
  children,
  rodape,
  aoAtualizar,
}: {
  titulo: string;
  aoVoltar?: () => void;
  children: ReactNode;
  rodape?: ReactNode;
  aoAtualizar?: () => Promise<void>;
}) {
  const borda = useSafeAreaInsets();
  const { avisos, limparAvisos } = useApp();
  const [puxando, setPuxando] = useState(false);
  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: cor.fundo }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={[s.barra, { paddingTop: borda.top + 10, minHeight: borda.top + 62 }]}>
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
        <Texto tipo="titulo" style={{ color: '#fff', flex: 1 }} numberOfLines={2}>
          {titulo}
        </Texto>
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
      {rodape && (
        <View style={[s.rodape, { paddingBottom: borda.bottom + 12 }]}>{rodape}</View>
      )}
    </KeyboardAvoidingView>
  );
}

export const emMB = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB`;

/** Só aparece quando há algo a dizer: sem sinal, ou coisas na fila. */
function Rede() {
  const { online, fila } = useApp();
  if (online && !fila.length) return null;
  const bytes = fila.reduce((t, i) => t + (i.tipo === 'relato' ? i.dados.bytes : 0), 0);
  const partes = [
    online ? null : 'Offline',
    fila.length ? `${fila.length} na fila` : 'pode continuar, nada se perde',
    bytes ? emMB(bytes) : null,
  ];
  return (
    <View style={s.rede}>
      <Texto tipo="sec" style={{ color: '#2b2100', fontWeight: '600' }}>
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
          fontSize: 18,
          fontWeight: '600',
          textAlign: 'center',
          color: tipo === 'principal' ? '#fff' : cor.azul,
          textDecorationLine: tipo === 'liso' ? 'underline' : 'none',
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
        placeholderTextColor="#5f6d7c"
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
      style={({ pressed }) => [s.cartao, pressed && { backgroundColor: cor.azulFundo }]}
    >
      {children}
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
    backgroundColor: cor.azul,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  voltar: { width: 32, height: 40, justifyContent: 'center', paddingLeft: 6 },
  seta: {
    width: 13,
    height: 13,
    borderLeftWidth: 3,
    borderBottomWidth: 3,
    borderColor: '#fff',
    transform: [{ rotate: '45deg' }],
  },
  rede: { backgroundColor: cor.amarelo, alignItems: 'center', paddingVertical: 5 },
  corpo: { padding: 16, gap: 16 },
  rodape: {
    padding: 14,
    gap: 6,
    backgroundColor: cor.papel,
    borderTopWidth: 1,
    borderColor: cor.linha,
  },
  botao: {
    minHeight: 54,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secundario: { backgroundColor: cor.papel, borderWidth: 2, borderColor: cor.azul },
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
    gap: 6,
    padding: 14,
    borderWidth: 1,
    borderColor: cor.linha,
    borderRadius: 10,
    backgroundColor: cor.papel,
  },
  aviso: { gap: 6, padding: 14, borderRadius: 10 },
});
