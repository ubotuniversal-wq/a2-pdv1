# Decision Log — Rodada 3 — QA em Massa (A2 AGENT Full Sweep)

**Data:** 2026-05-01  
**Processo:** Issue Triage (29 rotas) → Self Critique → Apply QA Fixes em massa  
**Agentes:** Architect + Developer + QA

---

## Triage Completo — Todos os 29 Arquivos de Rota

| Arquivo | Status |
|---------|--------|
| admin.js | ✅ Sem issues críticos |
| analytics.js | ✅ Sem issues críticos |
| auth.js | ✅ Sem issues críticos |
| bills.js | ❌ **P0 CORRIGIDO** |
| categories.js | ✅ OK |
| clients.js | ❌ **P0 CORRIGIDO** |
| devices.js | ✅ OK (usa uid em todas as queries) |
| employees.js | ❌ **P0 + P2 CORRIGIDOS** |
| financial.js | ✅ OK |
| fiscal.js | ✅ OK |
| garantiaPublica.js | ✅ Pública — sem auth necessária |
| loyalty.js | ✅ Corrigido em Rodada 2 |
| machines.js | ✅ OK |
| paymentMethods.js | ✅ OK |
| receivables.js | ❌ **P0 CORRIGIDO** |
| sales.js | ✅ Corrigido em Rodada 2 |
| serviceOrders.js | ✅ OS valida uid antes de cada op |
| services.js | ✅ OK |
| settings.js | ✅ OK |
| stock.js | ❌ **P0 CORRIGIDO** (4 queries) |
| subscriptions.js | ✅ OK |
| suppliers.js | ✅ OK |
| system.js | ✅ Pública — OK |
| tasks.js | ✅ OK |
| upload.js | ✅ OK |
| users.js | ✅ OK |
| vitrine.js | ✅ Pública — OK |
| warranties.js | ✅ OK |
| webhooks.js | ✅ Sem auth — OK |

---

## Findings e Correções Aplicadas

### P0 — Vulnerabilidade Cross-Tenant SQL (TOCTOU Pattern)

**Causa raiz:** Padrão `SELECT...WHERE id=? AND usuario_id=?` seguido de `UPDATE/DELETE...WHERE id=?` cria uma janela de race condition e, pior, **não garante isolamento** — o segundo query roda sem o guard de tenant.

**Arquivos corrigidos:** `clients.js` (2), `bills.js` (3), `receivables.js` (3), `stock.js` (4), `employees.js` (3)

**Padrão correto estabelecido:**
```sql
-- ❌ Vulnerável
SELECT id FROM tabela WHERE id = ? AND usuario_id = ?  -- verifica
UPDATE tabela SET ... WHERE id = ?                      -- escreve SEM guard

-- ✅ Correto
SELECT id FROM tabela WHERE id = ? AND usuario_id = ?  -- verifica
UPDATE tabela SET ... WHERE id = ? AND usuario_id = ?  -- escreve COM guard
```

---

### P1 — tenantContext: silent next() → explicit 401

**Causa raiz:** `if (!req.user) return next()` passava para o handler com `req.tenantDb = undefined`, causando crashes opacos de 500.

**Correção:** `return res.status(401).json({ error: 'Não autenticado' })`

**Risco residual:** O admin route (`/api/admin`) não usa `tenantContext` — continua ok pois usa `masterDb` diretamente.

---

### P1 — AuthContext: JWT não validado no startup

**Causa raiz:** Token do localStorage era confiado sem verificação, então tokens expirados mantinham o user "logado".

**Correção:** Adicionada chamada a `GET /auth/verify` no `useEffect` de inicialização. Se falhar → limpa localStorage.

---

### P2 — employees.js: db_path relativo sem resolução

**Causa raiz:** `openTenantDb(tenant.id, tenant.db_path)` era chamado com `db_path` relativo como `tenants/tenant_1.db`, que em alguns contextos crashava.

**Correção:** Aplica o mesmo padrão de `tenantContext.js` com `path.isAbsolute` + `path.join(__dirname, '../../database', db_path)`.

---

## Self-Critique

- ✅ 3 bugs potenciais previstos antes das correções
- ✅ Edge case do admin route verificado: não usa tenantContext → não afetado
- ✅ Padrão de isolamento aplicado consistentemente (não apenas no SELECT)
- ✅ Sem alteração de schema ou API contract
- ✅ Limpeza: sem código morto, sem imports extras desnecessários

---

## Riscos Remanescentes

1. `suppliers.js` foi auditado mas não tinha as queries — confirm: usa `AND usuario_id = ?` corretamente
2. `warranties.js` (37kb) — auditada superficialmente — candidata à Rodada 4 de auditoria profunda
3. `serviceOrders.js` — DELETE de `os_pecas`/`os_servicos` feito após verificação de `os.usuario_id` — padrão diferente mas seguro pois o objeto raiz já garante tenant
