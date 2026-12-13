import * as Location from 'expo-location';
import { useEffect, useMemo, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import type { Chamado } from '../api/tipos';
import { MapaOffline } from '../mapa/MapaOffline';
import type { Ponto } from '../mapa/pagina';
import { andamento, calcularRota, emDistancia, type Modo } from '../mapa/rota';
import { useNavegacao } from '../navegacao';
import { Aviso, Botao, cor, Opcoes, Tela, Texto } from '../ui';

/** Saiu do caminho por mais que isto (já descontando o erro do GPS): calcula outra rota. */
const DESVIO = 40;
/** A pé, 4,5 km/h [estimativa]. */
const METROS_POR_MINUTO = 75;

type Posicao = Ponto & { erro: number };

/** Posição ao vivo. O GPS funciona sem internet. */
function usePosicao() {
  const [posicao, setPosicao] = useState<Posicao | null>(null);
  const [falha, setFalha] = useState<string | null>(null);
  const [vez, setVez] = useState(0);
  useEffect(() => {
    let ativo = true;
    let escuta: Location.LocationSubscription | undefined;
    const receber = ({ coords }: Location.LocationObject) => {
      if (!ativo) return;
      setFalha(null);
      setPosicao({ lat: coords.latitude, lon: coords.longitude, erro: coords.accuracy ?? 0 });
    };
    void (async () => {
      const { granted } = await Location.requestForegroundPermissionsAsync();
      if (!granted) {
        if (ativo) setFalha('Libere a localização do celular para ver a rota.');
        return;
      }
      // A última posição conhecida aparece na hora; a do GPS pode levar alguns segundos
      const ultima = await Location.getLastKnownPositionAsync({ maxAge: 5 * 60_000 }).catch(() => null);
      if (ultima) receber(ultima);
      const nova = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.High, distanceInterval: 5, timeInterval: 3000 },
        receber,
      );
      if (ativo) escuta = nova;
      else nova.remove();
    })().catch(() => ativo && setFalha('Ligue a localização do celular para ver a rota.'));
    return () => {
      ativo = false;
      escuta?.remove();
    };
  }, [vez]);
  const tentar = () => {
    setFalha(null);
    setVez(vez + 1);
  };
  return { posicao, falha, tentar };
}

export function RotaAteACasa({ chamado: c }: { chamado: Chamado }) {
  const { voltar } = useNavegacao();
  const { posicao, falha, tentar } = usePosicao();
  const [modo, setModo] = useState<Modo>('pe');
  /** De onde a rota atual foi calculada. Muda só quando a pessoa sai do caminho. */
  const [partida, setPartida] = useState<Ponto | null>(null);
  const alvo = c.vulneravel ?? c;
  const lat = alvo.lat!;
  const lon = alvo.lon!;

  const rota = useMemo(
    () => (partida ? calcularRota(partida, { lat, lon }, modo) : null),
    [partida, lat, lon, modo],
  );
  const agora = rota && posicao ? andamento(rota, posicao) : null;
  const saiu = posicao && (!partida || (agora ? agora.desvio > DESVIO + posicao.erro : !rota));
  if (saiu && (partida?.lat !== posicao.lat || partida.lon !== posicao.lon)) setPartida(posicao);

  const minutos = agora && Math.max(1, Math.round(agora.faltam / METROS_POR_MINUTO));
  return (
    <Tela
      titulo="Rota até a casa"
      aoVoltar={voltar}
      faixa={false}
      semRolagem
      rodape={
        <View style={{ gap: 10 }}>
          {agora ? (
            <View accessibilityLiveRegion="polite">
              <Texto tipo="grande" style={s.falta}>
                {agora.faltam < 30
                  ? 'Você chegou'
                  : `Faltam ${emDistancia(agora.faltam)}${modo === 'pe' ? ` · cerca de ${minutos} min a pé` : ''}`}
              </Texto>
              {rota!.ruas.length > 0 && (
                <Texto tipo="sec" numberOfLines={3}>
                  Caminho: {rota!.ruas.join(' → ')}
                </Texto>
              )}
            </View>
          ) : (
            <Texto tipo="forte">
              {falha ??
                (partida
                  ? 'Você está fora do mapa de Pelotas guardado no app.'
                  : 'Procurando a sua localização…')}
            </Texto>
          )}
          {falha && (
            <Botao tipo="secundario" compacto icone="local" onPress={tentar}>
              Tentar de novo
            </Botao>
          )}
          <Opcoes<Modo>
            rotulo="Como você vai"
            opcoes={[
              ['pe', 'A pé'],
              ['carro', 'De carro'],
            ]}
            valor={modo}
            aoMudar={setModo}
          />
          {partida && !rota && (
            <Botao tipo="liso" icone="local" onPress={() => void abrirEmOutroApp({ lat, lon })}>
              Abrir em outro app de mapas
            </Botao>
          )}
        </View>
      }
    >
      <Aviso tipo="amarelo">
        <Texto>O mapa não sabe quais ruas estão alagadas ou fechadas. Não entre na água.</Texto>
      </Aviso>
      <MapaOffline lat={lat} lon={lon} linha={rota?.linha} eu={posicao} cheio />
    </Tela>
  );
}

const s = StyleSheet.create({ falta: { fontWeight: '700', color: cor.tinta } });

/** Só quando a pessoa está fora de Pelotas e o mapa do app não alcança. */
async function abrirEmOutroApp({ lat, lon }: Ponto) {
  try {
    await Linking.openURL(`geo:${lat},${lon}?q=${lat},${lon}`);
  } catch {
    await Linking.openURL(`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=18/${lat}/${lon}`);
  }
}
