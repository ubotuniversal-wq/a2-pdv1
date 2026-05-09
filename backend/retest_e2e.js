// A2 AGENT — Reteste E2E completo pós-correções
// Squad: Orchestrator → Debugger → Developer → Tester (QA)
import http from 'http';

const BASE = 'http://localhost:3001/api';
let passCount = 0;
let failCount = 0;

async function req(method, path, body, token) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : undefined;
    const url = new URL(BASE + path);
    const options = {
      hostname: url.hostname,
      port: url.port || 80,
      path: url.pathname + url.search,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {})
      }
    };
    const r = http.request(options, (res) => {
      let d = '';
      res.on('data', c => d += c);
      res.on('end', () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(d) }); }
        catch { resolve({ status: res.statusCode, body: d }); }
      });
    });
    r.on('error', reject);
    if (data) r.write(data);
    r.end();
  });
}

function pass(label, detail = '') {
  passCount++;
  console.log(`  ✅ PASSOU — ${label}${detail ? ` | ${detail}` : ''}`);
}
function fail(label, detail = '') {
  failCount++;
  console.log(`  ❌ FALHOU — ${label}${detail ? ` | ${detail}` : ''}`);
}

console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('🤖 A2 AGENT — Suite de Reteste E2E Completo');
console.log('   Squad: QA Tester | Env: localhost:3001');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

// ── MÓDULO 1: AUTENTICAÇÃO ──────────────────────────────────────
console.log('📋 MÓDULO 1 — AUTENTICAÇÃO');

// Teste negativo: senha errada
const loginFail = await req('POST', '/auth/login', { email: 'dev@a2pdv.com', senha: 'senhaerrada' });
if (loginFail.status === 401) pass('Login bloqueado com senha incorreta');
else fail('Login deveria bloquear senha incorreta', `status=${loginFail.status}`);

// Teste positivo: login correto
const loginOk = await req('POST', '/auth/login', { email: 'dev@a2pdv.com', senha: 'Dev@12345' });
if (loginOk.status === 200 && loginOk.body.token) pass('Login com credenciais corretas');
else { fail('Login com credenciais corretas', JSON.stringify(loginOk.body)); process.exit(1); }
const TOKEN = loginOk.body.token;
console.log(`   → tenantId: ${loginOk.body.user?.id}\n`);

// ── MÓDULO 2: VENDAS ────────────────────────────────────────────
console.log('📋 MÓDULO 2 — VENDAS (CRIAÇÃO E SEGURANÇA DE EXCLUSÃO)');

// Criar venda
const vendaRes = await req('POST', '/sales', {
  produtos: JSON.stringify([{ produto_id: null, nome: 'Produto Teste QA', quantidade: 1, preco_unitario: 50 }]),
  valor_total: 50,
  forma_pagamento: 'Dinheiro'
}, TOKEN);
if (vendaRes.status === 201) pass('Criação de venda', `id=${vendaRes.body.vendaId}`);
else fail('Criação de venda', JSON.stringify(vendaRes.body));
const VENDA_ID = vendaRes.body.vendaId;

// Teste negativo: excluir sem senha
const delVendaSemSenha = await req('DELETE', `/sales/${VENDA_ID}`, {}, TOKEN);
if (delVendaSemSenha.status === 403) pass('Exclusão de venda bloqueada sem senha');
else fail('Deveria bloquear exclusão sem senha', `status=${delVendaSemSenha.status}`);

// Teste negativo: excluir com senha errada
const delVendaSenhaErrada = await req('DELETE', `/sales/${VENDA_ID}`, { manager_password: 'senhaerrada' }, TOKEN);
if (delVendaSenhaErrada.status === 403) pass('Exclusão de venda bloqueada com senha errada');
else fail('Deveria bloquear exclusão com senha errada', `status=${delVendaSenhaErrada.status}`);

// Teste positivo: excluir com senha correta
const delVendaOk = await req('DELETE', `/sales/${VENDA_ID}`, { manager_password: 'Dev@12345' }, TOKEN);
if (delVendaOk.status === 200) pass('Exclusão de venda com senha correta');
else fail('Exclusão de venda com senha correta FALHOU', JSON.stringify(delVendaOk.body));
console.log('');

// ── MÓDULO 3: ORDENS DE SERVIÇO ────────────────────────────────
console.log('📋 MÓDULO 3 — ORDENS DE SERVIÇO (CRIAÇÃO, CANCELAMENTO E EXCLUSÃO)');

// Criar OS
const osRes = await req('POST', '/service-orders', {
  equipamento: 'iPhone 12 TESTE-A2AGENT',
  defeito_relatado: 'Defeito simulado - Reteste QA',
  status: 'aguardando'
}, TOKEN);
if (osRes.status === 201) pass('Criação de OS', `id=${osRes.body.osId}, num=${osRes.body.numero_os}`);
else fail('Criação de OS', JSON.stringify(osRes.body));
const OS_ID = osRes.body.osId;

// Teste negativo: cancelar sem senha
const cancelSemSenha = await req('PUT', `/service-orders/${OS_ID}/status`, { status: 'cancelado' }, TOKEN);
if (cancelSemSenha.status === 403) pass('Cancelamento de OS bloqueado sem senha (NOVA REGRA — owner incluído)');
else fail('Deveria bloquear cancelamento sem senha para qualquer usuário', `status=${cancelSemSenha.status} | body=${JSON.stringify(cancelSemSenha.body)}`);

// Teste negativo: cancelar com senha errada
const cancelSenhaErrada = await req('PUT', `/service-orders/${OS_ID}/status`, { status: 'cancelado', manager_password: 'senhaerrada' }, TOKEN);
if (cancelSenhaErrada.status === 403) pass('Cancelamento de OS bloqueado com senha errada');
else fail('Deveria bloquear cancelamento com senha errada', `status=${cancelSenhaErrada.status}`);

// Teste positivo: cancelar com senha correta
const cancelOk = await req('PUT', `/service-orders/${OS_ID}/status`, { status: 'cancelado', manager_password: 'Dev@12345' }, TOKEN);
if (cancelOk.status === 200) pass('Cancelamento de OS com senha correta');
else fail('Cancelamento de OS com senha correta FALHOU', JSON.stringify(cancelOk.body));

// Teste negativo: excluir OS sem senha
const delOSSemSenha = await req('DELETE', `/service-orders/${OS_ID}`, {}, TOKEN);
if (delOSSemSenha.status === 403) pass('Exclusão de OS bloqueada sem senha');
else fail('Deveria bloquear exclusão de OS sem senha', `status=${delOSSemSenha.status}`);

// Teste negativo: excluir OS com senha errada
const delOSSenhaErrada = await req('DELETE', `/service-orders/${OS_ID}`, { manager_password: 'senhaerrada' }, TOKEN);
if (delOSSenhaErrada.status === 403) pass('Exclusão de OS bloqueada com senha errada');
else fail('Deveria bloquear exclusão de OS com senha errada', `status=${delOSSenhaErrada.status}`);

// Teste positivo: excluir OS com senha correta
const delOSOk = await req('DELETE', `/service-orders/${OS_ID}`, { manager_password: 'Dev@12345' }, TOKEN);
if (delOSOk.status === 200) pass('Exclusão de OS com senha correta');
else fail('Exclusão de OS com senha correta FALHOU', JSON.stringify(delOSOk.body));

console.log('');

// ── MÓDULO 4: SAÚDE GERAL DO SISTEMA ─────────────────────────
console.log('📋 MÓDULO 4 — VERIFICAÇÃO DE SAÚDE DO SISTEMA');
const health = await req('GET', '/health', null, null);
if (health.status === 200) pass('Health check do servidor');
else fail('Health check falhou', `status=${health.status}`);

const osListRes = await req('GET', '/service-orders?limit=5', null, TOKEN);
if (osListRes.status === 200 && Array.isArray(osListRes.body)) pass('Listagem de OS retorna array válido');
else fail('Listagem de OS com problema', `status=${osListRes.status}`);

const salesListRes = await req('GET', '/sales?limit=5', null, TOKEN);
if (salesListRes.status === 200 && Array.isArray(salesListRes.body)) pass('Listagem de vendas retorna array válido');
else fail('Listagem de vendas com problema', `status=${salesListRes.status}`);

// ── RESULTADO FINAL ────────────────────────────────────────────
console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('📊 RESULTADO FINAL DO RETESTE');
console.log(`   Total: ${passCount + failCount} | ✅ Passaram: ${passCount} | ❌ Falharam: ${failCount}`);
const taxa = ((passCount / (passCount + failCount)) * 100).toFixed(0);
console.log(`   Taxa de sucesso: ${taxa}%`);
if (failCount === 0) console.log('   🎉 SUITE COMPLETA — TODOS OS TESTES PASSARAM!');
else console.log('   ⚠️  AÇÃO NECESSÁRIA — Revisar falhas acima');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
