import { randomUUID } from 'expo-crypto';
import { useNetworkState } from 'expo-network';
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AppState } from 'react-native';
import { api, ErroDaApi } from './api/cliente';
import type { Chamado, Eu } from './api/tipos';
import { useBanco } from './offline/abrir';
import { apagarTodosOsVideos, apagarVideo } from './offline/arquivos';
import {
  apagarTudo,
  aplicarFila,
  atualizarDados,
  guardar,
  lerChamados,
  lerFila,
  lerGuardado,
  marcarErro,
  porNaFila,
  salvarChamados,
  tirarDaFila,
  type DadosDoRelato,
  type ItemDaFila,
} from './offline/banco';
import { enviarFila } from './offline/sincronizar';
import { apagarToken, guardarToken, lerToken } from './sessao';

type NovoItem =
  | { tipo: 'relato'; id?: string; dados: DadosDoRelato }
  | { tipo: 'interesse'; dados: { interesse: boolean } };

type Valor = {
  carregando: boolean;
  logado: boolean;
  eu: Eu | null;
  online: boolean;
  chamados: Chamado[];
  baixado_em: string | null;
  fila: ItemDaFila[];
  sincronizando: boolean;
  avisos: string[];
  limparAvisos: () => void;
  entrar: (contato: string, senha: string) => Promise<void>;
  sair: () => Promise<void>;
  sairDaPlataforma: () => Promise<void>;
  sincronizar: () => Promise<void>;
  registrar: (chamado: Chamado, item: NovoItem) => Promise<void>;
  tentarDeNovo: (item: ItemDaFila) => Promise<void>;
  descartar: (item: ItemDaFila) => Promise<void>;
};

const Contexto = createContext<Valor | null>(null);

export function useApp(): Valor {
  const valor = use(Contexto);
  if (!valor) throw new Error('useApp fora do Provedor');
  return valor;
}

const INTERVALO = 30_000;

export function Provedor({ children }: { children: ReactNode }) {
  const db = useBanco();
  const rede = useNetworkState();
  const online = rede.isConnected !== false;
  const [carregando, setCarregando] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [eu, setEu] = useState<Eu | null>(null);
  const [baixados, setBaixados] = useState<Chamado[]>([]);
  const [baixado_em, setBaixadoEm] = useState<string | null>(null);
  const [fila, setFila] = useState<ItemDaFila[]>([]);
  const [avisos, setAvisos] = useState<string[]>([]);
  const [sincronizando, setSincronizando] = useState(false);
  const emAndamento = useRef<Promise<void> | null>(null);
  const tokenAtual = useRef<string | null>(null);

  const mudarToken = useCallback((t: string | null) => {
    tokenAtual.current = t;
    setToken(t);
  }, []);
  const avisar = useCallback(
    (novos: string[]) => setAvisos((a) => [...new Set([...a, ...novos])]),
    [],
  );

  const limparAvisos = useCallback(() => setAvisos([]), []);

  const recarregar = useCallback(async () => {
    const [perfil, lista, itens, quando] = await Promise.all([
      lerGuardado(db, 'eu'),
      lerChamados(db),
      lerFila(db),
      lerGuardado(db, 'baixado_em'),
    ]);
    setEu(perfil ? (JSON.parse(perfil) as Eu) : null);
    setBaixados(lista);
    setFila(itens);
    setBaixadoEm(quando);
  }, [db]);

  const limparCelular = useCallback(async () => {
    mudarToken(null);
    await apagarToken();
    await apagarTudo(db);
    apagarTodosOsVideos();
    await recarregar();
  }, [db, mudarToken, recarregar]);

  /** Envia a fila e depois baixa tudo. Se já estiver rodando, espera a mesma rodada. */
  const sincronizar = useCallback((): Promise<void> => {
    const rodada = async () => {
      const t = tokenAtual.current;
      if (!t) return;
      setSincronizando(true);
      try {
        const { avisos: novos, parou } = await enviarFila(db, t);
        avisar(novos);
        // 403: pode ter deixado de ser aprovado. Segue para baixar o status novo
        if (parou && parou.status !== 403) throw parou;
        const perfil = await api<Eu>('/voluntarios/eu', { token: t });
        const lista =
          perfil.status === 'aprovado'
            ? await api<Chamado[]>('/chamados/voluntario', { token: t })
            : [];
        // Saiu da conta enquanto baixava: não grava nada
        await salvarChamados(db, lista, undefined, perfil, () => tokenAtual.current === t);
      } catch (e) {
        if (e instanceof ErroDaApi && e.status === 401 && tokenAtual.current === t) {
          // Sessão vencida: a fila fica guardada para a mesma pessoa entrar de novo
          mudarToken(null);
          await apagarToken().catch(() => undefined);
          avisar(['Entre de novo para continuar. O que estava na fila foi guardado.']);
        }
        // Sem conexão: segue com o que está salvo
      } finally {
        await recarregar().catch((e) => console.warn('Leitura do celular falhou:', String(e)));
        setSincronizando(false);
      }
    };
    emAndamento.current ??= rodada().finally(() => {
      emAndamento.current = null;
    });
    return emAndamento.current;
  }, [db, avisar, mudarToken, recarregar]);

  useEffect(() => {
    void (async () => {
      mudarToken(await lerToken().catch(() => null));
      await recarregar().catch((e) => console.warn('Leitura do celular falhou:', String(e)));
      setCarregando(false);
    })();
  }, [mudarToken, recarregar]);

  // Envia sozinho quando o sinal volta, quando o app abre e a cada 30 s
  useEffect(() => {
    if (!token || !online) return;
    void sincronizar();
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') void sincronizar();
    }, INTERVALO);
    const escuta = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') void sincronizar();
    });
    return () => {
      clearInterval(timer);
      escuta.remove();
    };
  }, [token, online, sincronizar]);

  const valor = useMemo<Valor>(
    () => ({
      carregando,
      logado: token !== null,
      eu,
      online,
      chamados: aplicarFila(baixados, fila),
      baixado_em,
      fila,
      sincronizando,
      avisos,
      limparAvisos,
      async entrar(contato, senha) {
        const r = await api<{ token: string; voluntario_id: number }>('/auth/voluntario', {
          metodo: 'POST',
          corpo: { contato, senha },
        });
        // Outra pessoa entrou neste celular: apaga o que era da anterior
        const anterior = await lerGuardado(db, 'voluntario_id');
        if (anterior && anterior !== String(r.voluntario_id)) await limparCelular();
        await guardar(db, 'voluntario_id', String(r.voluntario_id));
        await guardarToken(r.token);
        setAvisos([]);
        tokenAtual.current = r.token;
        await sincronizar();
        mudarToken(tokenAtual.current);
      },
      async sair() {
        const t = tokenAtual.current;
        await limparCelular();
        // Não espera a resposta: sem sinal, levaria 20 s com a pessoa já em outra tela
        if (t) void api('/auth/sair', { metodo: 'POST', token: t }).catch(() => undefined);
      },
      async sairDaPlataforma() {
        await api('/voluntarios/eu', { metodo: 'DELETE', token: tokenAtual.current });
        await limparCelular();
      },
      sincronizar,
      async registrar(chamado, item) {
        await porNaFila(db, {
          ...item,
          id: ('id' in item && item.id) || randomUUID(),
          chamado_id: chamado.id,
          titulo: chamado.titulo,
          criado_em: new Date().toISOString(),
        } as Omit<ItemDaFila, 'erro'>);
        await recarregar();
        // Se uma rodada já está em andamento, ela não viu este item: roda outra depois
        if (online) void (emAndamento.current ?? Promise.resolve()).then(sincronizar);
      },
      async tentarDeNovo(item) {
        await marcarErro(db, item.id, null);
        // O usuário pediu: o vídeo ganha outras tentativas
        if (item.tipo === 'relato' && item.dados.reenvios)
          await atualizarDados(db, item.id, { ...item.dados, reenvios: 0 });
        await recarregar();
        // Uma rodada em andamento já passou deste item: roda outra depois dela
        void (emAndamento.current ?? Promise.resolve()).then(sincronizar);
      },
      async descartar(item) {
        await tirarDaFila(db, item.id);
        if (item.tipo === 'relato') apagarVideo(item.dados.video_local);
        await recarregar();
      },
    }),
    [
      carregando,
      token,
      eu,
      online,
      baixados,
      baixado_em,
      fila,
      sincronizando,
      avisos,
      limparAvisos,
      db,
      limparCelular,
      mudarToken,
      recarregar,
      sincronizar,
    ],
  );
  return <Contexto value={valor}>{children}</Contexto>;
}
