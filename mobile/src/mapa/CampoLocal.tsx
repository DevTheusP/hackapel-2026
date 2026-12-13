import * as Location from 'expo-location';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { api } from '../api/cliente';
import { Botao, Erro, Texto, useAcao } from '../ui';
import { MapaPonto } from './MapaPonto';
import type { Ponto } from './pagina';

const CENTRO_DE_PELOTAS: Ponto = { lat: -31.7649, lon: -52.3371 };

export async function pegarGps(): Promise<Ponto> {
  const { granted } = await Location.requestForegroundPermissionsAsync();
  if (!granted)
    throw new Error('Sem permissão para usar a localização. Marque o ponto no mapa.');
  let timer: ReturnType<typeof setTimeout> | undefined;
  const agora = await Promise.race([
    Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
    new Promise<null>((ok) => (timer = setTimeout(() => ok(null), 15_000))),
  ])
    .catch(() => null)
    .finally(() => clearTimeout(timer));
  const p = agora ?? (await Location.getLastKnownPositionAsync({ maxAge: 5 * 60_000 }));
  if (!p) throw new Error('Não achamos a sua localização. Marque o ponto no mapa.');
  return { lat: +p.coords.latitude.toFixed(6), lon: +p.coords.longitude.toFixed(6) };
}

/** GPS ou ponto arrastado no mapa, mostrando a zona. */
export function CampoLocal({
  rotulo,
  ajuda,
  valor,
  aoMudar,
}: {
  rotulo: string;
  ajuda: string;
  valor: Ponto | null;
  aoMudar: (p: Ponto | null) => void;
}) {
  const { ocupado, erro, executar } = useAcao();
  const [zona, setZona] = useState<{ de: Ponto; nome: string | null } | null>(null);

  useEffect(() => {
    if (!valor) return;
    let atual = true;
    api<{ zona: { nome: string } | null }>(`/zonas/de?lat=${valor.lat}&lon=${valor.lon}`)
      .then((r) => atual && setZona({ de: valor, nome: r.zona?.nome ?? null }))
      .catch(() => undefined); // sem a zona o cadastro funciona do mesmo jeito
    return () => {
      atual = false;
    };
  }, [valor]);

  return (
    <View style={{ gap: 8 }}>
      <Texto tipo="forte">{rotulo}</Texto>
      <Texto tipo="sec">{ajuda}</Texto>
      <Botao
        tipo="secundario"
        ocupado={ocupado}
        onPress={() => void executar(async () => aoMudar(await pegarGps()))}
      >
        Usar minha localização
      </Botao>
      <Erro>{erro}</Erro>
      {valor ? (
        <>
          <MapaPonto ponto={valor} aoMover={aoMudar} />
          <Texto tipo="sec">
            Arraste o ponto para corrigir.
            {zona?.de === valor &&
              (zona.nome ? ` Zona: ${zona.nome}.` : ' Este ponto está fora das zonas de Pelotas.')}
          </Texto>
        </>
      ) : (
        <Botao tipo="liso" onPress={() => aoMudar(CENTRO_DE_PELOTAS)}>
          Marcar no mapa
        </Botao>
      )}
    </View>
  );
}
