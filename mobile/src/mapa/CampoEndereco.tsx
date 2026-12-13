import { useState } from 'react';
import { Linking, View } from 'react-native';
import { api } from '../api/cliente';
import { Asterisco, Botao, Campo, Erro, Texto, useAcao } from '../ui';
import { ErroDeLocal, pegarGps } from './CampoLocal';
import { MapaPonto } from './MapaPonto';
import type { Ponto } from './pagina';

/**
 * Endereço do morador em campos separados. O CEP é conferido no ViaCEP (público, sem chave);
 * sem internet, vale qualquer CEP de Pelotas (começa com 960) e a pessoa digita o resto.
 * Rua e bairro pelo GPS vêm da nossa API (ruas do GeoPelotas), sem geocodificador externo.
 */
export type Endereco = {
  cep: string;
  rua: string;
  numero: string;
  bairro: string;
  complemento: string;
  /** Resultado da conferência do CEP: null enquanto não conferiu ou sem internet. */
  cepConferido: 'ok' | 'nao_existe' | 'fora' | null;
};

export const ENDERECO_VAZIO: Endereco = {
  cep: '',
  rua: '',
  numero: '',
  bairro: '',
  complemento: '',
  cepConferido: null,
};

const CENTRO_DE_PELOTAS: Ponto = { lat: -31.7649, lon: -52.3371 };

export const mascaraCep = (t: string) => {
  const d = t.replace(/\D/g, '').slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
};

/** O que vai para a API no campo `endereco`. */
export const textoDoEndereco = (e: Endereco) =>
  `${e.rua.trim()}, ${e.numero.trim()}${e.complemento.trim() ? ` (${e.complemento.trim()})` : ''} - ${e.bairro.trim()} - CEP ${e.cep}`;

/** Problema de cada campo do endereço, ou false. */
export function problemasDoEndereco(e: Endereco) {
  const cep = e.cep.replace(/\D/g, '');
  return {
    cep:
      cep.length !== 8
        ? 'escreva os 8 números do CEP.'
        : e.cepConferido === 'nao_existe'
          ? 'este CEP não existe. Confira os números.'
          : e.cepConferido === 'fora' || !cep.startsWith('960')
            ? 'este CEP não é de Pelotas.'
            : false,
    rua: !e.rua.trim() && 'escreva o nome da rua.',
    numero: !e.numero.trim() && 'escreva o número da casa (ou "s/n").',
    bairro: !e.bairro.trim() && 'escreva o bairro.',
  } as const;
}

type ViaCep = {
  cep: string;
  logradouro: string;
  bairro: string;
  localidade: string;
  erro?: unknown;
};

async function viaCep(caminho: string): Promise<unknown> {
  const parar = new AbortController();
  const timer = setTimeout(() => parar.abort(), 6000);
  try {
    const r = await fetch(`https://viacep.com.br/ws/${caminho}/json/`, { signal: parar.signal });
    return r.ok ? await r.json() : null;
  } finally {
    clearTimeout(timer);
  }
}

/** "Rua Gonçalves Chaves" → CEP dessa rua em Pelotas (o do mesmo bairro, se houver). */
async function cepDaRua(rua: string, bairro: string | null): Promise<ViaCep | null> {
  const nome = rua.replace(/^(rua|avenida|av\.?|travessa|estrada|praça|alameda|rodovia)\s+/i, '');
  if (nome.length < 3) return null;
  const lista = await viaCep(`RS/Pelotas/${encodeURIComponent(nome)}`).catch(() => null);
  if (!Array.isArray(lista) || !lista.length) return null;
  const doBairro = bairro
    ? (lista as ViaCep[]).find((c) => c.bairro.toLowerCase() === bairro.toLowerCase())
    : undefined;
  return doBairro ?? (lista[0] as ViaCep);
}

export function CampoEndereco({
  valor,
  aoMudar,
  ponto,
  aoMudarPonto,
  erroDe,
  mexeu,
  ajudaGps = 'No local, o GPS marca o ponto e preenche o endereço. Confira antes de enviar.',
}: {
  ajudaGps?: string;
  valor: Endereco;
  aoMudar: (e: Endereco) => void;
  ponto: Ponto | null;
  aoMudarPonto: (p: Ponto) => void;
  erroDe: (campo: 'cep' | 'rua' | 'numero' | 'bairro' | 'ponto') => React.ReactNode;
  mexeu: (campo: 'cep' | 'rua' | 'numero' | 'bairro' | 'ponto') => void;
}) {
  const gps = useAcao();
  const [nosAjustes, setNosAjustes] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const [zona, setZona] = useState<string | null>(null);

  const mudar = (campo: keyof Endereco, texto: string) => {
    aoMudar({ ...valor, [campo]: texto });
    if (campo !== 'complemento' && campo !== 'cepConferido') mexeu(campo);
  };

  const novoPonto = (p: Ponto) => {
    aoMudarPonto(p);
    mexeu('ponto');
    api<{ zona: { nome: string } | null }>(`/zonas/de?lat=${p.lat}&lon=${p.lon}`)
      .then((r) => setZona(r.zona?.nome ?? null))
      .catch(() => undefined);
  };

  /** CEP completo: confere e preenche rua e bairro; o mapa vai para a rua se ainda não tem ponto. */
  const conferirCep = async (cep: string, base: Endereco) => {
    setAviso('Conferindo o CEP…');
    const r = (await viaCep(cep.replace(/\D/g, '')).catch(() => undefined)) as
      ViaCep | null | undefined;
    if (r === undefined) {
      setAviso('Sem internet para conferir o CEP. Preencha a rua e o bairro.');
      return aoMudar({ ...base, cepConferido: null });
    }
    if (!r || r.erro) {
      setAviso(null);
      return aoMudar({ ...base, cepConferido: 'nao_existe' });
    }
    if (r.localidade !== 'Pelotas') {
      setAviso(null);
      return aoMudar({ ...base, cepConferido: 'fora' });
    }
    setAviso(r.logradouro ? null : 'CEP geral de Pelotas: escreva a rua e o bairro.');
    aoMudar({
      ...base,
      rua: r.logradouro || base.rua,
      bairro: r.bairro || base.bairro,
      cepConferido: 'ok',
    });
    if (r.logradouro) {
      mexeu('rua');
      if (r.bairro) mexeu('bairro');
    }
    if (!ponto && r.logradouro)
      api<{ ponto: Ponto | null }>(`/zonas/rua?nome=${encodeURIComponent(r.logradouro)}`)
        .then((x) => x.ponto && novoPonto(x.ponto))
        .catch(() => undefined);
  };

  /** GPS primeiro: marca o ponto e tenta preencher rua, bairro e CEP. */
  const usarLocalizacao = () =>
    void gps.executar(async () => {
      setNosAjustes(false);
      let p: Ponto;
      try {
        p = await pegarGps();
      } catch (e) {
        setNosAjustes(e instanceof ErroDeLocal && e.configuracoes);
        throw e;
      }
      novoPonto(p);
      const perto = await api<{ rua: string | null; bairro: string | null }>(
        `/zonas/de?lat=${p.lat}&lon=${p.lon}`,
      ).catch(() => null);
      if (!perto?.rua) {
        setAviso('Ponto marcado. Não achamos a rua: preencha o endereço abaixo.');
        return;
      }
      const cep = await cepDaRua(perto.rua, perto.bairro);
      aoMudar({
        ...valor,
        rua: cep?.logradouro || perto.rua,
        bairro: cep?.bairro || perto.bairro || valor.bairro,
        cep: cep ? cep.cep : valor.cep,
        cepConferido: cep ? 'ok' : valor.cepConferido,
      });
      for (const c of ['rua', 'bairro', 'cep'] as const) mexeu(c);
      setAviso('Confira o que preenchemos e escreva o número da casa.');
    });

  return (
    <View style={{ gap: 12 }}>
      <Botao tipo="secundario" icone="local" ocupado={gps.ocupado} onPress={usarLocalizacao}>
        Usar minha localização atual
      </Botao>
      <Texto tipo="sec">{ajudaGps}</Texto>
      <Erro>{gps.erro}</Erro>
      {nosAjustes && (
        <Botao tipo="liso" onPress={() => void Linking.openSettings()}>
          Abrir as configurações do celular
        </Botao>
      )}
      {aviso && <Texto tipo="sec">{aviso}</Texto>}

      <Campo
        rotulo="CEP"
        obrigatorio
        placeholder="96000-000"
        keyboardType="number-pad"
        maxLength={9}
        value={valor.cep}
        onChangeText={(t) => {
          const cep = mascaraCep(t);
          const base = { ...valor, cep, cepConferido: null };
          aoMudar(base);
          mexeu('cep');
          if (cep.replace(/\D/g, '').length === 8) void conferirCep(cep, base);
        }}
      />
      {erroDe('cep')}
      <Campo
        rotulo="Rua"
        obrigatorio
        placeholder="Ex.: Rua Gonçalves Chaves"
        maxLength={150}
        value={valor.rua}
        onChangeText={(t) => mudar('rua', t)}
      />
      {erroDe('rua')}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Campo
            rotulo="Número"
            obrigatorio
            placeholder="Ex.: 123 ou s/n"
            maxLength={10}
            value={valor.numero}
            onChangeText={(t) => mudar('numero', t)}
          />
        </View>
        <View style={{ flex: 2 }}>
          <Campo
            rotulo="Bairro"
            obrigatorio
            placeholder="Ex.: Centro"
            maxLength={80}
            value={valor.bairro}
            onChangeText={(t) => mudar('bairro', t)}
          />
        </View>
      </View>
      {erroDe('numero')}
      {erroDe('bairro')}
      <Campo
        rotulo="Complemento ou referência"
        placeholder="Ex.: casa dos fundos, portão azul"
        maxLength={100}
        value={valor.complemento}
        onChangeText={(t) => mudar('complemento', t)}
      />

      <Texto tipo="forte">
        Ponto no mapa
        <Asterisco />
      </Texto>
      {ponto ? (
        <>
          <MapaPonto ponto={ponto} aoMover={novoPonto} />
          <Texto tipo="sec">
            Arraste o ponto até a casa.
            {zona ? ` Zona: ${zona}.` : ''}
          </Texto>
        </>
      ) : (
        <Botao tipo="liso" onPress={() => novoPonto(CENTRO_DE_PELOTAS)}>
          Marcar no mapa
        </Botao>
      )}
      {erroDe('ponto')}
    </View>
  );
}
