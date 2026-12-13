import * as Location from 'expo-location';
import { useEffect, useState } from 'react';
import { Linking, Platform, View } from 'react-native';
import { api } from '../api/cliente';
import { Botao, Erro, Texto, useAcao } from '../ui';
import { MapaPonto } from './MapaPonto';
import type { Ponto } from './pagina';

const CENTRO_DE_PELOTAS: Ponto = { lat: -31.7649, lon: -52.3371 };

/** Erro da localização já em português; `configuracoes` quando só dá para liberar nos ajustes do celular. */
export class ErroDeLocal extends Error {
  constructor(
    mensagem: string,
    readonly configuracoes = false,
  ) {
    super(mensagem);
  }
}

/**
 * Pede a permissão, liga o GPS se precisar e devolve a posição.
 * O módulo nativo devolve erros em inglês ("Location services are disabled"...):
 * aqui todo erro vira uma frase em português que diz o que fazer.
 */
export async function pegarGps(): Promise<Ponto> {
  const permissao = await Location.requestForegroundPermissionsAsync().catch(() => null);
  if (!permissao?.granted)
    throw permissao && !permissao.canAskAgain
      ? new ErroDeLocal(
          'A localização foi bloqueada para este app. Libere nas configurações do celular ou marque o ponto no mapa.',
          true,
        )
      : new ErroDeLocal(
          'Sem permissão para usar a localização. Toque de novo e escolha "Permitir", ou marque o ponto no mapa.',
        );

  const ligado = await Location.hasServicesEnabledAsync().catch(() => true);
  if (!ligado) {
    // No Android abre o aviso do sistema para ligar a localização
    const ligou =
      Platform.OS === 'android' &&
      (await Location.enableNetworkProviderAsync().then(
        () => true,
        () => false,
      ));
    if (!ligou)
      throw new ErroDeLocal(
        'A localização do celular está desligada. Ligue o GPS ou marque o ponto no mapa.',
      );
  }

  let timer: ReturnType<typeof setTimeout> | undefined;
  const agora = await Promise.race([
    Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
    new Promise<null>((ok) => (timer = setTimeout(() => ok(null), 15_000))),
  ])
    .catch(() => null)
    .finally(() => clearTimeout(timer));
  const p =
    agora ?? (await Location.getLastKnownPositionAsync({ maxAge: 5 * 60_000 }).catch(() => null));
  if (!p)
    throw new ErroDeLocal(
      'Não achamos a sua localização. Vá para perto de uma janela ou marque o ponto no mapa.',
    );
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
  const [nosAjustes, setNosAjustes] = useState(false);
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
        onPress={() =>
          void executar(async () => {
            setNosAjustes(false);
            try {
              aoMudar(await pegarGps());
            } catch (e) {
              setNosAjustes(e instanceof ErroDeLocal && e.configuracoes);
              throw e;
            }
          })
        }
      >
        Usar minha localização
      </Botao>
      <Erro>{erro}</Erro>
      {nosAjustes && (
        <Botao tipo="liso" onPress={() => void Linking.openSettings()}>
          Abrir as configurações do celular
        </Botao>
      )}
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
