import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { createWriteStream } from 'node:fs';
import { copyFile, mkdir, rename, rm, stat } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { pipeline } from 'node:stream/promises';
import type { Readable } from 'node:stream';
import type { S3Client } from '@aws-sdk/client-s3';

export const VIDEO_TIPO = 'video/mp4';
export const VIDEO_MAX_BYTES = 10 * 1024 * 1024;
export const VIDEO_MAX_SEGUNDOS = 60;
const VALIDADE_S = 15 * 60;

export const chaveDoVideo = (relato_id: string) =>
  `relatos/${relato_id}/video.mp4`;

/** Onde os vídeos ficam. A API só assina endereços; o celular envia direto para cá. */
export interface Storage {
  urlDeEnvio(chave: string): Promise<string>;
  urlDeLeitura(chave: string): Promise<string>;
  tamanho(chave: string): Promise<number | null>;
  baixar(chave: string, destino: string): Promise<void>;
  apagar(chave: string): Promise<void>;
}
export const STORAGE = Symbol('STORAGE');

/**
 * ARQUIVOS_DRIVER=disco (padrão): grava em api/data/arquivos, sem Docker.
 * As URLs assinadas apontam para a própria API (arquivos.controller.ts).
 */
export class StorageEmDisco implements Storage {
  private readonly segredo = randomBytes(32);

  constructor(
    private readonly pasta = resolve(
      process.env.ARQUIVOS_DIR ?? 'data/arquivos',
    ),
  ) {}

  caminho(chave: string): string {
    return join(this.pasta, chave);
  }

  async urlDeEnvio(chave: string) {
    return this.assinar('PUT', chave);
  }

  async urlDeLeitura(chave: string) {
    return this.assinar('GET', chave);
  }

  conferir(metodo: string, chave: string, exp: string, assinatura: string) {
    const esperado = Buffer.from(this.hmac(metodo, chave, exp));
    const recebido = Buffer.from(assinatura);
    return (
      Number(exp) > Date.now() / 1000 &&
      esperado.length === recebido.length &&
      timingSafeEqual(esperado, recebido)
    );
  }

  async tamanho(chave: string) {
    return stat(this.caminho(chave)).then(
      (s) => s.size,
      () => null,
    );
  }

  /** Grava num arquivo temporário e troca no fim: envio que cai no meio não deixa vídeo quebrado. */
  async gravar(chave: string, dados: Readable) {
    const destino = this.caminho(chave);
    const temporario = `${destino}.${randomBytes(4).toString('hex')}.parte`;
    await mkdir(dirname(destino), { recursive: true });
    let total = 0;
    try {
      await pipeline(
        dados,
        async function* (origem: AsyncIterable<Buffer>) {
          for await (const parte of origem) {
            total += parte.length;
            if (total > VIDEO_MAX_BYTES) throw new ArquivoGrandeDemais();
            yield parte;
          }
        },
        createWriteStream(temporario),
      );
      await rename(temporario, destino);
    } catch (erro) {
      await rm(temporario, { force: true });
      throw erro;
    }
  }

  async baixar(chave: string, destino: string) {
    await copyFile(this.caminho(chave), destino);
  }

  async apagar(chave: string) {
    await rm(dirname(this.caminho(chave)), { recursive: true, force: true });
  }

  private assinar(metodo: string, chave: string) {
    const exp = String(Math.floor(Date.now() / 1000) + VALIDADE_S);
    return `/api/arquivos/${chave}?exp=${exp}&sig=${this.hmac(metodo, chave, exp)}`;
  }

  private hmac(metodo: string, chave: string, exp: string) {
    return createHmac('sha256', this.segredo)
      .update(`${metodo}\n${chave}\n${exp}`)
      .digest('base64url');
  }
}

export class ArquivoGrandeDemais extends Error {}

/**
 * ARQUIVOS_DRIVER=s3: qualquer storage compatível com S3 (SeaweedFS no docker-compose).
 * S3_PUBLIC_ENDPOINT é o endereço que o celular e o painel enxergam.
 */
export class StorageS3 implements Storage {
  private readonly bucket = process.env.S3_BUCKET ?? 'nupdec';
  private clientes?: Promise<{ interno: S3Client; publico: S3Client }>;

  async urlDeEnvio(chave: string) {
    const { PutObjectCommand } = await import('@aws-sdk/client-s3');
    const { getSignedUrl } = await import('@aws-sdk/s3-request-presigner');
    const { publico } = await this.conectar();
    return getSignedUrl(
      publico,
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: chave,
        ContentType: VIDEO_TIPO,
      }),
      { expiresIn: VALIDADE_S },
    );
  }

  async urlDeLeitura(chave: string) {
    const { GetObjectCommand } = await import('@aws-sdk/client-s3');
    const { getSignedUrl } = await import('@aws-sdk/s3-request-presigner');
    const { publico } = await this.conectar();
    return getSignedUrl(
      publico,
      new GetObjectCommand({ Bucket: this.bucket, Key: chave }),
      { expiresIn: VALIDADE_S },
    );
  }

  async tamanho(chave: string) {
    const { HeadObjectCommand } = await import('@aws-sdk/client-s3');
    const { interno } = await this.conectar();
    try {
      const r = await interno.send(
        new HeadObjectCommand({ Bucket: this.bucket, Key: chave }),
      );
      return r.ContentLength ?? 0;
    } catch (erro) {
      const status = (erro as { $metadata?: { httpStatusCode?: number } })
        .$metadata?.httpStatusCode;
      if (status === 404) return null;
      throw erro;
    }
  }

  async baixar(chave: string, destino: string) {
    const { GetObjectCommand } = await import('@aws-sdk/client-s3');
    const { interno } = await this.conectar();
    const r = await interno.send(
      new GetObjectCommand({ Bucket: this.bucket, Key: chave }),
    );
    await pipeline(r.Body as Readable, createWriteStream(destino));
  }

  async apagar(chave: string) {
    const { DeleteObjectCommand } = await import('@aws-sdk/client-s3');
    const { interno } = await this.conectar();
    await interno.send(
      new DeleteObjectCommand({ Bucket: this.bucket, Key: chave }),
    );
  }

  private conectar() {
    this.clientes ??= this.criarClientes().catch((erro: unknown) => {
      this.clientes = undefined; // tenta de novo na próxima chamada
      throw erro;
    });
    return this.clientes;
  }

  private async criarClientes() {
    const { CreateBucketCommand, HeadBucketCommand, S3Client } =
      await import('@aws-sdk/client-s3');
    const endpoint = process.env.S3_ENDPOINT ?? 'http://localhost:8333';
    const criar = (url: string) =>
      new S3Client({
        endpoint: url,
        region: process.env.S3_REGION ?? 'us-east-1',
        forcePathStyle: true,
        // Sem isto o SDK põe um checksum na URL assinada que o celular não envia
        requestChecksumCalculation: 'WHEN_REQUIRED',
        responseChecksumValidation: 'WHEN_REQUIRED',
        credentials: {
          accessKeyId: process.env.S3_ACCESS_KEY ?? 'nupdec',
          secretAccessKey: process.env.S3_SECRET_KEY ?? 'nupdec-local',
        },
      });
    const interno = criar(endpoint);
    const publico = criar(process.env.S3_PUBLIC_ENDPOINT || endpoint);
    await interno
      .send(new HeadBucketCommand({ Bucket: this.bucket }))
      .catch(() =>
        interno.send(new CreateBucketCommand({ Bucket: this.bucket })),
      );
    return { interno, publico };
  }
}
