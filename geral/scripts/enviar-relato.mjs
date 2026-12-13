// Ensaio local com o voluntário do seed. Requer apenas o Node 24 do projeto.
import { randomUUID } from 'node:crypto'
import { readFile, stat } from 'node:fs/promises'
import voluntarios from '../docs/mock/voluntarios.json' with { type: 'json' }

const api = (process.env.API || 'http://127.0.0.1:8000/api').replace(/\/+$/, '')
const uso = 'Uso: node geral/scripts/enviar-relato.mjs --listar ou <video.mp4> [id-do-chamado]'

// MP4: percorre caixas irmãs até achar o cabeçalho do filme (moov/mvhd).
function caixa(dados, tipo) {
  for (let pos = 0; pos + 8 <= dados.length;) {
    let tamanho = dados.readUInt32BE(pos)
    const inicio = pos + (tamanho === 1 ? 16 : 8)
    if (inicio > dados.length) break
    if (tamanho === 1) tamanho = Number(dados.readBigUInt64BE(pos + 8))
    if (tamanho === 0) tamanho = dados.length - pos
    const fim = pos + tamanho
    if (fim < inicio || fim > dados.length) break
    if (dados.toString('ascii', pos + 4, pos + 8) === tipo) return dados.subarray(inicio, fim)
    pos = fim
  }
  throw new Error('MP4 inválido ou incompleto. Falta a caixa ' + tipo)
}

function duracao(video) {
  const cabecalho = caixa(caixa(video, 'moov'), 'mvhd')
  const longo = cabecalho[0] === 1
  if ((!longo && cabecalho[0] !== 0) || cabecalho.length < (longo ? 32 : 20))
    throw new Error('Cabeçalho de duração do MP4 inválido.')
  const escala = cabecalho.readUInt32BE(longo ? 20 : 12)
  const unidades = longo ? Number(cabecalho.readBigUInt64BE(24)) : cabecalho.readUInt32BE(16)
  const segundos = Math.ceil(unidades / escala)
  if (!escala || !segundos || segundos > 60)
    throw new Error('Use um vídeo de até 60 segundos com duração definida.')
  return segundos
}

async function requisicao(etapa, url, opcoes) {
  const resposta = await fetch(url, { ...opcoes, signal: AbortSignal.timeout(30000) })
  if (!resposta.ok) throw new Error(etapa + ' falhou (HTTP ' + resposta.status + ').')
  return resposta
}

async function executar([arquivo, alvo, ...extras]) {
  const listar = arquivo === '--listar'
  if (!arquivo || extras.length || (alvo !== undefined && (listar || !/^[1-9]\d*$/.test(alvo))))
    throw new Error(uso)
  if (!listar) {
    const info = await stat(arquivo)
    if (!info.isFile() || !info.size || info.size > 10 * 1024 * 1024)
      throw new Error('Use um arquivo MP4 não vazio de até 10 MB.')
  }
  const video = listar ? null : await readFile(arquivo)
  const segundos = video && duracao(video)
  const headers = { 'Content-Type': 'application/json' }
  const post = (rota, dados) =>
    requisicao(rota, api + rota, {
      method: 'POST',
      headers,
      body: JSON.stringify(dados),
    })
  const { contato } = voluntarios.find((v) => v.id === 1)
  const login = await post('/auth/voluntario', { contato, senha: 'voluntario-local' })
  headers.Authorization = 'Bearer ' + (await login.json()).token
  const lista = await requisicao('Consulta de chamados', api + '/chamados/voluntario', { headers })
  const chamados = await lista.json()
  if (!chamados.length) throw new Error('Nenhum chamado aberto para o voluntário da demo.')
  if (listar) {
    for (const c of chamados) console.log(c.id, c.origem, c.titulo)
    return
  }
  const chamado = alvo ? chamados.find((c) => c.id === Number(alvo)) : chamados[0]
  if (!chamado) throw new Error('Chamado indisponível. Confira os IDs com --listar.')
  const chamado_id = chamado.id
  const id = randomUUID()
  const upload = await post('/relatos/' + id + '/upload', {
    chamado_id,
    content_type: 'video/mp4',
    bytes: video.length,
    segundos,
  })
  const { url, chave } = await upload.json()
  // A assinatura já autoriza o envio, inclusive quando o destino é externo.
  await requisicao('Envio do vídeo', new URL(url, api), {
    method: 'PUT',
    headers: { 'Content-Type': 'video/mp4' },
    body: video,
  })
  await post('/relatos', {
    id,
    chamado_id,
    criado_em: new Date().toISOString(),
    video_chave: chave,
    video_segundos: segundos,
  })
  console.log('chamado=' + chamado_id + ' relato=' + id)
}

executar(process.argv.slice(2)).catch((erro) => {
  console.error(erro.message)
  process.exitCode = 1
})
