import { randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configurarApp } from '../src/configurar-app.js';
import { cpfDeTeste } from '../src/comum/comum.js';
import { GeoService } from '../src/geo/geo.service.js';

// Roda no SQLite em memória (vitest.config.e2e.ts): não precisa de Docker.
const PONTO = { lat: -31.7665, lon: -52.233 };
const SENHA = 'senha-de-teste';
const quando = '2026-12-13T09:00:00-03:00';

describe('API (e2e)', () => {
  let app: INestApplication<App>;
  let admin: string;
  let pasta: string;

  type Metodo = 'get' | 'post' | 'put' | 'patch' | 'delete';
  const chamar = (metodo: Metodo, rota: string, token?: string) => {
    const r = request(app.getHttpServer())[metodo](`/api${rota}`);
    return token ? r.set('Authorization', `Bearer ${token}`) : r;
  };

  // CPF de teste válido e diferente a cada cadastro
  let cpfs = 0;
  const cpf = () => cpfDeTeste(50_000 + ++cpfs);

  const novaPessoa = async (nome: string, metrosAoNorte = 0) => {
    const { body } = await chamar('post', '/vulneraveis')
      .send({
        nome,
        idade: 80,
        cpf: cpf(),
        endereco: 'Rua Fictícia, 101',
        lat: PONTO.lat + metrosAoNorte / 111_320,
        lon: PONTO.lon,
        apoio_nome: 'Rosa (vizinha)',
        aceite_termos: true,
      })
      .expect(201);
    // O cadastro público entra pendente; a Defesa Civil aprova para entrar na busca
    await chamar('post', `/vulneraveis/${body.id}/aprovar`, admin).expect(200);
    return body as { id: number; protocolo: string; zona_nome: string };
  };

  const novoVoluntario = async (contato: string, aprovar = true) => {
    const { body } = await chamar('post', '/voluntarios')
      .send({
        nome: 'Carla',
        contato,
        cpf: cpf(),
        senha: SENHA,
        ...PONTO,
        aceite_termos: true,
      })
      .expect(201);
    if (aprovar)
      await chamar('patch', `/voluntarios/${body.id}`, admin)
        .send({ status: 'aprovado' })
        .expect(200);
    const login = await chamar('post', '/auth/voluntario')
      .send({ contato, senha: SENHA })
      .expect(200);
    return { id: body.id as number, token: login.body.token as string };
  };

  const novaFonte = async () => {
    const { body } = await chamar('post', '/integracoes', admin)
      .send({ nome: 'Central 199' })
      .expect(201);
    return body as { id: number; token: string };
  };

  const webhook = (token: string, extra: object = {}) =>
    chamar('post', '/integracoes/chamados')
      .set('X-Integracao-Token', token)
      .send({
        id_externo: 'A-1',
        categoria: 'Enchente',
        titulo: 'Alagamento',
        local: PONTO,
        ...extra,
      });

  const doVoluntario = async (token: string) =>
    (await chamar('get', '/chamados/voluntario', token).expect(200))
      .body as Record<string, any>[];

  beforeEach(async () => {
    pasta = mkdtempSync(join(tmpdir(), 'arquivos-'));
    process.env.ARQUIVOS_DIR = pasta;
    const modulo = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = configurarApp(
      modulo.createNestApplication({ logger: false }),
    ) as INestApplication<App>;
    await app.init();
    const { body } = await chamar('post', '/auth/admin')
      .send({ email: 'defesacivil@exemplo.com', senha: 'nupdec-local' })
      .expect(200);
    admin = body.token;
  });

  afterEach(async () => {
    await app.close();
    rmSync(pasta, { recursive: true, force: true });
  });

  it('GET /saude é público', async () => {
    await chamar('get', '/saude').expect(200, {
      ok: true,
      ia: 'fallback',
      banco: 'sqlite',
    });
  });

  it('GET /locais aceita uma busca opcional e rejeita parâmetros repetidos', async () => {
    const resultado = { ruas: ['Rua Central'], bairros: ['Centro'] };
    const sugerir = vi
      .spyOn(app.get(GeoService), 'sugestoes')
      .mockReturnValue(resultado);
    for (const rota of ['/locais', '/locais?busca=', '/locais?busca=%20a%20'])
      await chamar('get', rota, admin).expect(200, { ruas: [], bairros: [] });
    const { body } = await chamar(
      'get',
      '/locais?busca=rua&busca=bairro',
      admin,
    ).expect(422);
    expect(body.detail).toContain('Informe a busca uma única vez.');
    expect(sugerir).not.toHaveBeenCalled();
    await chamar('get', '/locais?busca=%20centro%20', admin).expect(
      200,
      resultado,
    );
    expect(sugerir).toHaveBeenCalledExactlyOnceWith('centro');
  });

  it('fecha o painel para quem não tem login ou é voluntário', async () => {
    const { token } = await novoVoluntario('(53) 90000-0001');
    for (const rota of [
      '/chamados',
      '/vulneraveis',
      '/voluntarios',
      '/integracoes',
      '/configuracoes',
      '/zonas',
      '/locais',
    ]) {
      await chamar('get', rota).expect(401);
      await chamar('get', rota, token).expect(403);
    }
    await chamar('post', '/auth/admin')
      .send({ email: 'defesacivil@exemplo.com', senha: 'errada' })
      .expect(401);
    await chamar('post', '/auth/sair', admin).expect(204);
    await chamar('get', '/chamados', admin).expect(401);
  });

  it('cadastro exige o aceite dos termos e não repete telefone', async () => {
    const dados = {
      nome: 'Carla',
      contato: '(53) 90000-0001',
      cpf: cpf(),
      senha: SENHA,
    };
    const semAceite = await chamar('post', '/voluntarios')
      .send(dados)
      .expect(422);
    expect(typeof semAceite.body.detail).toBe('string');
    const aceito = { ...dados, aceite_termos: true };
    const { body } = await chamar('post', '/voluntarios')
      .send(aceito)
      .expect(201);
    expect(body).toMatchObject({ status: 'pendente', termos_versao: '1' });
    expect(body).not.toHaveProperty('senha_hash');
    await chamar('post', '/voluntarios')
      .send({ ...aceito, contato: '53 900000001' })
      .expect(409);
  });

  it('CPF é obrigatório, validado e único no voluntário e no morador; o app nunca vê o CPF do morador', async () => {
    const voluntario = {
      nome: 'Davi',
      contato: '(53) 90000-0077',
      senha: SENHA,
      ...PONTO,
      aceite_termos: true,
    };
    await chamar('post', '/voluntarios').send(voluntario).expect(422);
    await chamar('post', '/voluntarios')
      .send({ ...voluntario, cpf: '123.456.789-00' })
      .expect(422);
    const meu = cpf();
    const { body: davi } = await chamar('post', '/voluntarios')
      .send({
        ...voluntario,
        cpf: `${meu.slice(0, 3)}.${meu.slice(3, 6)}.${meu.slice(6, 9)}-${meu.slice(9)}`,
      })
      .expect(201);
    expect(davi.cpf).toBe(meu);
    await chamar('post', '/voluntarios')
      .send({ ...voluntario, contato: '(53) 90000-0078', cpf: meu })
      .expect(409);

    const morador = {
      nome: 'Olga',
      endereco: 'Rua Fictícia, 104',
      lat: PONTO.lat,
      lon: PONTO.lon,
      aceite_termos: true,
    };
    await chamar('post', '/vulneraveis').send(morador).expect(422);
    const dela = cpf();
    const { body: olga } = await chamar('post', '/vulneraveis')
      .send({ ...morador, cpf: dela })
      .expect(201);
    await chamar('post', '/vulneraveis')
      .send({ ...morador, cpf: dela })
      .expect(409);
    const { body: ficha } = await chamar(
      'get',
      `/vulneraveis/${olga.id}`,
      admin,
    ).expect(200);
    expect(ficha.cpf).toBe(dela);

    // O voluntário vê nome, idade e condições, nunca o CPF
    await chamar('post', `/vulneraveis/${olga.id}/aprovar`, admin).expect(200);
    const { token } = await novoVoluntario('(53) 90000-0079');
    await chamar('post', '/chamados', admin)
      .send({ titulo: 'Alagamento', categoria: 'alagamento', local: PONTO })
      .expect(201);
    const { body: lista } = await chamar(
      'get',
      '/chamados/voluntario',
      token,
    ).expect(200);
    expect(JSON.stringify(lista)).not.toContain(dela);
  });

  it('cadastro de pessoa entra pendente, fora da busca, até a Defesa Civil aprovar; recusar apaga', async () => {
    const cadastrar = (nome: string) =>
      chamar('post', '/vulneraveis')
        .send({
          nome,
          cpf: cpf(),
          endereco: 'Rua Fictícia, 102',
          lat: PONTO.lat,
          lon: PONTO.lon,
          aceite_termos: true,
        })
        .expect(201);
    const { body: ines } = await cadastrar('Inês');
    const { body: joao } = await cadastrar('João');
    const { body: pessoa } = await chamar(
      'get',
      `/vulneraveis/${ines.id}`,
      admin,
    ).expect(200);
    expect(pessoa).toMatchObject({
      status: 'pendente',
      apoio_nome: null,
      apoio_contato: null,
    });
    expect(pessoa).not.toHaveProperty('cadastrado_por');

    // Pendente não entra na busca ativa
    const fonte = await novaFonte();
    const { body: antes } = await webhook(fonte.token).expect(202);
    expect(antes.busca_ativa_criados).toBe(0);

    // Só a Defesa Civil decide
    await chamar('post', `/vulneraveis/${ines.id}/aprovar`).expect(401);
    await chamar('post', `/vulneraveis/${ines.id}/aprovar`, admin).expect(200);
    await chamar('post', `/vulneraveis/${ines.id}/aprovar`, admin).expect(409);
    await chamar('post', `/vulneraveis/${joao.id}/recusar`, admin).expect(204);
    await chamar('get', `/vulneraveis/${joao.id}`, admin).expect(404);

    const { body: depois } = await webhook(fonte.token, {
      id_externo: 'P-2',
    }).expect(202);
    expect(depois.busca_ativa_criados).toBe(1);
  });

  it('webhook gera uma busca ativa por pessoa dentro do raio', async () => {
    const maria = await novaPessoa('Maria', 100);
    await novaPessoa('Pedro', 290);
    await novaPessoa('Longe', 400);
    const fonte = await novaFonte();

    const { body } = await webhook(fonte.token).expect(202);
    expect(body).toMatchObject({
      busca_ativa_criados: 2,
      busca_ativa_existentes: 0,
      avisos: [],
    });

    // Reenvio do mesmo id_externo não duplica
    const repetido = await webhook(fonte.token).expect(202);
    expect(repetido.body).toMatchObject({
      chamado_id: body.chamado_id,
      busca_ativa_criados: 0,
    });

    // Outro chamado na mesma área aproveita as buscas abertas
    const outro = await webhook(fonte.token, { id_externo: 'A-2' }).expect(202);
    expect(outro.body).toMatchObject({
      busca_ativa_criados: 0,
      busca_ativa_existentes: 2,
    });

    // Raio maior acha quem ficou de fora
    const refeito = await chamar(
      'post',
      `/chamados/${outro.body.chamado_id}/busca-ativa`,
      admin,
    )
      .send({ raio_m: 500 })
      .expect(200);
    expect(refeito.body).toMatchObject({ busca_ativa_total: 3, raio_m: 500 });

    // Raio menor tira quem ninguém atendeu e ficou fora; o número volta a bater
    const raioInicial = (
      await chamar('get', `/chamados/${body.chamado_id}`, admin).expect(200)
    ).body.raio_m;
    const menor = await chamar(
      'post',
      `/chamados/${outro.body.chamado_id}/busca-ativa`,
      admin,
    )
      .send({ raio_m: raioInicial })
      .expect(200);
    expect(menor.body).toMatchObject({ busca_ativa_total: 2 });
    expect(menor.body.vulneraveis).toHaveLength(2);
    // Volta ao raio maior para o resto do teste
    await chamar(
      'post',
      `/chamados/${outro.body.chamado_id}/busca-ativa`,
      admin,
    )
      .send({ raio_m: 500 })
      .expect(200);

    const { body: lista } = await chamar(
      'get',
      '/chamados?origem=busca_ativa',
      admin,
    ).expect(200);
    expect(lista).toHaveLength(3);
    const { body: daMaria } = await chamar(
      'get',
      `/vulneraveis/${maria.id}`,
      admin,
    );
    expect(daMaria.chamados).toHaveLength(1);
    expect(daMaria).toMatchObject({
      nome: 'Maria',
      zona_nome: maria.zona_nome,
      visitado_inativo_por: null,
    });
    expect(daMaria).not.toHaveProperty('aceite_termos');
    const { body: detalhe } = await chamar(
      'get',
      `/chamados/${daMaria.chamados[0].id}`,
      admin,
    );
    expect(detalhe.acao).toBe('retirada_antecipada'); // ação da categoria enchente
    expect(detalhe.chamados_origem).toHaveLength(2);
  });

  it('chamados simultâneos não criam a mesma busca duas vezes', async () => {
    await novaPessoa('Maria');
    const fonte = await novaFonte();
    const respostas = await Promise.all(
      ['1', '2', '3', '3'].map((id_externo) =>
        webhook(fonte.token, { id_externo }),
      ),
    );
    expect(respostas.map((r) => r.status)).toEqual([202, 202, 202, 202]);
    // O painel só lista chamados de pessoas: os 3 de fora geram uma busca só
    const { body } = await chamar('get', '/chamados', admin);
    expect(body.map((c: { origem: string }) => c.origem)).toEqual([
      'busca_ativa',
    ]);
  });

  it('webhook recusa token errado e registra corpo inválido', async () => {
    const fonte = await novaFonte();
    expect(fonte).not.toHaveProperty('token_hash');
    const { body: fontes } = await chamar('get', '/integracoes', admin).expect(
      200,
    );
    expect(fontes[0]).toMatchObject({
      id: fonte.id,
      nome: 'Central 199',
      ativa: true,
    });
    expect(fontes[0]).not.toHaveProperty('token');
    expect(fontes[0]).not.toHaveProperty('token_hash');
    await webhook('errado').expect(401);
    await webhook(fonte.token, { titulo: '' }).expect(422);
    const { body: log } = await chamar(
      'get',
      `/integracoes/${fonte.id}/recebimentos`,
      admin,
    );
    expect(log).toHaveLength(1);
    expect(log[0]).toMatchObject({
      status_processamento: 'erro',
      id_externo: 'A-1',
    });
    const novo = await chamar('post', `/integracoes/${fonte.id}/token`, admin);
    await webhook(fonte.token).expect(401);
    await webhook(novo.body.token).expect(202);
    await chamar('patch', `/integracoes/${fonte.id}`, admin)
      .send({ ativa: false })
      .expect(200);
    await webhook(novo.body.token).expect(401);
  });

  it('com aprovação ligada, o app só vê a busca depois de aprovada', async () => {
    const { body: config } = await chamar('get', '/configuracoes', admin);
    expect(config.busca_ativa_raio_m).toBe(300);
    await chamar('put', '/configuracoes', admin)
      .send({ ...config, busca_ativa_automatica: false })
      .expect(200);
    await novaPessoa('Maria');
    const { token } = await novoVoluntario('(53) 90000-0001');
    const { body: chamado } = await chamar('post', '/chamados', admin)
      .send({ categoria: 'vendaval', titulo: 'Vendaval', local: PONTO })
      .expect(201);
    expect(chamado.busca_ativa_aguardando_aprovacao).toBe(1);
    // O chamado de fora nunca chega ao app; a busca presa também não
    expect(await doVoluntario(token)).toEqual([]);
    const presa = chamado.vulneraveis[0].chamado_id;
    await chamar('put', `/chamados/${presa}/interesse`, token)
      .send({ interesse: true })
      .expect(404);

    const aprovado = await chamar(
      'post',
      `/chamados/${chamado.id}/aprovar`,
      admin,
    );
    expect(aprovado.body).toMatchObject({
      aprovado_por: 'Defesa Civil',
      busca_ativa_aguardando_aprovacao: 0,
    });
    const lista = await doVoluntario(token);
    expect(lista[0]).toMatchObject({
      origem: 'busca_ativa',
      chamado_origem_titulo: 'Vendaval',
      vulneravel: { nome: 'Maria' },
    });
  });

  it('chamado de fora não aparece no painel, no mapa, no app nem na página pública', async () => {
    const { body: config } = await chamar('get', '/configuracoes', admin);
    await chamar('put', '/configuracoes', admin)
      .send({ ...config, busca_ativa_automatica: false })
      .expect(200);
    await novaPessoa('Maria');
    const { token } = await novoVoluntario('(53) 90000-0001');
    // Um chamado sem ninguém na área não aparece em lugar nenhum
    await chamar('post', '/chamados', admin)
      .send({
        categoria: 'vendaval',
        titulo: 'Longe',
        local: { lat: -31.6, lon: -52.1 },
      })
      .expect(201);
    const { body: chamado } = await chamar('post', '/chamados', admin)
      .send({ categoria: 'vendaval', titulo: 'Vendaval', local: PONTO })
      .expect(201);
    const busca = chamado.vulneraveis[0].chamado_id;

    const { body: lista } = await chamar('get', '/chamados', admin);
    expect(lista.map((c: { id: number }) => c.id)).toEqual([busca]);
    const { body: mapa } = await chamar('get', '/chamados/mapa', admin);
    expect(mapa.map((c: { id: number }) => c.id)).toEqual([busca]);
    const { body: publica } = await request(app.getHttpServer()).get(
      '/api/transparencia',
    );
    expect(publica.chamados_total).toBe(1);

    // A busca é aprovada no próprio detalhe, sem abrir o chamado de fora
    await chamar('post', `/chamados/${busca}/aprovar`, admin).expect(200);
    await chamar('post', `/chamados/${busca}/aprovar`, admin).expect(409);
    expect((await doVoluntario(token)).map((c) => c.id)).toEqual([busca]);
  });

  it('fluxo do voluntário: interesse, vídeo, IA, conclusão e saída', async () => {
    await novaPessoa('Maria');
    const { body: geral } = await chamar('post', '/chamados', admin)
      .send({ categoria: 'vendaval', titulo: 'Vendaval', local: PONTO })
      .expect(201);
    const pendente = await novoVoluntario('(53) 90000-0009', false);
    await chamar('get', '/chamados/voluntario', pendente.token).expect(403, {
      detail: 'Cadastro aguardando aprovação da Defesa Civil',
    });

    const { token, id: voluntario_id } =
      await novoVoluntario('(53) 90000-0001');
    const [busca] = await doVoluntario(token);
    for (let i = 0; i < 2; i++)
      await chamar('put', `/chamados/${busca.id}/interesse`, token)
        .send({ interesse: true })
        .expect(200, {
          chamado_id: busca.id,
          interessados: 1,
          eu_tenho_interesse: true,
        });

    const id = randomUUID();
    const video = Buffer.from('video de mentira');
    const pedido = {
      chamado_id: busca.id,
      content_type: 'video/mp4',
      bytes: video.length,
      segundos: 20,
    };
    await chamar('post', `/relatos/${id}/upload`, token)
      .send({ ...pedido, bytes: 11 * 1024 * 1024 })
      .expect(413);
    await chamar('post', `/relatos/${id}/upload`, token)
      .send({ ...pedido, segundos: 61 })
      .expect(422);
    const { body: upload } = await chamar(
      'post',
      `/relatos/${id}/upload`,
      token,
    )
      .send(pedido)
      .expect(200);

    const relato = {
      id,
      chamado_id: busca.id,
      criado_em: quando,
      texto: 'Ela está bem, mas está sem o remédio da pressão',
      video_chave: upload.chave,
      video_segundos: 20,
    };
    // Vídeo ainda não chegou: o app tenta de novo
    await chamar('post', '/relatos', token).send(relato).expect(409);
    const servidor = request(app.getHttpServer());
    await servidor
      .put(upload.url.replace('sig=', 'sig=x'))
      .set('Content-Type', 'video/mp4')
      .send(video)
      .expect(403);
    await servidor
      .put(upload.url)
      .set('Content-Type', 'video/mp4')
      .send(video)
      .expect(200);
    await chamar('post', '/relatos', token).send(relato).expect(202);
    await chamar('post', '/relatos', token).send(relato).expect(202);

    const detalhe = await vi.waitFor(async () => {
      const r = await chamar('get', `/chamados/${busca.id}`, admin);
      expect(r.body.relatos[0].status).toBe('processado');
      return r.body;
    });
    expect(detalhe.status).toBe('em_andamento');
    // O chamado que gerou a busca ativa também sai de "aguardando"
    const { body: pai } = await chamar('get', `/chamados/${geral.id}`, admin);
    expect(pai.status).toBe('em_andamento');
    expect(detalhe.relatos).toHaveLength(1);
    expect(detalhe.relatos[0]).toMatchObject({
      voluntario_nome: 'Carla',
      // Sem IA no relato: só a regra de palavras-chave do texto do voluntário
      origem_resumo: 'fallback',
      resumo: { situacao: 'precisa_ajuda', necessidades: ['remedio'] },
    });
    const assistir = await servidor
      .get(detalhe.relatos[0].video_url)
      .set('Range', 'bytes=0-4')
      .expect(206);
    expect(assistir.headers['content-type']).toContain('video/mp4');

    await chamar('post', `/chamados/${busca.id}/concluir`, admin)
      .send({ status: 'concluido_inconclusivo' })
      .expect(422);
    await chamar('post', `/chamados/${busca.id}/concluir`, admin)
      .send({ status: 'concluido_sucesso', conclusao_observacao: 'UBS levou' })
      .expect(200);
    expect((await doVoluntario(token)).map((c) => c.id)).not.toContain(
      busca.id,
    );

    // Relato atrasado da fila offline entra, sem reabrir o chamado
    await chamar('post', '/relatos', token)
      .send({
        id: randomUUID(),
        chamado_id: busca.id,
        criado_em: quando,
        texto: 'ok',
      })
      .expect(202);
    const depois = await chamar('get', `/chamados/${busca.id}`, admin);
    expect(depois.body.status).toBe('concluido_sucesso');
    expect(depois.body.relatos).toHaveLength(2);

    // Sair da plataforma apaga os dados pessoais e mantém os relatos
    await chamar('delete', '/voluntarios/eu', token).expect(204);
    await chamar('get', '/voluntarios/eu', token).expect(401);
    const { body: saiu } = await chamar(
      'get',
      `/voluntarios/${voluntario_id}`,
      admin,
    );
    expect(saiu).toMatchObject({
      status: 'inativo',
      nome: null,
      contato: null,
      lat: null,
    });
    const final = await chamar('get', `/chamados/${busca.id}`, admin);
    expect(final.body.relatos[0].voluntario_nome).toBe('Voluntário inativo');
    expect(final.body.interessados).toEqual([]);

    const { body: publico } = await chamar('get', '/transparencia').expect(200);
    expect(publico).toMatchObject({
      pessoas_checadas: 1,
      buscas_ativas_total: 1,
    });
    expect(JSON.stringify(publico)).not.toMatch(/Maria|Fictícia|Vendaval/);
  });

  it('"Ninguém atendeu" encerra como inconclusivo, sem encaminhar; a pessoa pode ganhar outra busca', async () => {
    const maria = await novaPessoa('Maria');
    const novoChamado = () =>
      chamar('post', '/chamados', admin)
        .send({ categoria: 'vendaval', titulo: 'Vendaval', local: PONTO })
        .expect(201);
    await novoChamado();
    const { token } = await novoVoluntario('(53) 90000-0001');
    const [busca] = await doVoluntario(token);
    const marca = { id: randomUUID(), criado_em: quando };
    const marcar = () =>
      chamar('post', `/chamados/${busca.id}/ninguem-atendeu`, token)
        .send(marca)
        .expect(200);
    await marcar();
    await marcar(); // reenvio da fila offline não repete o comentário

    const { body: detalhe } = await chamar(
      'get',
      `/chamados/${busca.id}`,
      admin,
    );
    expect(detalhe).toMatchObject({
      status: 'concluido_inconclusivo',
      resultado: 'inconclusivo',
      atendido_em: null,
    });
    expect(detalhe.comentarios).toHaveLength(1);
    expect(detalhe.comentarios[0].texto).toContain('Carla');
    expect(detalhe.comentarios[0].texto).toContain('inconclusiva');
    expect(await doVoluntario(token)).toEqual([]);
    // Inconclusivo não conta como "vista": o próximo chamado gera outra busca
    const { body: pessoa } = await chamar(
      'get',
      `/vulneraveis/${maria.id}`,
      admin,
    );
    expect(pessoa.status).toBe('ativo');
    expect((await novoChamado()).body.busca_ativa_total).toBe(1);
  });

  it('o voluntário decide: resolvido encerra; não resolvido vai para a Defesa Civil e sai do app', async () => {
    await novaPessoa('Maria');
    await novaPessoa('João', 50);
    await chamar('post', '/chamados', admin)
      .send({ categoria: 'vendaval', titulo: 'Vendaval', local: PONTO })
      .expect(201);
    const { token } = await novoVoluntario('(53) 90000-0002');
    const lista = await doVoluntario(token);
    expect(lista).toHaveLength(2);
    const relatar = (chamado_id: number, texto: string, resultado: string) =>
      chamar('post', '/relatos', token)
        .send({
          id: randomUUID(),
          chamado_id,
          criado_em: quando,
          texto,
          resultado,
        })
        .expect(202);
    const [a, b] = lista;
    await relatar(a.id, 'Ela está bem, tudo certo na casa.', 'resolvido');
    await relatar(b.id, 'Falta o remédio da pressão.', 'nao_resolvido');
    await chamar('post', '/relatos', token)
      .send({
        id: randomUUID(),
        chamado_id: a.id,
        criado_em: quando,
        texto: 'x',
        resultado: 'talvez',
      })
      .expect(422);

    expect(await doVoluntario(token)).toEqual([]);
    const { body: ok } = await chamar('get', `/chamados/${a.id}`, admin);
    expect(ok).toMatchObject({
      status: 'concluido_sucesso',
      resultado: 'resolvido',
      atendido_em: new Date(quando).toISOString(),
    });
    // A IA só organiza o relato: resumo sim, decisão não
    await vi.waitFor(async () => {
      const { body } = await chamar('get', `/chamados/${b.id}`, admin);
      expect(body.relatos[0].status).toBe('processado');
      expect(body.relatos[0].resumo.necessidades).toContain('remedio');
      expect(body.relatos[0].resultado).toBe('nao_resolvido');
    });
    const { body: encaminhados } = await chamar(
      'get',
      '/chamados?status=encaminhado',
      admin,
    );
    expect(encaminhados.map((c: { id: number }) => c.id)).toEqual([b.id]);
    await chamar('get', '/ia/concordancia', admin).expect(404);

    // A Defesa Civil devolve aos voluntários com um comentário...
    const { body: devolvido } = await chamar(
      'post',
      `/chamados/${b.id}/manter-ativo`,
      admin,
    )
      .send({ comentario: 'Levar o remédio que a farmácia separou.' })
      .expect(200);
    expect(devolvido.status).toBe('em_andamento');
    expect((await doVoluntario(token)).map((c) => c.id)).toEqual([b.id]);
    // ...o voluntário marca não resolvido de novo e a Defesa Civil conclui
    await relatar(b.id, 'Ainda falta.', 'nao_resolvido');
    await chamar('post', `/chamados/${b.id}/concluir`, admin)
      .send({ status: 'concluido_sucesso', conclusao_observacao: 'Entregue' })
      .expect(200);
    await chamar('post', `/chamados/${b.id}/concluir`, admin)
      .send({ status: 'concluido_sucesso' })
      .expect(409);
  });

  it('quem foi visto há menos de X dias não ganha outra busca; 0 dias desliga a regra', async () => {
    await novaPessoa('Maria');
    const { body: config } = await chamar('get', '/configuracoes', admin);
    expect(config.reatendimento_dias).toBe(7);
    expect(
      config.categorias.find((c: { nome: string }) => c.nome === 'vendaval')
        .raio_m,
    ).toBe(500);
    const novoChamado = (titulo: string) =>
      chamar('post', '/chamados', admin)
        .send({ categoria: 'vendaval', titulo, local: PONTO })
        .expect(201);
    await novoChamado('Vendaval 1');
    const { token } = await novoVoluntario('(53) 90000-0003');
    const [busca] = await doVoluntario(token);
    await chamar('post', '/relatos', token)
      .send({
        id: randomUUID(),
        chamado_id: busca.id,
        criado_em: new Date().toISOString(),
        texto: 'Está bem.',
        resultado: 'resolvido',
      })
      .expect(202);
    expect((await novoChamado('Vendaval 2')).body.busca_ativa_total).toBe(0);

    await chamar('put', '/configuracoes', admin)
      .send({ ...config, reatendimento_dias: 0 })
      .expect(200);
    expect((await novoChamado('Vendaval 3')).body.busca_ativa_total).toBe(1);
  });

  it('insights públicos: o código conta, o boletim só cita números que existem', async () => {
    await novaPessoa('Maria');
    await novaPessoa('João', 50);
    await chamar('post', '/chamados', admin)
      .send({ categoria: 'vendaval', titulo: 'Vendaval', local: PONTO })
      .expect(201);
    const { token } = await novoVoluntario('(53) 90000-0004');
    const [a, b] = await doVoluntario(token);
    await chamar('post', '/relatos', token)
      .send({
        id: randomUUID(),
        chamado_id: a.id,
        criado_em: quando,
        texto: 'Está sem o remédio da pressão.',
        resultado: 'nao_resolvido',
      })
      .expect(202);
    await chamar('post', `/chamados/${b.id}/ninguem-atendeu`, token)
      .send({ id: randomUUID(), criado_em: quando })
      .expect(200);
    await vi.waitFor(async () => {
      const { body } = await request(app.getHttpServer())
        .get('/api/transparencia/insights')
        .expect(200);
      expect(body).toMatchObject({
        visitas: 2,
        encaminhados: 1,
        inconclusivos: 1,
        em_aberto: 0,
        necessidades: [{ necessidade: 'remedio', pessoas: 1 }],
        boletim: { origem: 'regra' },
      });
      expect(body.boletim.texto).toContain('2 moradores fora do digital');
      expect(JSON.stringify(body)).not.toMatch(/Maria|João|Fictícia/);
    });
    // A página pública conta o encaminhado como visita feita (e o total fecha)
    const { body: publica } = await request(app.getHttpServer())
      .get('/api/transparencia')
      .expect(200);
    expect(publica).toMatchObject({
      chamados_encaminhados: 1,
      chamados_concluidos_inconclusivo: 1,
      chamados_total: 2,
      vulneraveis_cadastrados: 2,
    });
  });

  it('raio por categoria vem das Configurações', async () => {
    await novaPessoa('Longe', 400);
    const { body: config } = await chamar('get', '/configuracoes', admin);
    const categorias = config.categorias.map(
      (c: { nome: string; raio_m: number | null }) =>
        c.nome === 'vendaval' ? { ...c, raio_m: 200 } : c,
    );
    const criar = () =>
      chamar('post', '/chamados', admin)
        .send({ categoria: 'vendaval', titulo: 'Vendaval', local: PONTO })
        .expect(201);
    expect((await criar()).body.raio_m).toBe(500);
    await chamar('put', '/configuracoes', admin)
      .send({ ...config, categorias })
      .expect(200);
    const { body } = await criar();
    expect(body.raio_m).toBe(200);
    expect(body.busca_ativa_total).toBe(0);
  });

  it('todo chamado ligado à mesma busca entra em andamento na primeira visita', async () => {
    await novaPessoa('Maria');
    const criar = (titulo: string) =>
      chamar('post', '/chamados', admin)
        .send({ categoria: 'vendaval', titulo, local: PONTO })
        .expect(201);
    const { body: a } = await criar('Vendaval');
    const { body: b } = await criar('Queda de árvore');
    const { token } = await novoVoluntario('(53) 90000-0004');
    const [busca] = await doVoluntario(token);
    await chamar('post', '/relatos', token)
      .send({
        id: randomUUID(),
        chamado_id: busca.id,
        criado_em: quando,
        texto: 'Ela está bem',
      })
      .expect(202);
    for (const { id } of [a, b])
      expect((await chamar('get', `/chamados/${id}`, admin)).body.status).toBe(
        'em_andamento',
      );
  });

  it('"Buscar de novo" funciona por zona e não visita de novo quem já foi atendido', async () => {
    const maria = await novaPessoa('Maria');
    const { body: zona } = await chamar(
      'get',
      `/zonas/de?lat=${PONTO.lat}&lon=${PONTO.lon}`,
    ).expect(200);
    const { body: geral } = await chamar('post', '/chamados', admin)
      .send({
        categoria: 'vendaval',
        titulo: 'Aviso do INMET',
        local: { zona_id: zona.zona.id },
      })
      .expect(201);
    const buscaMaria = geral.vulneraveis[0].chamado_id;
    await chamar('post', `/chamados/${buscaMaria}/concluir`, admin)
      .send({ status: 'concluido_sucesso', conclusao_observacao: null })
      .expect(200);

    const joao = await novaPessoa('João', 50);
    const { body: depois } = await chamar(
      'post',
      `/chamados/${geral.id}/busca-ativa`,
      admin,
    )
      .send({})
      .expect(200);
    const ids = depois.vulneraveis.map((v: { id: number }) => v.id);
    expect(ids.filter((id: number) => id === maria.id)).toHaveLength(1);
    expect(ids).toContain(joao.id);
  });

  it('excluir pessoa apaga buscas, relatos e vídeos, e mantém o chamado geral', async () => {
    const maria = await novaPessoa('Maria');
    const { body: geral } = await chamar('post', '/chamados', admin)
      .send({ categoria: 'vendaval', titulo: 'Vendaval', local: PONTO })
      .expect(201);
    const busca = geral.vulneraveis[0].chamado_id;
    const { body: ligado } = await chamar('post', '/chamados', admin)
      .send({ categoria: 'outro', titulo: 'Geral', vulneravel_id: maria.id })
      .expect(201);
    const { token } = await novoVoluntario('(53) 90000-0001');
    const id = randomUUID();
    const { body: upload } = await chamar(
      'post',
      `/relatos/${id}/upload`,
      token,
    )
      .send({
        chamado_id: busca,
        content_type: 'video/mp4',
        bytes: 4,
        segundos: 5,
      })
      .expect(200);
    await request(app.getHttpServer())
      .put(upload.url)
      .set('Content-Type', 'video/mp4')
      .send(Buffer.from('1234'))
      .expect(200);
    await chamar('post', '/relatos', token)
      .send({
        id,
        chamado_id: busca,
        criado_em: quando,
        video_chave: upload.chave,
        video_segundos: 5,
      })
      .expect(202);
    await vi.waitFor(async () => {
      const { body } = await chamar('get', `/chamados/${busca}`, admin);
      expect(body.relatos[0].status).toBe('processado');
    });
    const { body: antes } = await chamar('get', `/chamados/${busca}`, admin);

    await chamar('delete', `/vulneraveis/${maria.id}`, admin).expect(204);
    await chamar('get', `/vulneraveis/${maria.id}`, admin).expect(404);
    await chamar('get', `/chamados/${busca}`, admin).expect(404);
    await request(app.getHttpServer())
      .get(antes.relatos[0].video_url)
      .expect(404);
    const { body: depois } = await chamar(
      'get',
      `/chamados/${ligado.id}`,
      admin,
    );
    expect(depois.vulneravel).toBeNull();
    // O app recebe 404 e tira o item da fila
    await chamar('post', '/relatos', token)
      .send({
        id: randomUUID(),
        chamado_id: busca,
        criado_em: quando,
        texto: 'ok',
      })
      .expect(404);
  });

  it('prioridade: acamada em falta de luz na frente, igual no app e no painel', async () => {
    await novaPessoa('Ana');
    const { body: novaBea } = await chamar('post', '/vulneraveis')
      .send({
        nome: 'Bea',
        idade: 75,
        cpf: cpf(),
        endereco: 'Rua Fictícia, 103',
        lat: PONTO.lat + 50 / 111_320,
        lon: PONTO.lon,
        acamado: true,
        aceite_termos: true,
      })
      .expect(201);
    await chamar('post', `/vulneraveis/${novaBea.id}/aprovar`, admin).expect(
      200,
    );
    await chamar('post', '/chamados', admin)
      .send({
        categoria: 'falta de luz',
        titulo: 'Sem luz',
        local: PONTO,
        raio_m: 300,
      })
      .expect(201);
    const { token } = await novoVoluntario('(53) 90000-0009');
    const nomes = async () =>
      (await doVoluntario(token)).map(
        (c) => (c.vulneravel as { nome: string } | null)?.nome,
      );
    expect((await nomes()).slice(0, 2)).toEqual(['Bea', 'Ana']);
    const [bea] = await doVoluntario(token);
    expect(bea.prioridade.motivos).toContain('Acamada em falta de luz');

    // O painel usa a mesma ordem
    const { body: lista } = await chamar(
      'get',
      '/chamados?origem=busca_ativa',
      admin,
    ).expect(200);
    expect(lista[0].id).toBe(bea.id);
  });
});
