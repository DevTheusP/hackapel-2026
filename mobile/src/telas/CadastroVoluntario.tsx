import { useState } from 'react';
import { api } from '../api/cliente';
import { useApp } from '../Contexto';
import { CampoLocal } from '../mapa/CampoLocal';
import type { Ponto } from '../mapa/pagina';
import { useNavegacao } from '../navegacao';
import { Botao, Campo, Erro, Marcar, Tela, useAcao } from '../ui';

export function CadastroVoluntario() {
  const { entrar } = useApp();
  const { ir, voltar, recomecar } = useNavegacao();
  const { ocupado, erro, setErro, executar } = useAcao();
  const [nome, setNome] = useState('');
  const [contato, setContato] = useState('');
  const [senha, setSenha] = useState('');
  const [ponto, setPonto] = useState<Ponto | null>(null);
  const [aceite, setAceite] = useState(false);

  const enviar = () => {
    const falta = !nome.trim()
      ? 'Escreva o seu nome.'
      : contato.trim().length < 8
        ? 'Escreva o seu telefone com DDD.'
        : senha.length < 8
          ? 'A senha precisa ter no mínimo 8 caracteres.'
          : !ponto
            ? 'Informe onde você mora ou costuma estar.'
            : !aceite
              ? 'Para continuar, é preciso aceitar os termos.'
              : null;
    if (falta) return setErro(falta);
    void executar(async () => {
      await api('/voluntarios', {
        metodo: 'POST',
        corpo: { nome, contato, senha, ...ponto, aceite_termos: aceite },
      });
      await entrar(contato, senha);
      recomecar({ tela: 'conta' });
    });
  };

  return (
    <Tela
      titulo="Ser voluntário"
      aoVoltar={voltar}
      rodape={
        <>
          <Erro>{erro}</Erro>
          <Botao ocupado={ocupado} onPress={enviar}>
            Enviar cadastro
          </Botao>
        </>
      }
    >
      <Campo
        rotulo="Seu nome"
        ajuda="A Defesa Civil vê na aprovação e nos relatos."
        placeholder="Como você quer ser chamado"
        autoComplete="name"
        maxLength={120}
        value={nome}
        onChangeText={setNome}
      />
      <Campo
        rotulo="Seu telefone (WhatsApp)"
        ajuda="Serve para entrar no app e para a Defesa Civil falar com você."
        placeholder="(53) 9XXXX-XXXX"
        keyboardType="phone-pad"
        autoComplete="tel"
        maxLength={40}
        value={contato}
        onChangeText={setContato}
      />
      <Campo
        rotulo="Senha"
        placeholder="Mínimo 8 caracteres"
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        value={senha}
        onChangeText={setSenha}
      />
      <CampoLocal
        rotulo="Onde você mora ou costuma estar"
        ajuda="Só a Defesa Civil vê. Os chamados da sua zona aparecem primeiro."
        valor={ponto}
        aoMudar={setPonto}
      />
      <Marcar marcado={aceite} aoMudar={setAceite}>
        Tenho 18 anos ou mais e aceito os termos. Sei que, se eu sair, os relatos que fiz continuam
        guardados.
      </Marcar>
      <Botao tipo="liso" onPress={() => ir({ tela: 'termos' })}>
        Ler os termos
      </Botao>
    </Tela>
  );
}
