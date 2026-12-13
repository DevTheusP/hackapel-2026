import { useTermosLidos } from '../termosLidos';
import { cpfValido, mascaraCpf } from './cpf';
import { useState } from 'react';
import { api } from '../api/cliente';
import { useApp } from '../Contexto';
import {
  CampoEndereco,
  ENDERECO_VAZIO,
  problemasDoEndereco,
  textoDoEndereco,
  type Endereco,
} from '../mapa/CampoEndereco';
import type { Ponto } from '../mapa/pagina';
import { useNavegacao } from '../navegacao';
import { Botao, Campo, Erro, Marcar, Secao, Tela, useAcao } from '../ui';
import { useFalha } from './formulario';
import { mascaraTelefone } from './telefone';

export function CadastroVoluntario() {
  const { entrar } = useApp();
  const { ir, voltar, recomecar } = useNavegacao();
  const { ocupado, erro, executar } = useAcao();
  const f = useFalha({
    nome: 'Nome',
    cpf: 'CPF',
    contato: 'Telefone',
    senha: 'Senha',
    cep: 'CEP',
    rua: 'Rua',
    numero: 'Número',
    bairro: 'Bairro',
    ponto: 'Ponto no mapa',
    aceite: 'Termos de uso',
  });
  const [nome, setNome] = useState('');
  const [cpf, setCpf] = useState('');
  const [contato, setContato] = useState('');
  const [senha, setSenha] = useState('');
  const [ponto, setPonto] = useState<Ponto | null>(null);
  const [endereco, setEndereco] = useState<Endereco>(ENDERECO_VAZIO);
  const [aceite, setAceite] = useState(false);
  const termosLidos = useTermosLidos();

  const enviar = () => {
    const parou = f.conferir([
      ['nome', !nome.trim() && 'escreva o seu nome.'],
      [
        'cpf',
        !cpf.trim()
          ? 'escreva o seu CPF.'
          : !cpfValido(cpf) && 'os números não batem. Confira os 11 dígitos.',
      ],
      [
        'contato',
        contato.replace(/[^0-9A-Za-z]/g, '').length < 10 &&
          'escreva o telefone com DDD (ex.: 53 99999-9999).',
      ],
      ['senha', senha.length < 8 && 'precisa ter no mínimo 8 caracteres.'],
      ...(Object.entries(problemasDoEndereco(endereco)) as [
        'cep' | 'rua' | 'numero' | 'bairro',
        string | false,
      ][]),
      ['ponto', !ponto && 'marque no mapa onde você mora.'],
      [
        'aceite',
        !termosLidos
          ? 'abra os termos, leia até o fim e toque em "Li os termos".'
          : !aceite && 'marque que você aceita os termos.',
      ],
    ]);
    if (parou) return;
    f.limpar();
    void executar(async () => {
      await api('/voluntarios', {
        metodo: 'POST',
        corpo: {
          nome,
          cpf,
          contato,
          senha,
          endereco: textoDoEndereco(endereco),
          ...ponto,
          aceite_termos: aceite,
        },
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
        obrigatorio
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
      <Campo
        rotulo="CPF"
        obrigatorio
        ajuda="Só a Defesa Civil vê. Um cadastro por pessoa."
        placeholder="000.000.000-00"
        keyboardType="number-pad"
        maxLength={14}
        value={cpf}
        onChangeText={(t) => {
          setCpf(mascaraCpf(t));
          f.mexeu('cpf');
        }}
      />
      {f.erroDe('cpf')}
      <Secao titulo="Como entrar no app" />
      <Campo
        rotulo="Seu telefone (WhatsApp)"
        obrigatorio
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
        obrigatorio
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
      <Secao
        titulo="Onde você mora"
        ajuda="Só a Defesa Civil vê. Os chamados perto de você aparecem primeiro."
      />
      <CampoEndereco
        valor={endereco}
        aoMudar={setEndereco}
        ponto={ponto}
        aoMudarPonto={setPonto}
        erroDe={f.erroDe}
        mexeu={f.mexeu}
        ajudaGps="Em casa, o GPS marca o ponto e preenche o endereço. Confira antes de enviar."
      />
      <Secao titulo="Termos" />
      <Botao tipo={termosLidos ? 'liso' : undefined} onPress={() => ir({ tela: 'termos' })}>
        {termosLidos ? 'Ler os termos de novo' : 'Ler os termos (obrigatório)'}
      </Botao>
      <Marcar
        marcado={aceite}
        aoMudar={(v) => {
          // Só dá para aceitar depois de ler os termos até o fim
          if (v && !termosLidos) {
            f.marcar('aceite', 'abra os termos, leia até o fim e toque em "Li os termos".');
            return;
          }
          setAceite(v);
          f.mexeu('aceite');
        }}
      >
        Tenho 18 anos ou mais e aceito os termos. Sei que, se eu sair, os relatos que fiz continuam
        guardados.
      </Marcar>
      {f.erroDe('aceite')}
    </Tela>
  );
}
