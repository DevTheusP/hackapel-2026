import { CameraView, useCameraPermissions, useMicrophonePermissions } from 'expo-camera';
import { randomUUID } from 'expo-crypto';
import * as Location from 'expo-location';
import { useVideoPlayer, VideoView } from 'expo-video';
import { use, useEffect, useRef, useState } from 'react';
import { Alert, BackHandler, Linking, Platform, Pressable, StyleSheet, Text as TextoRN, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Chamado, Resultado } from '../api/tipos';
import { useApp } from '../Contexto';
import { Icone, type NomeIcone } from '../icones';
import { pegarGps } from '../mapa/CampoLocal';
import type { Ponto } from '../mapa/pagina';
import { TelaVisivel, useNavegacao } from '../navegacao';
import { apagarVideo, guardarVideo } from '../offline/arquivos';
import { Aviso, Botao, Campo, cor, Erro, Selo, Tela, Texto, useAcao } from '../ui';
import { comprimir } from '../video/comprimir';

type TipoSelo = Parameters<typeof Selo>[0]['tipo'];

const MAXIMO = 60;
type Gravado = { uri: string; segundos: number };
type Modo = 'camera' | 'revisao' | 'escrito';

const minutos = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

/**
 * Relato da visita. Abre direto na câmera; "Escrever em vez de gravar" leva ao texto.
 * O GPS começa junto com a gravação (ou com o texto) e o "Salvar" não espera por ele.
 */
export function NovoRelato({ chamado }: { chamado: Chamado }) {
  const { registrar } = useApp();
  const { voltar, recomecar } = useNavegacao();
  const { ocupado, erro, executar } = useAcao();
  const [modo, setModo] = useState<Modo>('camera');
  const [video, setVideo] = useState<Gravado | null>(null);
  const [texto, setTexto] = useState('');
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const gps = useRef<Ponto | null>(null);
  const pediuGps = useRef(false);
  const visivel = use(TelaVisivel);
  /** Para a gravação em curso; `null` quando não está gravando. */
  const pararDeGravar = useRef<(() => void) | null>(null);

  const comecarGps = () => {
    if (pediuGps.current) return;
    pediuGps.current = true;
    // O relato vale mesmo sem GPS
    pegarGps()
      .then((p) => (gps.current = p))
      .catch(() => (pediuGps.current = false));
  };

  const sair = () => {
    if (ocupado) return; // salvando: sair agora apagaria o vídeo no meio da cópia
    if (!video && !texto.trim()) return voltar();
    Alert.alert('Descartar o relato?', 'O que você gravou ou escreveu ainda não foi salvo.', [
      { text: 'Continuar aqui', style: 'cancel' },
      {
        text: 'Descartar',
        style: 'destructive',
        onPress: () => {
          apagarVideo(video?.uri ?? null);
          voltar();
        },
      },
    ]);
  };

  // Voltar do Android também pergunta antes de perder o vídeo
  useEffect(() => {
    if (!visivel) return;
    const escuta = BackHandler.addEventListener('hardwareBackPress', () => {
      if (modo === 'camera') {
        // Gravando, "voltar" para a gravação em vez de fechar a câmera e perder o vídeo
        if (pararDeGravar.current) pararDeGravar.current();
        else if (video) setModo('revisao');
        else if (texto.trim()) setModo('escrito');
        else return false;
        return true;
      }
      sair();
      return true;
    });
    return () => escuta.remove();
  });

  if (modo === 'camera')
    return (
      <Camera
        aoComecar={(parar) => {
          pararDeGravar.current = parar;
          comecarGps();
        }}
        aoParar={() => (pararDeGravar.current = null)}
        aoEscrever={() => {
          comecarGps();
          setModo(video ? 'revisao' : 'escrito');
        }}
        aoSair={video ? () => setModo('revisao') : texto.trim() ? () => setModo('escrito') : voltar}
        aoTerminar={(v) => {
          apagarVideo(video?.uri ?? null);
          setVideo(v);
          setModo('revisao');
        }}
      />
    );

  const salvar = () =>
    void executar(async () => {
      if (!resultado) return;
      const id = randomUUID();
      const comprimido = video ? await comprimir(video.uri) : null;
      const guardado = comprimido ? await guardarVideo(comprimido, id) : null;
      await registrar(chamado, {
        tipo: 'relato',
        id,
        dados: {
          texto: texto.trim() || null,
          lat: gps.current?.lat ?? null,
          lon: gps.current?.lon ?? null,
          video_local: guardado?.uri ?? null,
          video_segundos: video?.segundos ?? null,
          bytes: guardado?.bytes ?? 0,
          video_chave: null,
          resultado,
        },
      }).catch((e) => {
        // Não entrou na fila: o vídeo original continua aqui para tentar de novo
        apagarVideo(guardado?.uri ?? null);
        throw e;
      });
      apagarVideo(comprimido);
      apagarVideo(video?.uri ?? null);
      recomecar({ tela: 'enviado', id, nome: chamado.vulneravel?.nome ?? chamado.titulo, resultado });
    });

  return (
    <Tela
      titulo={`Relato: ${chamado.vulneravel?.nome ?? chamado.titulo}`}
      aoVoltar={sair}
      rodape={
        <>
          <Erro>{erro}</Erro>
          <Botao
            ocupado={ocupado}
            desligado={(!video && !texto.trim()) || !resultado}
            onPress={salvar}
          >
            {ocupado ? 'Preparando o vídeo…' : 'Salvar relato'}
          </Botao>
          <Texto tipo="sec" style={{ textAlign: 'center' }}>
            {resultado ? 'Funciona sem sinal. Envia sozinho depois.' : 'Escolha como foi a visita para salvar.'}
          </Texto>
        </>
      }
    >
      {video ? (
        <>
          {visivel && <Previa uri={video.uri} />}
          <View style={s.linha}>
            <Texto tipo="sec">Vídeo de {video.segundos} s</Texto>
            <Botao tipo="secundario" compacto icone="video" desligado={ocupado} onPress={() => setModo('camera')}>
              Gravar de novo
            </Botao>
          </View>
          <Campo
            rotulo="Observação (opcional)"
            ajuda="Complementa o vídeo."
            placeholder="Ex.: precisa de remédio hoje"
            multiline
            maxLength={500}
            value={texto}
            onChangeText={setTexto}
          />
        </>
      ) : (
        <>
          <Campo
            rotulo="O que você viu"
            ajuda="Como a pessoa está, quem está junto e o que falta agora."
            placeholder="Ex.: está bem, sem luz desde ontem; precisa de remédio hoje"
            multiline
            maxLength={500}
            value={texto}
            onChangeText={setTexto}
          />
          <Botao tipo="secundario" icone="video" onPress={() => setModo('camera')}>
            Gravar vídeo em vez de escrever
          </Botao>
        </>
      )}
      <EscolherResultado valor={resultado} aoMudar={setResultado} />
    </Tela>
  );
}

const RESULTADOS: { valor: Resultado; titulo: string; ajuda: string }[] = [
  {
    valor: 'resolvido',
    titulo: 'Resolvido',
    ajuda: 'A pessoa está bem ou o que precisava foi resolvido. Não vai para a Defesa Civil.',
  },
  {
    valor: 'nao_resolvido',
    titulo: 'Não resolvido: encaminhar à Defesa Civil',
    ajuda: 'Ainda falta algo que você não consegue resolver. A Defesa Civil assume.',
  },
  {
    valor: 'inconclusivo',
    titulo: 'Inconclusivo: não consegui ver a pessoa',
    ajuda: 'Ninguém atendeu ou não deu para ver. Não vai para a Defesa Civil.',
  },
];

/** Quem decide o resultado da visita é o voluntário. O vídeo não passa por IA: a Defesa Civil assiste. */
function EscolherResultado({
  valor,
  aoMudar,
}: {
  valor: Resultado | null;
  aoMudar: (r: Resultado) => void;
}) {
  return (
    <View style={{ gap: 8 }} accessibilityRole="radiogroup" accessibilityLabel="Como foi a visita">
      <Texto tipo="forte">Como foi a visita?</Texto>
      {RESULTADOS.map((r) => {
        const marcado = r.valor === valor;
        return (
          <Pressable
            key={r.valor}
            accessibilityRole="radio"
            accessibilityState={{ checked: marcado }}
            accessibilityLabel={r.titulo}
            accessibilityHint={r.ajuda}
            onPress={() => aoMudar(r.valor)}
            style={[s.resultado, marcado && s.resultadoMarcado]}
          >
            <View style={[s.bolinha, marcado && s.bolinhaMarcada]} />
            <View style={{ flex: 1, gap: 2 }}>
              <Texto tipo="forte">{r.titulo}</Texto>
              <Texto tipo="sec">{r.ajuda}</Texto>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

function Previa({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri);
  return <VideoView player={player} style={{ height: 220, borderRadius: 10 }} nativeControls />;
}

function Camera({
  aoComecar,
  aoParar,
  aoTerminar,
  aoEscrever,
  aoSair,
}: {
  aoComecar: (parar: () => void) => void;
  aoParar: () => void;
  aoTerminar: (v: Gravado) => void;
  aoEscrever: () => void;
  aoSair: () => void;
}) {
  const [camera, pedirCamera] = useCameraPermissions();
  const [microfone, pedirMicrofone] = useMicrophonePermissions();
  const borda = useSafeAreaInsets();
  const ref = useRef<CameraView>(null);
  const [pronta, setPronta] = useState(false);
  const [inicio, setInicio] = useState<number | null>(null);
  const [passou, setPassou] = useState(0);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (inicio === null) return;
    const timer = setInterval(
      () => setPassou(Math.min(MAXIMO, Math.floor((Date.now() - inicio) / 1000))),
      250,
    );
    return () => clearInterval(timer);
  }, [inicio]);

  // Ainda lendo as permissões: sem isto, a tela de pedir permissão piscava a cada visita
  if (!camera || !microfone) return <View style={{ flex: 1, backgroundColor: '#000' }} />;
  const negada =
    (!camera.granted && !camera.canAskAgain) || (!microfone.granted && !microfone.canAskAgain);
  if (!camera.granted || !microfone.granted)
    return (
      <Tela titulo="Registrar a visita" aoVoltar={aoSair}>
        <Texto>
          Para gravar o relato, o app precisa da câmera, do microfone e da localização (para a
          Defesa Civil saber onde foi a visita).
        </Texto>
        {negada && (
          <Aviso tipo="amarelo">
            A permissão foi negada. Libere a câmera e o microfone nas configurações do celular, ou
            escreva o relato.
          </Aviso>
        )}
        <Botao
          onPress={() =>
            void (async () => {
              if (negada) return Linking.openSettings();
              await pedirCamera();
              await pedirMicrofone();
              await Location.requestForegroundPermissionsAsync().catch(() => null);
            })().catch(() => undefined)
          }
        >
          {negada ? 'Abrir as configurações' : 'Permitir câmera, microfone e localização'}
        </Botao>
        <Botao tipo="secundario" icone="escrever" onPress={aoEscrever}>
          Escrever em vez de gravar
        </Botao>
      </Tela>
    );

  const gravar = async () => {
    const comeco = Date.now();
    setErro(null);
    setPassou(0);
    setInicio(comeco);
    aoComecar(() => ref.current?.stopRecording());
    try {
      const v = await ref.current?.recordAsync({
        maxDuration: MAXIMO, // para sozinho em 60 s
        ...(Platform.OS === 'ios' && { codec: 'avc1' as const }),
      });
      const segundos = Math.min(MAXIMO, Math.max(1, Math.round((Date.now() - comeco) / 1000)));
      if (v) return aoTerminar({ uri: v.uri, segundos });
      setErro('O vídeo não foi gravado. Tente de novo.');
    } catch {
      setErro('O vídeo não foi gravado. Tente de novo.');
    } finally {
      aoParar();
    }
    setInicio(null);
  };
  const gravando = inicio !== null;

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <CameraView
        ref={ref}
        style={StyleSheet.absoluteFill}
        mode="video"
        facing="back"
        videoQuality="480p"
        videoBitrate={1_200_000}
        onCameraReady={() => setPronta(true)}
      />
      <View style={[s.topo, { paddingTop: borda.top + 10, minHeight: borda.top + 54 }]}>
        {!gravando && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Sair da câmera"
            hitSlop={12}
            onPress={aoSair}
            style={s.fechar}
          >
            <Icone nome="fechar" cor="#fff" tamanho={24} />
          </Pressable>
        )}
        {gravando && (
          <View style={s.gravando} accessibilityLiveRegion="none">
            <View style={s.pontoVermelho} />
            <TextoRN style={s.gravandoTexto}>
              gravando {minutos(passou)} / {minutos(MAXIMO)}
            </TextoRN>
          </View>
        )}
      </View>
      {!gravando && (
        <View style={s.instrucao}>
          <TextoRN style={s.instrucaoTexto}>
            Mostre a casa e conte como a pessoa está, quem está junto e o que falta.
          </TextoRN>
        </View>
      )}
      <View style={[s.base, { paddingBottom: borda.bottom + 16 }]}>
        <Erro>{erro}</Erro>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={gravando ? 'Parar de gravar' : 'Gravar'}
          accessibilityState={{ disabled: !pronta && !gravando }}
          disabled={!pronta && !gravando}
          onPress={() => (gravando ? ref.current?.stopRecording() : void gravar())}
          style={({ pressed }) => [s.aro, pressed && { opacity: 0.8 }, !pronta && !gravando && { opacity: 0.5 }]}
        >
          <View style={gravando ? s.quadrado : s.bola} />
        </Pressable>
        {!gravando && (
          <Pressable accessibilityRole="button" onPress={aoEscrever} hitSlop={8} style={s.escrever}>
            <Icone nome="escrever" cor="#fff" tamanho={19} />
            <TextoRN style={s.escreverTexto}>Escrever em vez de gravar</TextoRN>
          </Pressable>
        )}
      </View>
    </View>
  );
}

/** Depois de salvar: mostra o estado do relato na fila, ao vivo. */
const DEPOIS_DE_ENVIAR: Record<Resultado, string> = {
  resolvido: 'Marcado como resolvido. Não vai para a Defesa Civil.',
  nao_resolvido: 'Encaminhado à Defesa Civil, que assume daqui.',
  inconclusivo: 'Marcado como inconclusivo. Não vai para a Defesa Civil.',
};

export function RelatoSalvo({ id, nome, resultado }: { id: string; nome: string; resultado?: Resultado }) {
  const { fila, online, sincronizando } = useApp();
  const { recomecar, ir } = useNavegacao();
  const item = fila.find((i) => i.id === id);
  const estado: { selo: TipoSelo; icone: NomeIcone; rotulo: string; texto: string } = !item
    ? {
        selo: 'verde',
        icone: 'certo',
        rotulo: 'Enviado',
        texto: resultado ? DEPOIS_DE_ENVIAR[resultado] : 'O relato foi enviado.',
      }
    : item.erro
      ? { selo: 'laranja', icone: 'alerta', rotulo: 'Não aceito', texto: `A Defesa Civil não aceitou: ${item.erro}. Veja na fila de envio.` }
      : !online
        ? { selo: 'amarelo', icone: 'semSinal', rotulo: 'Guardado', texto: 'Está guardado no celular e vai sozinho quando voltar o sinal.' }
        : { selo: 'azul', icone: 'enviando', rotulo: sincronizando ? 'Enviando' : 'Na fila', texto: 'Enviando o relato…' };
  return (
    <Tela
      titulo="Relato salvo"
      secao="Relato salvo"
      rodape={
        <>
          <Botao icone="voltar" onPress={() => recomecar({ tela: 'chamados' })}>
            Voltar aos chamados
          </Botao>
          {item?.erro && (
            <Botao tipo="secundario" onPress={() => ir({ tela: 'fila' })}>
              Abrir a fila de envio
            </Botao>
          )}
        </>
      }
    >
      <View style={s.salvo}>
        <View style={s.certo}>
          <Icone nome="certo" cor={cor.verde} tamanho={40} traco={2.6} />
        </View>
        <Texto tipo="grande" style={{ textAlign: 'center' }}>
          Relato de {nome} salvo
        </Texto>
        <View style={{ alignSelf: 'center' }}>
          <Selo tipo={estado.selo} icone={estado.icone}>
            {estado.rotulo}
          </Selo>
        </View>
        <Texto style={{ textAlign: 'center' }} accessibilityLiveRegion="polite">
          {estado.texto}
        </Texto>
      </View>
    </Tela>
  );
}

const s = StyleSheet.create({
  linha: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  topo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  fechar: {
    position: 'absolute',
    left: 16,
    bottom: 0,
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  gravando: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  pontoVermelho: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#e5321b' },
  gravandoTexto: { color: '#fff', fontSize: 17, fontWeight: '700', fontVariant: ['tabular-nums'] },
  instrucao: {
    marginTop: 80,
    marginHorizontal: 20,
    padding: 14,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  instrucaoTexto: { color: '#fff', fontSize: 18, lineHeight: 25, textAlign: 'center' },
  base: { marginTop: 'auto', alignItems: 'center', gap: 14, paddingHorizontal: 16 },
  aro: {
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 5,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bola: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#e5321b' },
  quadrado: { width: 32, height: 32, borderRadius: 6, backgroundColor: '#e5321b' },
  escrever: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 22,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  escreverTexto: { color: '#fff', fontSize: 16, fontWeight: '700' },
  salvo: { alignItems: 'center', gap: 14, paddingTop: 24 },
  resultado: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 56,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: cor.borda,
    backgroundColor: cor.papel,
  },
  resultadoMarcado: { borderColor: cor.azul, backgroundColor: cor.azulFundo },
  bolinha: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: cor.sec },
  bolinhaMarcada: { borderWidth: 7, borderColor: cor.azul },
  certo: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: cor.verdeFundo,
  },
});
