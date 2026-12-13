import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configurarApp } from '../src/configurar-app.js';

// Roda no SQLite em memória (vitest.config.e2e.ts): não precisa de Docker.
describe('API (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = configurarApp(
      moduleFixture.createNestApplication(),
    ) as INestApplication<App>;
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('GET /api/saude', () => {
    return request(app.getHttpServer()).get('/api/saude').expect(200).expect({
      ok: true,
      ia: 'fallback',
      transcricao: 'indisponivel',
      stub: false,
      banco: 'sqlite',
    });
  });

  it('cadastra voluntário pendente, lista e busca', async () => {
    const servidor = app.getHttpServer();

    const criado = await request(servidor)
      .post('/api/voluntarios')
      .send({
        nome: 'Carla',
        contato: '(53) 9XXXX-0005',
        lat: -31.7758,
        lon: -52.2401,
      })
      .expect(201);
    expect(criado.body).toMatchObject({
      nome: 'Carla',
      status: 'pendente',
      zona_id: null,
      decidido_em: null,
    });

    const pendentes = await request(servidor)
      .get('/api/voluntarios?status=pendente')
      .expect(200);
    expect(pendentes.body).toHaveLength(1);

    await request(servidor)
      .get('/api/voluntarios?status=aprovado')
      .expect(200)
      .expect([]);

    await request(servidor)
      .get(`/api/voluntarios/${criado.body.id}`)
      .expect(200)
      .expect((res) => expect(res.body.nome).toBe('Carla'));
  });

  it('responde 422 com {detail} para entrada inválida', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/voluntarios')
      .send({ nome: '' })
      .expect(422);
    expect(typeof res.body.detail).toBe('string');
  });

  it('responde 404 com {detail} para id inexistente', () => {
    return request(app.getHttpServer())
      .get('/api/voluntarios/999')
      .expect(404)
      .expect({ detail: 'Voluntário não encontrado' });
  });

  it('POST /api/ia/resumir organiza o relato (fallback)', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/ia/resumir')
      .send({ texto: 'Ela está bem, mas está sem o remédio da pressão' })
      .expect(200);
    expect(res.body).toMatchObject({
      origem: 'fallback',
      resumo: { situacao: 'precisa_ajuda', necessidades: ['remedio'] },
    });
  });
});
