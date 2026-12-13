import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // Banco SQLite em memória e IA só por regra: o e2e roda sem Docker e sem Ollama
    env: { DB_TYPE: 'sqlite', DB_FILE: ':memory:', DB_SYNC: 'true', AI_MODE: 'fallback' },
  },
});
