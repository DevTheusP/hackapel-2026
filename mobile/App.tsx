import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, BackHandler, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Provedor, useApp } from './src/Contexto';
import { ContextoNavegacao, TelaVisivel, type Rota } from './src/navegacao';
import { ProvedorDoBanco } from './src/offline/abrir';
import { CadastroPessoa } from './src/telas/CadastroPessoa';
import { CadastroVoluntario } from './src/telas/CadastroVoluntario';
import { DetalheChamado, ListaChamados } from './src/telas/Chamados';
import { Conta } from './src/telas/Conta';
import { Fila } from './src/telas/Fila';
import { Inicio, Login } from './src/telas/Entrada';
import { NovoRelato, RelatoSalvo } from './src/telas/Relato';
import { RotaAteACasa } from './src/telas/Rota';
import { Termos } from './src/telas/Termos';
import { cor } from './src/ui';

export default function App() {
  return (
    <SafeAreaProvider>
      <ProvedorDoBanco>
        <Provedor>
          <Telas />
        </Provedor>
      </ProvedorDoBanco>
      <StatusBar style="dark" />
    </SafeAreaProvider>
  );
}

const SEM_LOGIN: Rota['tela'][] = ['inicio', 'login', 'cadastro', 'pessoa', 'termos'];
/** Continuam montadas quando outra tela abre por cima: ler os termos não apaga o que foi preenchido. */
const COM_RASCUNHO: Rota['tela'][] = ['cadastro', 'pessoa', 'relato'];

function Telas() {
  const { carregando, logado, eu } = useApp();
  const casa: Rota = !logado
    ? { tela: 'inicio' }
    : { tela: eu?.status === 'aprovado' ? 'chamados' : 'conta' };
  const [pilha, setPilha] = useState<Rota[]>([]);

  const navegacao = useMemo(
    () => ({
      ir: (rota: Rota) => setPilha((p) => [...p, rota]),
      // Sem login, tira a última tela que aparece (as de voluntário ficam escondidas)
      voltar: () =>
        setPilha((p) => {
          const i = p.findLastIndex((r) => logado || SEM_LOGIN.includes(r.tela));
          return p.filter((_, j) => j !== i);
        }),
      recomecar: (rota: Rota) => setPilha([rota]),
    }),
    [logado],
  );
  // Saiu ou a sessão venceu: telas de voluntário saem da frente
  const visivel = logado ? pilha : pilha.filter((r) => SEM_LOGIN.includes(r.tela));
  const telas = [casa, ...visivel];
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
      {telas.map((rota, i) => {
        const naFrente = i === telas.length - 1;
        if (!naFrente && !COM_RASCUNHO.includes(rota.tela)) return null;
        return (
          <TelaVisivel key={`${i}-${rota.tela}`} value={naFrente}>
            <View style={naFrente ? { flex: 1 } : { display: 'none' }}>
              <Atual rota={rota} />
            </View>
          </TelaVisivel>
        );
      })}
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
    case 'rota':
      return <RotaAteACasa chamado={rota.chamado} />;
    case 'enviado':
      return <RelatoSalvo id={rota.id} nome={rota.nome} resultado={rota.resultado} />;
  }
}
