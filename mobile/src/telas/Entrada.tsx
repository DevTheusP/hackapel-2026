import { useState } from 'react';
import { useApp } from '../Contexto';
import { useNavegacao } from '../navegacao';
import { Botao, Campo, Erro, Tela, Texto, useAcao } from '../ui';

export function Inicio() {
  const { ir } = useNavegacao();
  return (
    <Tela
      titulo="NUPDEC Pelotas"
      rodape={
        <Texto tipo="sec" style={{ textAlign: 'center' }}>
          Em emergência, ligue 199 (Defesa Civil), 193 (Bombeiros) ou 192 (SAMU).
        </Texto>
      }
    >
      <Texto tipo="grande">Voluntários e vizinhos cuidando de quem não consegue pedir ajuda.</Texto>
      <Botao onPress={() => ir({ tela: 'cadastro' })}>Quero ser voluntário</Botao>
      <Botao tipo="secundario" onPress={() => ir({ tela: 'login' })}>
        Já sou voluntário
      </Botao>
      <Texto tipo="titulo" style={{ marginTop: 16 }}>
        Conhece alguém que precisa?
      </Texto>
      <Texto>
        Um idoso que mora só, uma pessoa acamada ou com deficiência. Você não precisa ser
        voluntário para cadastrar.
      </Texto>
      <Botao tipo="secundario" onPress={() => ir({ tela: 'pessoa' })}>
        Cadastrar alguém que precisa de ajuda
      </Botao>
      <Botao tipo="liso" onPress={() => ir({ tela: 'termos' })}>
        Termos de uso e privacidade
      </Botao>
    </Tela>
  );
}

export function Login() {
  const { entrar } = useApp();
  const { voltar, ir } = useNavegacao();
  const { ocupado, erro, executar } = useAcao();
  const [contato, setContato] = useState('');
  const [senha, setSenha] = useState('');
  return (
    <Tela titulo="Entrar" aoVoltar={voltar}>
      <Campo
        rotulo="Seu telefone"
        placeholder="(53) 9XXXX-XXXX"
        keyboardType="phone-pad"
        autoComplete="tel"
        value={contato}
        onChangeText={setContato}
      />
      <Campo
        rotulo="Senha"
        secureTextEntry
        autoCapitalize="none"
        autoComplete="current-password"
        value={senha}
        onChangeText={setSenha}
      />
      <Erro>{erro}</Erro>
      <Botao
        ocupado={ocupado}
        desligado={!contato.trim() || !senha}
        onPress={() =>
          void executar(async () => {
            await entrar(contato, senha);
            voltar();
          })
        }
      >
        Entrar
      </Botao>
      <Botao tipo="liso" onPress={() => ir({ tela: 'cadastro' })}>
        Ainda não tenho cadastro
      </Botao>
    </Tela>
  );
}
