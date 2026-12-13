import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, BackHandler, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Provedor, useApp } from './src/Contexto';
import { ContextoNavegacao, type Rota } from './src/navegacao';
import { prepararBanco } from './src/offline/banco';
import { CadastroPessoa } from './src/telas/CadastroPessoa';
import { CadastroVoluntario } from './src/telas/CadastroVoluntario';
import { DetalheChamado, ListaChamados } from './src/telas/Chamados';
import { Conta } from './src/telas/Conta';
import { Fila } from './src/telas/Fila';
import { Inicio, Login } from './src/telas/Entrada';
import { NovoRelato, RelatoSalvo } from './src/telas/Relato';
import { Termos } from './src/telas/Termos';
import { cor } from './src/ui';

export default function App() {
  return (
    <SafeAreaProvider>
      <SQLiteProvider databaseName="nupdec.db" onInit={prepararBanco}>
        <Provedor>
          <Telas />
        </Provedor>
      </SQLiteProvider>
      <StatusBar style="dark" />
    </SafeAreaProvider>
  );
}

const SEM_LOGIN: Rota['tela'][] = ['inicio', 'login', 'cadastro', 'pessoa', 'termos'];

function Telas() {
  const { carregando, logado, eu } = useApp();
  const casa: Rota = !logado
    ? { tela: 'inicio' }
    : { tela: eu?.status === 'aprovado' ? 'chamados' : 'conta' };
  const [pilha, setPilha] = useState<Rota[]>([]);

  const navegacao = useMemo(
    () => ({
      ir: (rota: Rota) => setPilha((p) => [...p, rota]),
      voltar: () => setPilha((p) => p.slice(0, -1)),
      recomecar: (rota: Rota) => setPilha([rota]),
    }),
    [],
  );
  // Saiu ou a sessão venceu: telas de voluntário saem da frente
  const visivel = logado ? pilha : pilha.filter((r) => SEM_LOGIN.includes(r.tela));
  const rota = visivel.at(-1) ?? casa;
  const temVolta = visivel.length > 0;

  useEffect(() => {
    const escuta = BackHandler.addEventListener('hardwareBackPress', () => {
      if (temVolta) navegacao.voltar();
      return temVolta;
    });
    return () => escuta.remove();
  }, [temVolta, navegacao]);

  if (carregando)
    return (
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: cor.fundo }}>
        <ActivityIndicator size="large" color={cor.azul} />
      </View>
    );
  return (
    <ContextoNavegacao value={navegacao}>
      <Atual rota={rota} />
    </ContextoNavegacao>
  );
}

function Atual({ rota }: { rota: Rota }) {
  switch (rota.tela) {
    case 'inicio':
      return <Inicio />;
    case 'login':
      return <Login />;
    case 'cadastro':
      return <CadastroVoluntario />;
    case 'pessoa':
      return <CadastroPessoa />;
    case 'termos':
      return <Termos />;
    case 'chamados':
      return <ListaChamados />;
    case 'conta':
      return <Conta />;
    case 'fila':
      return <Fila />;
    case 'chamado':
      return <DetalheChamado inicial={rota.chamado} />;
    case 'relato':
      return <NovoRelato chamado={rota.chamado} />;
    case 'enviado':
      return <RelatoSalvo id={rota.id} nome={rota.nome} resultado={rota.resultado} />;
  }
}
