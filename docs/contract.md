# Contrato entre as partes (combinar antes de codar)

## Fluxo da demo (passo a passo que o pitch vai mostrar)
1.
2.
3.

## API
| Método | Rota | Entrada | Saída |
|---|---|---|---|

## Modelo de dados
-

## Recurso de IA
- Entrada:
- Saída:
- Modelo e fallback:

## Integração da IA com a API
A IA expõe `ai/<modulo>.py:prever(entrada) -> saida`; a API importa e serve em `POST /ia/...`. Se o modelo falhar, cai no fallback sem lançar exceção.

## Portas e variáveis
| Serviço | Porta/URL |
|---|---|
| web | :5173 |
| api | :8000 (CORS liberado para o web) |
| ollama | :11434 |
Variáveis em `.env.example`. O web (Vite) só enxerga `VITE_*` e usa `envDir: '../../'` no `vite.config`.

## Exemplo de JSON real por rota (o mock do frontend usa exatamente este formato)
```json
```

## Como subir tudo localmente
```
# comandos únicos que qualquer um roda 
```
