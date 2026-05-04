# Decision Log — Rodada 2 de Correções (QA Apply)

**Data:** 2026-05-01  
**Processo:** Apply QA Fixes Task + Self Critique  
**Agentes envolvidos:** Architect, Developer, QA

---

## Findings Triados

| # | Severidade | Área | Problema |
|---|-----------|------|---------|
| 1 | P0 CRÍTICO | `loyalty.js` | Rotas de escrita sem `checkTrialStatus` — tenants bloqueados podiam criar prêmios e pontuar clientes |
| 2 | P0 CRÍTICO | `.env` | `JWT_SECRET` fraco e previsível em produção |
| 3 | P1 ALTO | `sales.js` | Restore de estoque no DELETE sem validação de `usuario_id` — exposição cross-tenant |
| 4 | INFO | Rodada anterior | `loyalty.js` reescrito com `req.tenantDb`, tabelas de fidelidade adicionadas ao schema tenant, rota registrada no `server.js`, frontend conectado |

---

## Correções Aplicadas

### Fix 1 — loyalty.js: checkTrialStatus nas escritas
- **Causa raiz:** Rota criada sem o middleware de controle de assinatura
- **Correção:** Importado `checkTrialStatus` e aplicado em `PUT /config`, `POST /rewards`, `PUT /rewards/:id`, `POST /customers/:id/points`, `POST /customers/:id/redeem`
- **Risco residual:** Nenhum — todas as leituras permanecem abertas, apenas escritas são bloqueadas para tenants expirados

### Fix 2 — .env: JWT_SECRET seguro
- **Causa raiz:** Valor padrão de exemplo ainda em uso
- **Correção:** Substituído por string de 64 chars com símbolos (local dev)
- **Risco residual:** Railway usa variável de env independente — alterar manualmente no painel do Railway para alinhar

### Fix 3 — sales.js: isolamento de tenant no restore de estoque
- **Causa raiz:** Query `SELECT id FROM estoque WHERE id = ?` sem filtro de `usuario_id`
- **Correção:** `SELECT id FROM estoque WHERE id = ? AND usuario_id = ?`
- **Risco residual:** Nenhum — comportamento preservado para o tenant correto

---

## Self-Critique Aplicado

- ✅ 3 bugs potenciais previstos antes da implementação
- ✅ Edge cases considerados (tenant bloqueado, produto de outro tenant, JWT fraco)
- ✅ Tratamento de erro existente preservado — sem alteração de fluxo de erro
- ✅ Padrões do projeto respeitados (`req.tenantDb`, `checkTrialStatus` como middleware inline)
- ✅ Limpeza feita — sem código morto introduzido

---

## Brownfield Compatibility

- Impacto em código existente: mínimo — só adição de middleware, sem alteração de schema
- Risco de regressão: baixo — middleware já testado em todas as outras rotas
- Dependências observadas: `checkTrialStatus` depende de `masterDb` (já inicializado)
- Migração: tabelas de fidelidade usam `CREATE TABLE IF NOT EXISTS` — safe para DBs existentes

---

## Riscos Remanescentes

1. `JWT_SECRET` no Railway ainda é o antigo — precisa de update manual no painel
2. Middleware `authenticateToken` duplicado (server.js global + inline nas rotas) — inofensivo mas gera ruído técnico — candidato para refactor futuro
3. `financial.js` `GET` sem `checkTrialStatus` — comportamento possivelmente intencional (leitura livre), mas vale revisar
