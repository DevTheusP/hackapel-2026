import { useState } from 'react';
import { api } from '../api/cliente';
import { CampoLocal } from '../mapa/CampoLocal';
import type { Ponto } from '../mapa/pagina';
import { useNavegacao } from '../navegacao';
import { Aviso, Botao, Campo, Erro, Marcar, Opcoes, Tela, Texto, useAcao } from '../ui';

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
  const { ocupado, erro, setErro, executar } = useAcao();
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
          Se houver um chamado perto da casa, um voluntário pode ir até lá. Em emergência, ligue 199.
        </Texto>
      </Tela>
    );

  const enviar = () => {
    const anos = idade.trim() ? Number(idade) : null;
    const falta = !nome.trim()
      ? 'Escreva o nome da pessoa.'
      : anos !== null && !(Number.isInteger(anos) && anos >= 0 && anos <= 130)
        ? 'Confira a idade.'
        : !endereco.trim()
          ? 'Escreva o endereço ou uma referência.'
          : !ponto
            ? 'Marque a localização da casa. Sem ela, a pessoa não é achada.'
            : !quem
              ? 'Diga quem está cadastrando.'
              : !aceite
                ? 'Para continuar, é preciso aceitar os termos.'
                : null;
    if (falta) return setErro(falta);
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
          <Erro>{erro}</Erro>
          <Botao ocupado={ocupado} onPress={enviar}>
            Enviar cadastro
          </Botao>
        </>
      }
    >
      <Campo
        rotulo="Nome da pessoa"
        placeholder="Ex.: Maria"
        maxLength={120}
        value={nome}
        onChangeText={setNome}
      />
      <Campo
        rotulo="Idade"
        placeholder="Ex.: 82"
        keyboardType="number-pad"
        maxLength={3}
        value={idade}
        onChangeText={setIdade}
      />
      <Campo
        rotulo="Endereço ou referência"
        placeholder="Ex.: Rua X, 123, casa dos fundos, portão azul"
        maxLength={300}
        value={endereco}
        onChangeText={setEndereco}
      />
      <CampoLocal
        rotulo="Localização da casa"
        ajuda="Use o GPS estando na casa da pessoa, ou arraste o ponto no mapa."
        valor={ponto}
        aoMudar={setPonto}
      />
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
      <Campo
        rotulo="Telefone de um familiar ou vizinho"
        ajuda="Peça permissão a essa pessoa antes."
        placeholder="(53) 9XXXX-XXXX"
        keyboardType="phone-pad"
        maxLength={40}
        value={contato}
        onChangeText={setContato}
      />
      <Opcoes
        rotulo="Quem está cadastrando?"
        opcoes={[
          ['familia', 'Família'],
          ['vizinho', 'Vizinho'],
          ['voluntario', 'Voluntário'],
        ]}
        valor={quem}
        aoMudar={setQuem}
      />
      <Marcar marcado={aceite} aoMudar={setAceite}>
        Aceito os termos. A pessoa, ou quem responde por ela, está de acordo com o cadastro, ou ele
        é necessário para proteger a vida dela.
      </Marcar>
      <Botao tipo="liso" onPress={() => ir({ tela: 'termos' })}>
        Ler os termos
      </Botao>
    </Tela>
  );
}
