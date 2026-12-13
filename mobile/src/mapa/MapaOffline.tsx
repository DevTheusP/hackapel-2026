import { useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';
import type { Ponto } from './pagina';
import { paginaOffline } from './paginaOffline';

/**
 * Mapa da visita, sem internet. Mostra a casa nas ruas de Pelotas e, na tela da rota,
 * o caminho e onde o voluntário está.
 */
export function MapaOffline({
  lat,
  lon,
  linha,
  eu,
  cheio,
}: Ponto & {
  linha?: [number, number][];
  eu?: Ponto | null;
  /** Ocupa o espaço que sobrar em vez da altura fixa do cartão. */
  cheio?: boolean;
}) {
  // A página tem uns 4 MB: só refaz quando o ponto muda. Rota e posição entram por mensagem
  const html = useMemo(() => paginaOffline({ lat, lon }), [lat, lon]);
  const mapa = useRef<WebView<object>>(null);
  const [pronto, setPronto] = useState(false);

  useEffect(() => {
    if (pronto && linha) mapa.current?.injectJavaScript(`mostrarRota(${JSON.stringify(linha)});true;`);
  }, [pronto, linha]);
  useEffect(() => {
    if (pronto && eu) mapa.current?.injectJavaScript(`mostrarEu(${eu.lon},${eu.lat});true;`);
  }, [pronto, eu]);

  return (
    <View
      style={cheio ? { flex: 1 } : { height: 240, borderRadius: 10, overflow: 'hidden' }}
      accessibilityLabel={cheio ? 'Mapa com a rota até a casa' : 'Mapa do local da visita'}
    >
      <WebView
        ref={mapa}
        source={{ html, baseUrl: 'https://farolpel.localhost/' }}
        originWhitelist={['*']}
        nestedScrollEnabled
        onLoadStart={() => setPronto(false)}
        onMessage={(e) => {
          if (e.nativeEvent.data === 'pronto') setPronto(true);
        }}
      />
    </View>
  );
}
