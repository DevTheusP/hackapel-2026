import { Alert } from 'react-native';
import { useApp } from '../Contexto';
import { useNavegacao } from '../navegacao';
import { Aviso, Botao, Cartao, Erro, Tela, Texto, useAcao } from '../ui';

export function Conta() {
  const { eu, fila, sair, sairDaPlataforma, sincronizar } = useApp();
  const { recomecar, ir } = useNavegacao();
  const { ocupado, erro, executar } = useAcao();
  const aprovado = eu?.status === 'aprovado';
  const naFila = fila.length
    ? ` ${fila.length === 1 ? 'Há 1 item que ainda não foi enviado e será perdido.' : `Há ${fila.length} itens que ainda não foram enviados e serão perdidos.`}`
    : '';

  const confirmar = (titulo: string, texto: string, acao: string, fazer: () => Promise<void>) =>
    Alert.alert(titulo, texto, [
      { text: 'Voltar', style: 'cancel' },
      {
        text: acao,
        style: 'destructive',
        onPress: () =>
          void executar(async () => {
            await fazer();
            recomecar({ tela: 'inicio' });
          }),
      },
    ]);

  return (
    <Tela
      titulo="Minha conta"
      aoVoltar={aprovado ? () => recomecar({ tela: 'chamados' }) : undefined}
      aoAtualizar={sincronizar}
      rodape={
        aprovado && (
          <Botao onPress={() => recomecar({ tela: 'chamados' })}>Ver os chamados</Botao>
        )
      }
    >
      {aprovado && (
        <Aviso tipo="verde">
          <Texto tipo="grande">Cadastro aprovado</Texto>
          <Texto>Você já pode ver os chamados.</Texto>
        </Aviso>
      )}
      {eu?.status === 'pendente' && (
        <Aviso tipo="azul">
          <Texto tipo="grande">Aguardando a Defesa Civil</Texto>
          <Texto>Seu cadastro foi recebido. Você não precisa fazer mais nada: assim que for aprovado, os chamados aparecem aqui.</Texto>
        </Aviso>
      )}
      {eu?.status === 'rejeitado' && (
        <Aviso tipo="laranja">
          <Texto tipo="grande">Cadastro não aprovado</Texto>
          {eu.motivo_rejeicao && <Texto>{eu.motivo_rejeicao}</Texto>}
        </Aviso>
      )}
      {eu ? (
        <Cartao>
          <Texto tipo="forte">{eu.nome}</Texto>
          <Texto>{eu.contato}</Texto>
          <Texto>Zona: {eu.zona_nome ?? 'fora das zonas de Pelotas'}</Texto>
          <Texto tipo="sec">
            Termos aceitos em {new Date(eu.termos_aceitos_em).toLocaleDateString('pt-BR')}
          </Texto>
        </Cartao>
      ) : (
        <Texto tipo="sec">Seus dados aparecem quando houver sinal.</Texto>
      )}
      <Erro>{erro}</Erro>
      <Botao tipo="liso" onPress={() => ir({ tela: 'termos' })}>
        Termos de uso e privacidade
      </Botao>
      <Botao
        tipo="secundario"
        ocupado={ocupado}
        onPress={() =>
          confirmar(
            'Sair da conta?',
            `Os chamados baixados são apagados deste celular.${naFila}`,
            'Sair',
            sair,
          )
        }
      >
        Sair da conta
      </Botao>
      <Botao
        tipo="liso"
        desligado={ocupado}
        onPress={() =>
          confirmar(
            'Sair da plataforma?',
            `Seu nome, telefone, senha e localização são apagados e a conta fica inativa. Os relatos que você enviou continuam guardados, sem o seu nome. Não dá para desfazer.${naFila}`,
            'Apagar meus dados',
            sairDaPlataforma,
          )
        }
      >
        Sair da plataforma
      </Botao>
    </Tela>
  );
}
