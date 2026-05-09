// Script de teste E2E via API (Node.js puro) — sem browser
// Testa: Login → Criação de OS → Exclusão com senha
import https from 'https';
import http from 'http';

const BASE = 'http://localhost:3001/api';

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

console.log('🤖 A2 AGENT — API Diagnostic Test\n');

// 1. Login
console.log('1️⃣  Testando login...');
const loginRes = await req('POST', '/auth/login', { email: 'dev@a2pdv.com', senha: 'Dev@12345' });
if (loginRes.status !== 200) { console.error('❌ Login FALHOU:', loginRes); process.exit(1); }
const token = loginRes.body.token;
const tenantId = loginRes.body.user?.id;
console.log(`✅ Login OK — tenantId=${tenantId}`);

// 2. Criar OS de teste
console.log('\n2️⃣  Criando OS de teste...');
const osRes = await req('POST', '/service-orders', {
  equipamento: 'iPhone 12 TESTE-AGENT',
  defeito_relatado: 'Teste automatizado A2 AGENT',
  status: 'aguardando'
}, token);
if (osRes.status !== 201) { console.error('❌ Criação OS FALHOU:', osRes); process.exit(1); }
const osId = osRes.body.osId;
console.log(`✅ OS criada — id=${osId}, numero=${osRes.body.numero_os}`);

// 3. Testar DELETE com senha errada (deve retornar 403)
console.log('\n3️⃣  Testando DELETE com senha ERRADA (espera 403)...');
const delWrong = await req('DELETE', `/service-orders/${osId}`, { manager_password: 'senhaerrada123' }, token);
console.log(`   → Status: ${delWrong.status} | Body:`, delWrong.body);
if (delWrong.status === 403) console.log('✅ Senha errada bloqueada corretamente!');
else console.log('⚠️  Comportamento inesperado com senha errada');

// 4. Testar DELETE com senha correta (deve deletar)
console.log('\n4️⃣  Testando DELETE com senha CORRETA (espera 200)...');
const delOk = await req('DELETE', `/service-orders/${osId}`, { manager_password: 'Dev@12345' }, token);
console.log(`   → Status: ${delOk.status} | Body:`, delOk.body);
if (delOk.status === 200) console.log('✅ OS excluída com sucesso!');
else console.log('❌ Exclusão FALHOU com senha correta!', delOk.body);

// 5. Testar Cancelar venda também
console.log('\n5️⃣  Criando Venda de teste...');
const vendaRes = await req('POST', '/sales', {
  produtos: JSON.stringify([{ produto_id: null, nome: 'Item Teste', quantidade: 1, preco_unitario: 10 }]),
  valor_total: 10,
  forma_pagamento: 'Dinheiro'
}, token);
console.log(`   → Status: ${vendaRes.status} | Body:`, vendaRes.body);

if (vendaRes.status === 201) {
  const vendaId = vendaRes.body.vendaId;
  console.log(`✅ Venda criada — id=${vendaId}`);
  
  console.log('\n6️⃣  Testando DELETE de venda com senha correta...');
  const delVenda = await req('DELETE', `/sales/${vendaId}`, { manager_password: 'Dev@12345' }, token);
  console.log(`   → Status: ${delVenda.status} | Body:`, delVenda.body);
  if (delVenda.status === 200) console.log('✅ Venda excluída com sucesso!');
  else console.log('❌ Exclusão de venda FALHOU!');
}

console.log('\n🏁 Diagnóstico completo!');
