import { useState } from 'react';
import { useApp } from '../Contexto';
import { useNavegacao } from '../navegacao';
import { Botao, Campo, Cartao, Erro, Secao, Tela, Texto, useAcao } from '../ui';
import { mascaraTelefone } from './telefone';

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
      <Secao
        titulo="Para voluntários"
        ajuda="Vá até as pessoas perto de você quando a Defesa Civil chamar."
      />
      <Botao icone="pessoa" onPress={() => ir({ tela: 'cadastro' })}>
        Quero ser voluntário
      </Botao>
      <Botao tipo="secundario" onPress={() => ir({ tela: 'login' })}>
        Já sou voluntário
      </Botao>
      <Cartao>
        <Secao
          titulo="Conhece alguém que precisa?"
          ajuda="Um vizinho, familiar ou conhecido que mora só, fica acamado ou tem deficiência e não consegue pedir ajuda. A Defesa Civil confere o cadastro antes."
        />
        <Botao tipo="secundario" icone="local" onPress={() => ir({ tela: 'pessoa' })}>
          Cadastrar alguém que precisa de ajuda
        </Botao>
      </Cartao>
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
        placeholder="(53) 99999-9999"
        keyboardType="phone-pad"
        autoComplete="tel"
        value={contato}
        onChangeText={(t) => setContato(mascaraTelefone(t))}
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
