import { useTermosLidos } from '../termosLidos';
import { cpfValido, mascaraCpf } from './cpf';
import { useState } from 'react';
import { api } from '../api/cliente';
import {
  CampoEndereco,
  ENDERECO_VAZIO,
  problemasDoEndereco,
  textoDoEndereco,
  type Endereco,
} from '../mapa/CampoEndereco';
import type { Ponto } from '../mapa/pagina';
import { useNavegacao } from '../navegacao';
import { Aviso, Botao, Campo, Erro, Marcar, Opcoes, Secao, Tela, Texto, useAcao } from '../ui';
import { useFalha } from './formulario';
import { mascaraTelefone } from './telefone';

type Condicao = 'mora_sozinho' | 'acamado' | 'mobilidade_reduzida' | 'deficiencia';
type Criado = { protocolo: string; zona_nome: string | null };

const CONDICOES: [Condicao, string, string][] = [
  ['mora_sozinho', 'Mora sozinha?', 'Sim se passa a maior parte do dia sem ninguém em casa'],
  ['acamado', 'Fica acamada?', 'Sim se passa a maior parte do tempo na cama'],
  [
    'mobilidade_reduzida',
    'Tem dificuldade para andar?',
    'Usa bengala, andador, cadeira de rodas ou não consegue subir escada',
  ],
  [
    'deficiencia',
    'Tem alguma deficiência?',
    'Visual, auditiva, intelectual ou outra que dificulte entender um aviso ou sair sozinha',
  ],
];
const SIM_NAO: [boolean | null, string][] = [
  [true, 'Sim'],
  [false, 'Não'],
  [null, 'Não sei'],
];

export function CadastroPessoa() {
  const { ir, voltar } = useNavegacao();
  const { ocupado, erro, executar } = useAcao();
  const f = useFalha({
    nome: 'Nome do morador',
    cpf: 'CPF',
    idade: 'Idade',
    cep: 'CEP',
    rua: 'Rua',
    numero: 'Número',
    bairro: 'Bairro',
    ponto: 'Ponto da casa no mapa',
    aceite: 'Termos de uso',
  });
  const [nome, setNome] = useState('');
  const [cpf, setCpf] = useState('');
  const [idade, setIdade] = useState('');
  const [endereco, setEndereco] = useState<Endereco>(ENDERECO_VAZIO);
  const [ponto, setPonto] = useState<Ponto | null>(null);
  const [condicoes, setCondicoes] = useState<Partial<Record<Condicao, boolean | null>>>({});
  const [observacao, setObservacao] = useState('');
  const [apoioNome, setApoioNome] = useState('');
  const [apoioContato, setApoioContato] = useState('');
  const [aceite, setAceite] = useState(false);
  const termosLidos = useTermosLidos();
  const [criado, setCriado] = useState<Criado | null>(null);

  if (criado)
    return (
      <Tela titulo="Cadastro feito" rodape={<Botao onPress={voltar}>Concluir</Botao>}>
        <Aviso tipo="verde">
          <Texto>Protocolo</Texto>
          <Texto selectable style={{ fontSize: 34, lineHeight: 44, fontWeight: '600' }}>
            {criado.protocolo}
          </Texto>
          <Texto>Zona: {criado.zona_nome ?? 'fora das zonas de Pelotas'}</Texto>
        </Aviso>
        <Texto>
          A Defesa Civil vai conferir o cadastro. Depois de aprovado, se houver um chamado perto da
          casa, um voluntário pode ir até lá.
        </Texto>
        <Texto>
          Anote o protocolo. Com ele, a pessoa ou quem responde por ela pode pedir à Defesa Civil
          para corrigir ou excluir o cadastro. Em emergência, ligue 199.
        </Texto>
      </Tela>
    );

  const enviar = () => {
    const anos = idade.trim() ? Number(idade) : null;
    const parou = f.conferir([
      ['nome', !nome.trim() && 'escreva o nome do morador.'],
      [
        'cpf',
        !cpf.trim()
          ? 'escreva o CPF do morador.'
          : !cpfValido(cpf) && 'os números não batem. Confira os 11 dígitos.',
      ],
      [
        'idade',
        anos !== null &&
          !(Number.isInteger(anos) && anos >= 0 && anos <= 130) &&
          'escreva só números, de 0 a 130.',
      ],
      ...(Object.entries(problemasDoEndereco(endereco)) as [
        'cep' | 'rua' | 'numero' | 'bairro',
        string | false,
      ][]),
      ['ponto', !ponto && 'marque a localização da casa. Sem ela, o morador não é achado.'],
      [
        'aceite',
        !termosLidos
          ? 'abra os termos, leia até o fim e toque em "Li os termos".'
          : !aceite && 'marque que você aceita os termos.',
      ],
    ]);
    if (parou) return;
    f.limpar();
    void executar(async () =>
      setCriado(
        await api<Criado>('/vulneraveis', {
          metodo: 'POST',
          corpo: {
            nome,
            cpf,
            idade: anos,
            endereco: textoDoEndereco(endereco),
            ...ponto,
            ...condicoes,
            observacao,
            apoio_nome: apoioNome,
            apoio_contato: apoioContato,
            aceite_termos: aceite,
          },
        }),
      ),
    );
  };

  return (
    <Tela
      titulo="Cadastrar morador fora do digital"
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
      <Secao titulo="Quem é o morador" />
      <Campo
        rotulo="Nome do morador"
        obrigatorio
        placeholder="Ex.: Maria"
        maxLength={120}
        value={nome}
        onChangeText={(t) => {
          setNome(t);
          f.mexeu('nome');
        }}
      />
      {f.erroDe('nome')}
      <Campo
        rotulo="Idade"
        placeholder="Ex.: 82"
        keyboardType="number-pad"
        maxLength={3}
        value={idade}
        onChangeText={(t) => {
          setIdade(t);
          f.mexeu('idade');
        }}
      />
      {f.erroDe('idade')}
      <Campo
        rotulo="CPF"
        obrigatorio
        ajuda="Do morador. Só a Defesa Civil vê; evita cadastro em dobro."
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
      <Secao titulo="Onde ela mora" ajuda="É por aqui que o voluntário chega até a casa." />
      <CampoEndereco
        valor={endereco}
        aoMudar={setEndereco}
        ponto={ponto}
        aoMudarPonto={setPonto}
        erroDe={f.erroDe}
        mexeu={f.mexeu}
        ajudaGps="Estando na casa da pessoa, o GPS marca o ponto e preenche o endereço. Confira antes de enviar."
      />
      <Secao titulo="Como ela está" ajuda="Ajuda a Defesa Civil a saber quem visitar primeiro." />
      {CONDICOES.map(([campo, rotulo, ajuda]) => (
        <Opcoes
          key={campo}
          rotulo={rotulo}
          ajuda={ajuda}
          opcoes={SIM_NAO}
          valor={condicoes[campo]}
          aoMudar={(v) => setCondicoes({ ...condicoes, [campo]: v })}
        />
      ))}
      <Campo
        rotulo="Cuidados importantes no atendimento (opcional)"
        ajuda="Escreva só o que ajuda no atendimento. Não coloque diagnóstico detalhado, CPF ou documentos. Só a Defesa Civil e os voluntários do chamado veem."
        placeholder="Ex.: usa oxigênio em casa; não ouve bem, bata forte na porta; tem cachorro bravo"
        multiline
        maxLength={300}
        value={observacao}
        onChangeText={setObservacao}
      />
      <Secao
        titulo="Apoio (opcional)"
        ajuda="Um vizinho, familiar ou conhecido que a Defesa Civil pode procurar para saber da pessoa. Pode ser você. Peça permissão antes."
      />
      <Campo
        rotulo="Nome do apoio"
        placeholder="Ex.: Rosa, vizinha da frente"
        maxLength={120}
        value={apoioNome}
        onChangeText={setApoioNome}
      />
      <Campo
        rotulo="Telefone do apoio"
        placeholder="(53) 99999-9999"
        keyboardType="phone-pad"
        maxLength={40}
        value={apoioContato}
        onChangeText={(t) => setApoioContato(mascaraTelefone(t))}
      />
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
        Aceito os termos. A pessoa, ou quem responde por ela, está de acordo com o cadastro, ou ele
        é necessário para proteger a vida dela.
      </Marcar>
      {f.erroDe('aceite')}
    </Tela>
  );
}
