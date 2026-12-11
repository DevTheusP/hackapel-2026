# Contrato entre as partes (combinar antes de codar)

## Fluxo da demo (passo a passo que o pitch vai mostrar)
1.
2.
3.

## API (P3 mantém, P2 e P4 consomem)
| Método | Rota | Entrada | Saída |
|---|---|---|---|

## Modelo de dados
-

## Recurso de IA (P4 mantém)
- Entrada:
- Saída:
- Modelo e fallback:

## Integração da IA (P4 → P3)
P4 expõe `ai/<modulo>.py:prever(entrada) -> saida`; P3 importa e serve em `POST /ia/...`. Se o modelo falhar, cai no fallback sem lançar exceção.

## Portas e variáveis (P3 preenche, todos seguem)
| Serviço | Porta/URL |
|---|---|
| web | :5173 |
| api | :8000 (CORS liberado para o web) |
| ollama | :11434 |
Variáveis em `.env.example` (P3 edita). O web (Vite) só enxerga `VITE_*` e usa `envDir: '../../'` no `vite.config`.

## Exemplo de JSON real por rota (o mock do P2 usa exatamente este formato)
```json
```

## Como subir tudo localmente
```
# comandos únicos que qualquer um roda (P5 mantém)
```
