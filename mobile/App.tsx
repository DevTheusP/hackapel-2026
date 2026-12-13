import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { buscarSaude } from './src/api/cliente';
import { contarOcorrencias, prepararBanco } from './src/offline/banco';

export default function App() {
  return (
    <SQLiteProvider databaseName="nupdec.db" onInit={prepararBanco}>
      <Inicio />
      <StatusBar style="auto" />
    </SQLiteProvider>
  );
}

function Inicio() {
  const db = useSQLiteContext();
  const [api, setApi] = useState('Conectando à API...');
  const [offline, setOffline] = useState<number | null>(null);

  useEffect(() => {
    contarOcorrencias(db).then(setOffline).catch(() => setOffline(0));
    buscarSaude()
      .then((s) => setApi(`API ok · IA ${s.ia}`))
      .catch(() => setApi('Sem conexão com a API'));
  }, [db]);

  return (
    <View style={{ padding: 48 }}>
      <Text accessibilityRole="header">NUPDEC Voluntário</Text>
      <Text>{api}</Text>
      <Text>
        {offline === null ? 'Abrindo banco offline...' : `${offline} ocorrências salvas offline`}
      </Text>
    </View>
  );
}
