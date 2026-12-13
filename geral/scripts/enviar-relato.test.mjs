import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

// Cabeçalho MP4 mínimo para testar a duração sem precisar de um vídeo no git.
function mp4(ms, versao) {
  const dados = Buffer.alloc(48)
  dados.writeUInt32BE(48)
  dados.write('moov', 4)
  dados.writeUInt32BE(40, 8)
  dados.write('mvhd', 12)
  dados[16] = versao
  dados.writeUInt32BE(1000, versao ? 36 : 28)
  if (versao) dados.writeBigUInt64BE(BigInt(ms), 40)
  else dados.writeUInt32BE(ms, 32)
  return dados
}

test('ensaio de vídeo com fila de dois chamados', async (t) => {
  const pasta = await mkdtemp(join(tmpdir(), 'ensaio-'))
  t.after(() => rm(pasta, { recursive: true }))
  const video = join(pasta, 'minha visita.mp4')
  const envios = []
  const api = createServer(async (req, res) => {
    const partes = []
    for await (const parte of req) partes.push(parte)
    const corpo = Buffer.concat(partes)
    const json = (valor) => res.end(JSON.stringify(valor))
    if (req.url === '/api/auth/voluntario') return json({ token: 'teste' })
    if (req.url === '/api/chamados/voluntario') return json([{ id: 9 }, { id: 4 }])
    envios.push({ rota: req.url, corpo, auth: req.headers.authorization })
    if (req.url.endsWith('/upload')) return json({ url: '/video', chave: 'teste.mp4' })
    res.end()
  })
  await new Promise((resolve) => api.listen(0, '127.0.0.1', resolve))
  t.after(() => api.close())
  const script = fileURLToPath(new URL('./enviar-relato.mjs', import.meta.url))
  const rodar = (...args) =>
    promisify(execFile)(process.execPath, [script, ...args], {
      env: { ...process.env, API: 'http://127.0.0.1:' + api.address().port + '/api' },
    })

  assert.match((await rodar('--listar')).stdout, /^4 /m)
  await writeFile(video, mp4(60001, 0))
  await assert.rejects(rodar(video), /60 segundos/)
  await writeFile(video, mp4(500, 0))
  await assert.rejects(rodar(video, '99'), /indisponível/)
  assert.equal(envios.length, 0)

  for (const [args, id, versao, ms] of [
    [['4'], 4, 0, 500],
    [[], 9, 1, 60000],
  ]) {
    const dados = mp4(ms, versao)
    await writeFile(video, dados)
    await rodar(video, ...args)
    const [pedido, envio, relato] = envios.splice(0)
    assert.equal(JSON.parse(pedido.corpo).chamado_id, id)
    assert.deepEqual(envio.corpo, dados)
    assert.equal(envio.auth, undefined)
    const final = JSON.parse(relato.corpo)
    assert.equal(final.chamado_id, id)
    assert.equal(final.video_segundos, Math.ceil(ms / 1000))
    assert.equal(pedido.rota, '/api/relatos/' + final.id + '/upload')
  }
})
