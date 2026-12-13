import { useState } from 'react';
import { api } from '../api/cliente';
import { CampoLocal } from '../mapa/CampoLocal';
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
  const f = useFalha<'nome' | 'idade' | 'endereco' | 'ponto' | 'quem' | 'aceite'>();
  const [nome, setNome] = useState('');
  const [idade, setIdade] = useState('');
  const [endereco, setEndereco] = useState('');
  const [ponto, setPonto] = useState<Ponto | null>(null);
  const [condicoes, setCondicoes] = useState<Partial<Record<Condicao, boolean | null>>>({});
  const [observacao, setObservacao] = useState('');
  const [contato, setContato] = useState('');
  const [quem, setQuem] = useState<string>();
  const [aceite, setAceite] = useState(false);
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
          Anote o protocolo. Com ele, a pessoa ou quem responde por ela pode pedir à Defesa Civil
          para corrigir ou excluir o cadastro.
        </Texto>
        <Texto>
          Se houver um chamado perto da casa, um voluntário pode ir até lá. Em emergência, ligue
          199.
        </Texto>
      </Tela>
    );

  const enviar = () => {
    const anos = idade.trim() ? Number(idade) : null;
    const parou = !nome.trim()
      ? f.marcar('nome', 'Escreva o nome da pessoa.')
      : anos !== null && !(Number.isInteger(anos) && anos >= 0 && anos <= 130)
        ? f.marcar('idade', 'Confira a idade.')
        : !endereco.trim()
          ? f.marcar('endereco', 'Escreva o endereço ou uma referência.')
          : !ponto
            ? f.marcar('ponto', 'Marque a localização da casa. Sem ela, a pessoa não é achada.')
            : !quem
              ? f.marcar('quem', 'Diga quem está cadastrando.')
              : !aceite
                ? f.marcar('aceite', 'Para continuar, é preciso aceitar os termos.')
                : false;
    if (parou) return;
    f.limpar();
    void executar(async () =>
      setCriado(
        await api<Criado>('/vulneraveis', {
          metodo: 'POST',
          corpo: {
            nome,
            idade: anos,
            endereco,
            ...ponto,
            ...condicoes,
            observacao,
            contato_referencia: contato,
            cadastrado_por: quem,
            aceite_termos: aceite,
          },
        }),
      ),
    );
  };

  return (
    <Tela
      titulo="Cadastrar quem precisa"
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
      <Secao titulo="Quem é a pessoa" />
      <Campo
        rotulo="Nome da pessoa"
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
      <Secao titulo="Onde ela mora" ajuda="É por aqui que o voluntário chega até a casa." />
      <Campo
        rotulo="Endereço ou referência"
        placeholder="Ex.: Rua X, 123, casa dos fundos, portão azul"
        maxLength={300}
        value={endereco}
        onChangeText={(t) => {
          setEndereco(t);
          f.mexeu('endereco');
        }}
      />
      {f.erroDe('endereco')}
      <CampoLocal
        rotulo="Localização da casa"
        ajuda="Use o GPS estando na casa da pessoa, ou arraste o ponto no mapa."
        valor={ponto}
        aoMudar={(p) => {
          setPonto(p);
          f.mexeu('ponto');
        }}
      />
      {f.erroDe('ponto')}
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
      <Secao titulo="Quem cadastra" />
      <Campo
        rotulo="Telefone de um familiar ou vizinho"
        ajuda="Peça permissão a essa pessoa antes."
        placeholder="(53) 99999-9999"
        keyboardType="phone-pad"
        maxLength={40}
        value={contato}
        onChangeText={(t) => setContato(mascaraTelefone(t))}
      />
      <Opcoes
        rotulo="Quem está cadastrando?"
        opcoes={[
          ['familia', 'Família'],
          ['vizinho', 'Vizinho'],
          ['voluntario', 'Voluntário'],
        ]}
        valor={quem}
        aoMudar={(v) => {
          setQuem(v);
          f.mexeu('quem');
        }}
      />
      {f.erroDe('quem')}
      <Marcar
        marcado={aceite}
        aoMudar={(v) => {
          setAceite(v);
          f.mexeu('aceite');
        }}
      >
        Aceito os termos. A pessoa, ou quem responde por ela, está de acordo com o cadastro, ou ele
        é necessário para proteger a vida dela.
      </Marcar>
      {f.erroDe('aceite')}
      <Botao tipo="liso" onPress={() => ir({ tela: 'termos' })}>
        Ler os termos
      </Botao>
    </Tela>
  );
}
