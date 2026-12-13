import type { ReactNode } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import type { Eu } from '../api/tipos';
import { useApp } from '../Contexto';
import type { NomeIcone } from '../icones';
import { useNavegacao } from '../navegacao';
import { Aviso, Botao, Cartao, cor, Erro, Secao, Selo, Tela, Texto, useAcao } from '../ui';
import { mascaraTelefone } from './telefone';

type TipoSelo = Parameters<typeof Selo>[0]['tipo'];

const SITUACAO: Record<Eu['status'], { tipo: TipoSelo; icone: NomeIcone; rotulo: string }> = {
  aprovado: { tipo: 'verde', icone: 'certo', rotulo: 'Cadastro aprovado' },
  pendente: { tipo: 'azul', icone: 'relogio', rotulo: 'Aguardando a Defesa Civil' },
  rejeitado: { tipo: 'laranja', icone: 'alerta', rotulo: 'Cadastro não aprovado' },
};

function LinhaDado({
  rotulo,
  valor,
  children,
  ultima,
}: {
  rotulo: string;
  valor?: string;
  children?: ReactNode;
  ultima?: boolean;
}) {
  return (
    <View style={[s.linha, !ultima && s.separador]}>
      <Texto tipo="sec" style={s.rotulo}>
        {rotulo}
      </Texto>
      {children ?? <Texto tipo="forte">{valor}</Texto>}
    </View>
  );
}

export function Conta() {
  const { eu, fila, sair, sairDaPlataforma, sincronizar } = useApp();
  const { recomecar, ir, voltar } = useNavegacao();
  const { ocupado, erro, executar } = useAcao();
  const aprovado = eu?.status === 'aprovado';
  const situacao = eu ? SITUACAO[eu.status] : null;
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
            voltar();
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
      {eu && situacao ? (
        <>
          <Secao titulo="Seus dados" />
          <Cartao>
            <LinhaDado rotulo="Situação do cadastro">
              <Selo tipo={situacao.tipo} icone={situacao.icone}>
                {situacao.rotulo}
              </Selo>
            </LinhaDado>
            <LinhaDado rotulo="Nome" valor={eu.nome} />
            <LinhaDado rotulo="Telefone" valor={mascaraTelefone(eu.contato)} />
            <LinhaDado rotulo="Zona" valor={eu.zona_nome ?? 'Fora das zonas de Pelotas'} />
            <LinhaDado
              rotulo="Termos aceitos em"
              valor={new Date(eu.termos_aceitos_em).toLocaleDateString('pt-BR')}
              ultima
            />
          </Cartao>
          {eu.status === 'pendente' && (
            <Aviso tipo="azul">
              Seu cadastro foi recebido. Você não precisa fazer mais nada: assim que for aprovado,
              os chamados aparecem aqui.
            </Aviso>
          )}
          {eu.status === 'rejeitado' && (
            <Aviso tipo="laranja">
              <Texto tipo="forte">Motivo informado pela Defesa Civil</Texto>
              <Texto>
                {eu.motivo_rejeicao ?? 'Fale com a Defesa Civil para revisar o seu cadastro.'}
              </Texto>
            </Aviso>
          )}
        </>
      ) : (
        <Aviso tipo="amarelo">Seus dados aparecem quando houver sinal.</Aviso>
      )}
      <Erro>{erro}</Erro>
      <View style={s.acoes}>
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
        <Botao tipo="liso" onPress={() => ir({ tela: 'termos' })}>
          Termos de uso e privacidade
        </Botao>
      </View>
      <View style={s.encerrar}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: ocupado }}
          disabled={ocupado}
          onPress={() =>
            confirmar(
              'Sair da plataforma?',
              `Seu nome, telefone, senha e localização são apagados e a conta fica inativa. Os relatos que você enviou continuam guardados, sem o seu nome. Não dá para desfazer.${naFila}`,
              'Apagar meus dados',
              sairDaPlataforma,
            )
          }
          style={({ pressed }) => [
            s.botaoPlataforma,
            pressed && { opacity: 0.65 },
            ocupado && { opacity: 0.45 },
          ]}
        >
          <Texto style={s.textoPlataforma}>Sair da plataforma</Texto>
        </Pressable>
        <Texto tipo="sec" style={s.avisoPlataforma}>
          Apaga seus dados pessoais. Os relatos enviados continuam salvos, sem o seu nome.
        </Texto>
      </View>
    </Tela>
  );
}

const s = StyleSheet.create({
  linha: { gap: 2 },
  separador: { paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: cor.linha },
  rotulo: { fontSize: 13, lineHeight: 17 },
  acoes: { gap: 6 },
  encerrar: {
    marginTop: 4,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: cor.linha,
    gap: 0,
  },
  avisoPlataforma: { fontSize: 14, lineHeight: 19 },
  botaoPlataforma: {
    alignSelf: 'flex-start',
    minHeight: 44,
    justifyContent: 'center',
    paddingVertical: 4,
  },
  textoPlataforma: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
    color: cor.erro,
  },
});
