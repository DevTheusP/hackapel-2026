import { useState } from 'react';
import { api } from '../api/cliente';
import { useApp } from '../Contexto';
import { CampoLocal } from '../mapa/CampoLocal';
import type { Ponto } from '../mapa/pagina';
import { useNavegacao } from '../navegacao';
import { Botao, Campo, Erro, Marcar, Secao, Tela, useAcao } from '../ui';
import { useFalha } from './formulario';
import { mascaraTelefone } from './telefone';

export function CadastroVoluntario() {
  const { entrar } = useApp();
  const { ir, voltar, recomecar } = useNavegacao();
  const { ocupado, erro, executar } = useAcao();
  const f = useFalha<'nome' | 'contato' | 'senha' | 'ponto' | 'aceite'>();
  const [nome, setNome] = useState('');
  const [contato, setContato] = useState('');
  const [senha, setSenha] = useState('');
  const [ponto, setPonto] = useState<Ponto | null>(null);
  const [aceite, setAceite] = useState(false);

  const enviar = () => {
    const parou = !nome.trim()
      ? f.marcar('nome', 'Escreva o seu nome.')
      : contato.replace(/[^0-9A-Za-z]/g, '').length < 10
        ? f.marcar('contato', 'Escreva o seu telefone com DDD.')
        : senha.length < 8
          ? f.marcar('senha', 'A senha precisa ter no mínimo 8 caracteres.')
          : !ponto
            ? f.marcar('ponto', 'Informe onde você mora ou costuma estar.')
            : !aceite
              ? f.marcar('aceite', 'Para continuar, é preciso aceitar os termos.')
              : false;
    if (parou) return;
    f.limpar();
    void executar(async () => {
      await api('/voluntarios', {
        metodo: 'POST',
        corpo: { nome, contato, senha, ...ponto, aceite_termos: aceite },
      });
      // Sem isto, tentar de novo dizia "telefone já cadastrado"
      await entrar(contato, senha).catch(() => {
        throw new Error('Cadastro feito! Só faltou entrar: volte e toque em "Já sou voluntário".');
      });
      recomecar({ tela: 'conta' });
    });
  };

  return (
    <Tela
      titulo="Ser voluntário"
      aoVoltar={voltar}
      rodape={
        <>
          <Erro>{erro ?? f.noRodape}</Erro>
          <Botao ocupado={ocupado} onPress={enviar}>
            Enviar cadastro
          </Botao>
        </>
      }
    >
      <Secao titulo="Quem é você" />
      <Campo
        rotulo="Seu nome"
        ajuda="A Defesa Civil vê na aprovação e nos relatos."
        placeholder="Como você quer ser chamado"
        autoComplete="name"
        maxLength={120}
        value={nome}
        onChangeText={(t) => {
          setNome(t);
          f.mexeu('nome');
        }}
      />
      {f.erroDe('nome')}
      <Secao titulo="Como entrar no app" />
      <Campo
        rotulo="Seu telefone (WhatsApp)"
        ajuda="Serve para entrar no app e para a Defesa Civil falar com você."
        placeholder="(53) 99999-9999"
        keyboardType="phone-pad"
        autoComplete="tel"
        maxLength={40}
        value={contato}
        onChangeText={(t) => {
          setContato(mascaraTelefone(t));
          f.mexeu('contato');
        }}
      />
      {f.erroDe('contato')}
      <Campo
        rotulo="Senha"
        placeholder="Mínimo 8 caracteres"
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        value={senha}
        onChangeText={(t) => {
          setSenha(t);
          f.mexeu('senha');
        }}
      />
      {f.erroDe('senha')}
      <Secao titulo="Onde você está" />
      <CampoLocal
        rotulo="Onde você mora ou costuma estar"
        ajuda="Só a Defesa Civil vê. Os chamados da sua zona aparecem primeiro."
        valor={ponto}
        aoMudar={(p) => {
          setPonto(p);
          f.mexeu('ponto');
        }}
      />
      {f.erroDe('ponto')}
      <Secao titulo="Termos" />
      <Marcar
        marcado={aceite}
        aoMudar={(v) => {
          setAceite(v);
          f.mexeu('aceite');
        }}
      >
        Tenho 18 anos ou mais e aceito os termos. Sei que, se eu sair, os relatos que fiz continuam
        guardados.
      </Marcar>
      {f.erroDe('aceite')}
      <Botao tipo="liso" onPress={() => ir({ tela: 'termos' })}>
        Ler os termos
      </Botao>
    </Tela>
  );
}
