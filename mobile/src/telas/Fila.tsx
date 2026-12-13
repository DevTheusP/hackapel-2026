import { Alert } from 'react-native';
import type { ItemDaFila } from '../offline/banco';
import { useApp } from '../Contexto';
import { useNavegacao } from '../navegacao';
import { Aviso, Botao, Cartao, cor, emMB, Tela, Texto } from '../ui';

function descrever(i: ItemDaFila): string {
  if (i.tipo === 'interesse') return i.dados.interesse ? 'Eu vou' : 'Não vou mais';
  if (i.tipo === 'ninguem_atendeu') return 'Ninguém atendeu';
  return i.dados.video_local
    ? `Relato em vídeo, ${i.dados.video_segundos} s (${emMB(i.dados.bytes)})`
    : 'Relato escrito';
}

export function Fila() {
  const { fila, online, sincronizando, sincronizar, tentarDeNovo, descartar } = useApp();
  const { voltar } = useNavegacao();
  const esperando = fila.some((i) => !i.erro);
  return (
    <Tela
      titulo="Fila de envio"
      aoVoltar={voltar}
      rodape={
        esperando && (
          <Botao ocupado={sincronizando} desligado={!online} onPress={() => void sincronizar()}>
            {sincronizando ? 'Enviando…' : online ? 'Enviar agora' : 'Esperando sinal'}
          </Botao>
        )
      }
    >
      {fila.length ? (
        <Texto>Está guardado neste celular. Enviamos sozinho quando o sinal voltar.</Texto>
      ) : (
        <Aviso tipo="verde">Tudo enviado.</Aviso>
      )}
      {fila.map((i) => (
        <Cartao key={i.id}>
          <Texto tipo="forte">{i.titulo}</Texto>
          <Texto>{descrever(i)}</Texto>
          <Texto tipo="sec">{new Date(i.criado_em).toLocaleString('pt-BR')}</Texto>
          {i.erro && (
            <>
              <Texto style={{ color: cor.acao }}>Não foi aceito: {i.erro}</Texto>
              <Botao tipo="secundario" onPress={() => void tentarDeNovo(i)}>
                Tentar de novo
              </Botao>
              <Botao
                tipo="liso"
                onPress={() =>
                  Alert.alert('Apagar da fila?', 'O que está guardado aqui será perdido.', [
                    { text: 'Voltar', style: 'cancel' },
                    { text: 'Apagar', style: 'destructive', onPress: () => void descartar(i) },
                  ])
                }
              >
                Apagar
              </Botao>
            </>
          )}
        </Cartao>
      ))}
    </Tela>
  );
}
