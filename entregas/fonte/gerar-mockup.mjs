import { readFileSync, writeFileSync } from 'node:fs';
import { NOME, EQUIPE } from './config.mjs';

const ler = arquivo => readFileSync(new URL(arquivo, import.meta.url), 'utf8');
const visita = ler('../../dashboard/src/comum/visita.svg')
  .replaceAll('rgb(79,103,255)', '#d9eaff').replaceAll('rgb(25,1,26)', '#0b1f3a')
  .replaceAll('rgb(255,127,0)', '#f58220').replaceAll('rgb(38,61,182)', '#0b3d91');

writeFileSync(new URL('../opcionais/mockup.html', import.meta.url), `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${NOME} · Demonstração da busca ativa</title>
<style>${ler('mockup.css')}</style></head>
<body>
<header><div class="marca" aria-hidden="true">${ler('../../geral/marca/farolpel-icone.svg')}</div>
<strong>${NOME}</strong><span>Mockup interativo · Dados fictícios</span>
<button data-ir="0" class="voltar">↻ Recomeçar</button></header>
<main>
<aside><small>Pelotas · RS</small><h1>Busca ativa</h1>
<p>Da casa de uma moradora fora do digital ao boletim público.</p>
<nav aria-label="Etapas da demonstração"></nav></aside>
<section><div id="guia"><button id="anterior" aria-label="Etapa anterior">←</button>
<div><small id="etapa"></small><h2 tabindex="-1"></h2></div></div>
<div id="tela"></div></section>
</main>
<footer>${EQUIPE} · Simulação offline</footer>
<template id="visita">${visita}</template>
<script>${ler('mockup.js')}</script></body></html>`);
