import { CameraView, useCameraPermissions, useMicrophonePermissions } from 'expo-camera';
import { randomUUID } from 'expo-crypto';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Chamado } from '../api/tipos';
import { useApp } from '../Contexto';
import { pegarGps } from '../mapa/CampoLocal';
import { useNavegacao } from '../navegacao';
import { apagarVideo, guardarVideo } from '../offline/arquivos';
import { Aviso, Botao, Campo, Erro, Tela, Texto, useAcao } from '../ui';
import { comprimir } from '../video/comprimir';

const MAXIMO = 60;
type Gravado = { uri: string; segundos: number };

export function NovoRelato({ chamado }: { chamado: Chamado }) {
  const { registrar } = useApp();
  const { voltar, recomecar } = useNavegacao();
  const { ocupado, erro, executar } = useAcao();
  const [gravando, setGravando] = useState(false);
  const [video, setVideo] = useState<Gravado | null>(null);
  const [texto, setTexto] = useState('');

  if (gravando)
    return (
      <Camera
        aoTerminar={(v) => {
          if (v) {
            apagarVideo(video?.uri ?? null);
            setVideo(v);
          }
          setGravando(false);
        }}
      />
    );

  const salvar = () =>
    void executar(async () => {
      const id = randomUUID();
      const guardado = video && (await guardarVideo(await comprimir(video.uri), id));
      // O relato vale mesmo sem GPS
      const gps = await pegarGps().catch(() => null);
      await registrar(chamado, {
        tipo: 'relato',
        id,
        dados: {
          texto: texto.trim() || null,
          lat: gps?.lat ?? null,
          lon: gps?.lon ?? null,
          video_local: guardado?.uri ?? null,
          video_segundos: video?.segundos ?? null,
          bytes: guardado?.bytes ?? 0,
          video_chave: null,
        },
      });
      if (video) apagarVideo(video.uri);
      recomecar({ tela: 'fila' });
    });

  return (
    <Tela
      titulo={`Relato: ${chamado.vulneravel?.nome ?? chamado.titulo}`}
      aoVoltar={() => {
        apagarVideo(video?.uri ?? null);
        voltar();
      }}
      rodape={
        <>
          <Erro>{erro}</Erro>
          <Botao ocupado={ocupado} desligado={!video && !texto.trim()} onPress={salvar}>
            {ocupado ? 'Preparando o vídeo…' : 'Salvar relato'}
          </Botao>
          <Texto tipo="sec" style={{ textAlign: 'center' }}>
            Funciona sem sinal. Envia sozinho depois.
          </Texto>
        </>
      }
    >
      {video ? (
        <>
          <Previa uri={video.uri} />
          <Texto tipo="sec">Vídeo de {video.segundos} s. Confira antes de salvar.</Texto>
          <Botao tipo="secundario" desligado={ocupado} onPress={() => setGravando(true)}>
            Gravar de novo
          </Botao>
        </>
      ) : (
        <>
          <Texto tipo="grande">
            Mostre a situação da casa e conte como a pessoa está, quem está com ela e o que está
            faltando agora.
          </Texto>
          <Aviso tipo="azul">Mostre o rosto das pessoas só se ajudar no atendimento.</Aviso>
          <Botao onPress={() => setGravando(true)}>Gravar vídeo (até 1 min)</Botao>
        </>
      )}
      <Campo
        rotulo="Observação (opcional)"
        ajuda="Complementa o vídeo, ou substitui quando não dá para falar."
        placeholder="Ex.: precisa de remédio hoje; árvore caída bloqueando a rua"
        multiline
        maxLength={500}
        value={texto}
        onChangeText={setTexto}
      />
    </Tela>
  );
}

function Previa({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri);
  return <VideoView player={player} style={{ height: 360, borderRadius: 10 }} nativeControls />;
}

function Camera({ aoTerminar }: { aoTerminar: (v: Gravado | null) => void }) {
  const [camera, pedirCamera] = useCameraPermissions();
  const [microfone, pedirMicrofone] = useMicrophonePermissions();
  const borda = useSafeAreaInsets();
  const ref = useRef<CameraView>(null);
  const [pronta, setPronta] = useState(false);
  const [inicio, setInicio] = useState<number | null>(null);
  const [resta, setResta] = useState(MAXIMO);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (inicio === null) return;
    const timer = setInterval(
      () => setResta(Math.max(0, Math.ceil(MAXIMO - (Date.now() - inicio) / 1000))),
      250,
    );
    return () => clearInterval(timer);
  }, [inicio]);

  if (!camera?.granted || !microfone?.granted)
    return (
      <Tela titulo="Gravar vídeo" aoVoltar={() => aoTerminar(null)}>
        <Texto>Para gravar o relato, o app precisa da câmera e do microfone.</Texto>
        {(camera?.canAskAgain === false || microfone?.canAskAgain === false) && (
          <Aviso tipo="amarelo">
            A permissão foi negada. Libere a câmera e o microfone nas configurações do celular, ou
            escreva o relato.
          </Aviso>
        )}
        <Botao
          onPress={() =>
            void (async () => {
              await pedirCamera();
              await pedirMicrofone();
            })()
          }
        >
          Permitir câmera e microfone
        </Botao>
      </Tela>
    );

  const gravar = async () => {
    const comeco = Date.now();
    setErro(null);
    setResta(MAXIMO);
    setInicio(comeco);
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
    }
    setInicio(null);
  };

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
      <View
        style={{ marginTop: 'auto', padding: 16, paddingBottom: borda.bottom + 16, gap: 10 }}
      >
        <Erro>{erro}</Erro>
        {inicio !== null ? (
          <>
            <Texto
              accessibilityLiveRegion="none"
              style={{
                color: '#fff',
                fontSize: 34,
                lineHeight: 44,
                fontWeight: '600',
                textAlign: 'center',
                textShadowColor: '#000',
                textShadowRadius: 6,
              }}
            >
              {`0:${String(resta).padStart(2, '0')}`.replace('0:60', '1:00')}
            </Texto>
            <Botao onPress={() => ref.current?.stopRecording()}>Parar</Botao>
          </>
        ) : (
          <>
            <Botao desligado={!pronta} onPress={() => void gravar()}>
              Começar a gravar
            </Botao>
            <Botao tipo="secundario" onPress={() => aoTerminar(null)}>
              Voltar
            </Botao>
          </>
        )}
      </View>
    </View>
  );
}
