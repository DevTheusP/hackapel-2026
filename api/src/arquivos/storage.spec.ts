import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { StorageS3 } from './storage.js';

/** Servidor S3 de mentira: guarda o que recebe e anota os pedidos. */
describe('StorageS3', () => {
  const objetos = new Map<string, Buffer>();
  const pedidos: string[] = [];
  let servidor: Server;

  beforeAll(async () => {
    servidor = createServer((req, res) => {
      const caminho = req.url!.split('?')[0];
      pedidos.push(`${req.method} ${caminho}`);
      const partes: Buffer[] = [];
      req.on('data', (d: Buffer) => partes.push(d));
      req.on('end', () => {
        const objeto = objetos.get(caminho);
        if (req.method === 'PUT') objetos.set(caminho, Buffer.concat(partes));
        if (req.method === 'DELETE') objetos.delete(caminho);
        const leitura = req.method === 'HEAD' || req.method === 'GET';
        if (leitura && !objeto) return res.writeHead(404).end();
        res.writeHead(200, { 'Content-Length': leitura ? objeto!.length : 0 });
        res.end(req.method === 'GET' ? objeto : undefined);
      });
    });
    await new Promise<void>((ok) => servidor.listen(0, '127.0.0.1', ok));
    const { port } = servidor.address() as AddressInfo;
    vi.stubEnv('S3_ENDPOINT', `http://127.0.0.1:${port}`);
    vi.stubEnv('S3_PUBLIC_ENDPOINT', `http://127.0.0.1:${port}`);
    vi.stubEnv('S3_BUCKET', 'nupdec');
  });
  afterAll(() => {
    vi.unstubAllEnvs();
    servidor.close();
  });

  it('cria o bucket, assina o envio e acompanha o arquivo', async () => {
    const storage = new StorageS3();
    const chave = 'relatos/abc/video.mp4';
    const url = new URL(await storage.urlDeEnvio(chave));
    expect(pedidos).toEqual(['HEAD /nupdec/', 'PUT /nupdec/']);
    expect(url.pathname).toBe('/nupdec/relatos/abc/video.mp4');
    expect(url.searchParams.get('X-Amz-Expires')).toBe('900');
    // O celular não manda checksum: ele não pode estar na assinatura
    expect(url.search.toLowerCase()).not.toContain('checksum');

    expect(await storage.tamanho(chave)).toBeNull();
    await fetch(url, {
      method: 'PUT',
      body: 'video',
      headers: { 'Content-Type': 'video/mp4' },
    });
    expect(await storage.tamanho(chave)).toBe(5);
    await storage.apagar(chave);
    expect(await storage.tamanho(chave)).toBeNull();
  });
});
