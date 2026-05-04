# Decision Log — Rodada 3+4 — Full Sweep Completo (A2 AGENT Massa)

**Data:** 2026-05-01  
**Processo:** Triage completo de 29 arquivos → Apply QA Fixes em massa  
**Agentes:** Architect + Developer + QA  
**Arquivos auditados:** 29 rotas + 8 middlewares + 3 pages frontend

---

## Resumo de Tudo Corrigido nesta Sessão (Rodadas 2, 3 e 4)

### Vulnerabilidades P0 Cross-Tenant SQL — Padrão TOCTOU

**Causa raiz sistêmica:** Padrão `SELECT WHERE id=? AND uid=?` (verificação) + `UPDATE/DELETE WHERE id=?` (mutação sem guard) presente em **praticamente todas as rotas** do projeto.

| Arquivo | Queries corrigidas | Status |
|---------|-------------------|--------|
| `clients.js` | UPDATE, DELETE | ✅ |
| `bills.js` | UPDATE (2x), DELETE | ✅ |
| `receivables.js` | UPDATE (2x), DELETE | ✅ |
| `stock.js` | UPDATE, PATCH quantidade, DELETE, PATCH vitrine | ✅ |
| `employees.js` | UPDATE senha, UPDATE funcionario, DELETE | ✅ |
| `warranties.js` | UPDATE, DELETE, POST acionar, POST cancelar | ✅ |
| `suppliers.js` | UPDATE, DELETE | ✅ |
| `devices.js` | UPDATE, DELETE, PATCH vitrine | ✅ |
| `machines.js` | UPDATE, DELETE | ✅ |
| `paymentMethods.js` | UPDATE, DELETE | ✅ |
| `services.js` | UPDATE, soft-delete | ✅ |
| `categories.js` | **TOTAL REWRITE** — zero isolamento antes | ✅ |
| `sales.js` | DELETE restore de estoque | ✅ (Rodada 2) |
| `loyalty.js` | checkTrialStatus em 5 rotas de escrita | ✅ (Rodada 2) |

**Total de queries corrigidas: 32+**

---

### Outros Fixes Críticos

| Arquivo | Fix | Rodada |
|---------|-----|--------|
| `.env` | JWT_SECRET forte (64 chars) | R2 |
| `tenantContext.js` | Silent `next()` → `401` quando sem `req.user` | R3 |
| `AuthContext.jsx` | JWT validado via `/auth/verify` no startup | R3 |
| `employees.js` | db_path relativo resolvido com `path.isAbsolute` | R3 |

---

## Arquivos LIMPOS (sem issues P0)

- `admin.js` — usa `isAdmin` + `masterDb`, padrão diferente e seguro
- `analytics.js` — apenas leituras, todas com `uid` correto
- `financial.js` — todas as queries com `uid` correto
- `serviceOrders.js` — valida uid na OS antes de cada sub-operação
- `tasks.js` — UPDATE e DELETE já tinham `AND usuario_id = ?` correto
- `auth.js`, `webhooks.js`, `vitrine.js`, `garantiaPublica.js`, `system.js` — públicas/sem tenant

---

## Padrão Estabelecido (A2 AGENT Canon)

```sql
-- ❌ PROIBIDO — TOCTOU
SELECT id FROM tabela WHERE id = ? AND usuario_id = ?
UPDATE tabela SET campo = ? WHERE id = ?

-- ✅ OBRIGATÓRIO
SELECT id FROM tabela WHERE id = ? AND usuario_id = ?
UPDATE tabela SET campo = ? WHERE id = ? AND usuario_id = ?
```

---

## Risco Residual

1. `categories.js` precisará de migração de schema para adicionar `usuario_id` a categorias já existentes em DBs antigos
   - **Mitigação:** `CREATE TABLE IF NOT EXISTS` já inclui o campo; registros antigos terão `usuario_id = NULL` e retornarão 404 nas operações — comportamento seguro (pior caso: usuário precisará recriar categorias)
2. `JWT_SECRET` do Railway ainda desatualizado — update manual obrigatório antes de deploy

