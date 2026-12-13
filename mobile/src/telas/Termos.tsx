import { View } from 'react-native';
import { useNavegacao } from '../navegacao';
import { TERMOS } from '../termos';
import { marcarTermosLidos, useTermosLidos } from '../termosLidos';
import { Botao, Tela, Texto } from '../ui';

/** Texto embutido no app: dá para ler sem sinal. O botão no fim do texto libera o aceite nos cadastros. */
export function Termos() {
  const { voltar } = useNavegacao();
  const lidos = useTermosLidos();
  return (
    <Tela titulo="Termos de uso" aoVoltar={voltar}>
      <View style={{ gap: 10 }}>
        {TERMOS.split('\n').map((linha, i) => (
          <Linha key={i} texto={linha} />
        ))}
      </View>
      <View style={{ gap: 10, marginTop: 16 }}>
        {/* O botão fica no fim do texto: para tocar nele, a pessoa rolou tudo. Isso libera o aceite. */}
        <Texto tipo="forte">
          {lidos ? 'Você já leu os termos.' : 'Chegou ao fim? Confirme para liberar o aceite.'}
        </Texto>
        <Botao
          onPress={() => {
            marcarTermosLidos();
            voltar();
          }}
        >
          Li os termos
        </Botao>
      </View>
    </Tela>
  );
}

function Linha({ texto }: { texto: string }) {
  const limpo = texto.trim();
  if (!limpo || /^\|[-| ]+\|$/.test(limpo) || limpo === '| De quem | Dados |') return null;
  if (limpo.startsWith('#'))
    return (
      <Texto tipo="titulo" style={{ fontSize: 19, marginTop: 8 }}>
        {limpo.replace(/^#+ /, '')}
      </Texto>
    );
  if (limpo.startsWith('|')) {
    const [nome, ...resto] = limpo.slice(1, -1).split('|');
    return <Texto>{negrito(`**${nome.trim()}:** ${resto.join(' ').trim()}`)}</Texto>;
  }
  if (limpo.startsWith('- '))
    return (
      <View style={{ flexDirection: 'row', gap: 8, paddingLeft: texto.startsWith(' ') ? 20 : 0 }}>
        <Texto>•</Texto>
        <Texto style={{ flex: 1 }}>{negrito(limpo.slice(2))}</Texto>
      </View>
    );
  return <Texto>{negrito(limpo.replace(/^> /, ''))}</Texto>;
}

const negrito = (t: string) =>
  t.split('**').map((parte, i) =>
    i % 2 ? (
      <Texto key={i} tipo="forte">
        {parte}
      </Texto>
    ) : (
      parte
    ),
  );
