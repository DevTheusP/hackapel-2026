import { StyleSheet, Text, View } from 'react-native';
import type { Chamado, Pessoa } from '../api/tipos';

/**
 * As mesmas etiquetas do painel da Defesa Civil: as 4 condições do cadastro, sempre na
 * mesma ordem. Sim = laranja com ✓; não ou não informado = contorno com ✕.
 */
const CONDICOES: [keyof Pessoa, string][] = [
  ['acamado', 'Acamada'],
  ['mobilidade_reduzida', 'Pouca mobilidade'],
  ['mora_sozinho', 'Sozinha'],
  ['deficiencia', 'Deficiência'],
];

export function EtiquetasPessoa({ p }: { p: Pessoa }) {
  return (
    <View style={s.linha}>
      {CONDICOES.map(([campo, rotulo]) => {
        const sim = p[campo] === true;
        return (
          <View
            key={campo}
            style={[s.etiqueta, sim ? s.sim : s.nao]}
            accessible
            accessibilityLabel={`${rotulo}: ${sim ? 'sim' : 'não'}`}
          >
            <Text style={sim ? s.textoSim : s.textoNao}>
              {sim ? '✓' : '✕'} {rotulo}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

/** Situação que muda a ordem agora (igual ao painel). Condições ficam nas etiquetas. */
const GRAVE = /Urgência|Ninguém atendeu|Relatos divergem|Precisa de ajuda/;
export const situacoesGraves = (c: Chamado) =>
  (c.prioridade?.motivos ?? []).filter((m) => GRAVE.test(m));

/** Nível de prioridade: etiqueta reta com faixa à esquerda, como no painel. */
export function NivelPrioridade({ c }: { c: Chamado }) {
  const nivel = c.prioridade?.nivel;
  if (nivel !== 'vida' && nivel !== 'alta') return null;
  const vida = nivel === 'vida';
  return (
    <View style={[s.nivel, vida ? s.nivelVida : s.nivelAlta]}>
      <Text style={[s.nivelTexto, { color: vida ? '#a3201a' : '#a4480b' }]}>
        {vida ? 'PRIORIDADE MÁXIMA' : 'PRIORIDADE ALTA'}
      </Text>
    </View>
  );
}

const s = StyleSheet.create({
  linha: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  etiqueta: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3, borderWidth: 1 },
  sim: { backgroundColor: '#f58220', borderColor: '#f58220' },
  nao: { backgroundColor: '#fff', borderColor: '#d5dde7' },
  textoSim: { color: '#0b1f3a', fontWeight: '700', fontSize: 14 },
  textoNao: { color: '#5b6878', fontSize: 14 },
  nivel: {
    alignSelf: 'flex-start',
    borderLeftWidth: 4,
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  nivelAlta: { backgroundColor: '#fff1e4', borderLeftColor: '#a4480b' },
  nivelVida: { backgroundColor: '#fdeceb', borderLeftColor: '#a3201a' },
  nivelTexto: { fontSize: 13, fontWeight: '800', letterSpacing: 0.6 },
});
