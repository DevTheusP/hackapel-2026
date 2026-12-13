import { useState } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';
import { paginaDoMapa, type Ponto } from './pagina';

/** Mapa com um ponto que dá para arrastar. Leaflet dentro de uma WebView. */
export function MapaPonto({ ponto, aoMover }: { ponto: Ponto; aoMover: (p: Ponto) => void }) {
  // Só recarrega o mapa quando o ponto vem de fora (GPS); arrastar não recarrega
  const [base, setBase] = useState({ ponto, vez: 0 });
  const [arrastado, setArrastado] = useState<Ponto | null>(null);
  if (ponto !== arrastado && ponto !== base.ponto) setBase({ ponto, vez: base.vez + 1 });

  return (
    <View style={{ height: 280, borderRadius: 10, overflow: 'hidden' }}>
      <WebView
        key={base.vez}
        // baseUrl: o OpenStreetMap recusa pedido sem endereço de origem
        source={{ html: paginaDoMapa(base.ponto), baseUrl: 'https://farolpel.localhost/' }}
        applicationNameForUserAgent="FarolPel-Voluntario/1.0"
        nestedScrollEnabled
        onMessage={(e) => {
          const p = JSON.parse(e.nativeEvent.data) as Ponto;
          setArrastado(p);
          aoMover(p);
        }}
      />
    </View>
  );
}
