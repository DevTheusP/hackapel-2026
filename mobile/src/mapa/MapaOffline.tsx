import { useMemo } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';
import type { Ponto } from './pagina';
import { paginaOffline } from './paginaOffline';

/** Mapa da visita, sem internet. Mostra o ponto da pessoa nas ruas de Pelotas. */
export function MapaOffline({ lat, lon }: Ponto) {
  // A página tem uns 4 MB: só refaz quando o ponto muda
  const html = useMemo(() => paginaOffline({ lat, lon }), [lat, lon]);
  return (
    <View
      style={{ height: 240, borderRadius: 10, overflow: 'hidden' }}
      accessibilityLabel="Mapa do local da visita"
    >
      <WebView
        source={{ html, baseUrl: 'https://nupdec.localhost/' }}
        originWhitelist={['*']}
        nestedScrollEnabled
      />
    </View>
  );
}
