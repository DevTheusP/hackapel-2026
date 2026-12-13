import { openDatabaseAsync } from 'expo-sqlite';
import { createContext, use, useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { prepararBanco, umaPorVez, type BancoOffline } from './banco';

let aberto: Promise<BancoOffline> | null = null;

/**
 * Abre uma vez e nunca fecha. O SQLiteProvider do Expo fecha o banco quando o componente sai
 * ou recarrega, e quem ainda estava gravando recebia "NativeDatabase.prepareAsync rejected".
 */
function abrirBanco(): Promise<BancoOffline> {
  aberto ??= openDatabaseAsync('farolpel.db')
    .then(async (db) => {
      const banco = umaPorVez(db);
      await prepararBanco(banco);
      return banco;
    })
    .catch((e) => {
      aberto = null; // "Tentar de novo" abre do zero
      throw e;
    });
  return aberto;
}

const ContextoBanco = createContext<BancoOffline | null>(null);

export function useBanco(): BancoOffline {
  const db = use(ContextoBanco);
  if (!db) throw new Error('useBanco fora do ProvedorDoBanco');
  return db;
}

export function ProvedorDoBanco({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<BancoOffline | null>(null);
  const [falhou, setFalhou] = useState(false);
  const [vez, setVez] = useState(0);
  useEffect(() => {
    let ativo = true;
    abrirBanco()
      .then((b) => ativo && setDb(b))
      .catch((e) => {
        console.warn('Banco do celular não abriu:', String(e));
        if (ativo) setFalhou(true);
      });
    return () => {
      ativo = false;
    };
  }, [vez]);

  if (db) return <ContextoBanco value={db}>{children}</ContextoBanco>;
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24 }}>
      {falhou ? (
        <>
          <Text style={{ fontSize: 17, textAlign: 'center' }}>
            Não deu para abrir os dados guardados no celular.
          </Text>
          <Pressable
            accessibilityRole="button"
            style={{ padding: 14 }}
            onPress={() => {
              setFalhou(false);
              setVez(vez + 1);
            }}
          >
            <Text style={{ fontSize: 17, fontWeight: '700', color: '#0b3d91' }}>Tentar de novo</Text>
          </Pressable>
        </>
      ) : (
        <ActivityIndicator size="large" color="#0b3d91" />
      )}
    </View>
  );
}
