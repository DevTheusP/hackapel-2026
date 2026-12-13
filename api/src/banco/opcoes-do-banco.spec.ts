import { opcoesDoBanco, tipoDeBanco } from './opcoes-do-banco.js';

describe('opcoesDoBanco', () => {
  it('usa Postgres com DB_TYPE=postgres', () => {
    const env = {
      DB_TYPE: 'postgres',
      DATABASE_URL: 'postgres://u:p@localhost:5432/db',
    };
    expect(tipoDeBanco(env)).toBe('postgres');
    expect(opcoesDoBanco(env)).toMatchObject({
      type: 'postgres',
      url: 'postgres://u:p@localhost:5432/db',
    });
  });

  it('cai no SQLite offline sem DB_TYPE', () => {
    expect(tipoDeBanco({})).toBe('sqlite');
    expect(opcoesDoBanco({ DB_FILE: ':memory:' })).toMatchObject({
      type: 'better-sqlite3',
      database: ':memory:',
    });
  });

  it('desliga o synchronize com DB_SYNC=false', () => {
    expect(
      opcoesDoBanco({ DB_FILE: ':memory:', DB_SYNC: 'false' }),
    ).toMatchObject({
      synchronize: false,
    });
  });
});
