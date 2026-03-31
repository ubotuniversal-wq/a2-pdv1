/**
 * Script: importar_termos.mjs
 * Função: Importa os templates de termos de garantia do JSON standby para o A2-PDV
 * Uso:    node dados/importar_termos.mjs
 *
 * ⚠️  Apenas ADICIONA dados — nunca apaga ou altera dados existentes
 */

import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ── Configurações ─────────────────────────────────────────────────────
const API_URL  = 'https://a2-pdv-production-dbc6.up.railway.app';
const EMAIL    = 'admin@a2pdv.com';
const SENHA    = 'SuaSenhaForte@2024';
// ─────────────────────────────────────────────────────────────────────

if (!SENHA) {
  console.error('\n❌ Preencha sua SENHA do A2-PDV no script antes de rodar!\n');
  process.exit(1);
}

// 1. Ler JSON standby
const jsonPath = path.join(__dirname, 'termos_garantia_standby.json');
const dados    = JSON.parse(readFileSync(jsonPath, 'utf-8'));
console.log(`\n📋 ${dados.total_termos} termos encontrados no arquivo standby`);
console.log(`📦 Fonte original: ${dados.fonte}\n`);

// 2. Autenticar na API do A2-PDV
console.log('🔐 Autenticando na API do A2-PDV...');
const loginRes = await fetch(`${API_URL}/api/auth/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email: EMAIL, senha: SENHA })
});

if (!loginRes.ok) {
  const err = await loginRes.json().catch(() => ({}));
  console.error('❌ Falha no login:', err.error || loginRes.status);
  process.exit(1);
}

const { token } = await loginRes.json();
console.log('✅ Login realizado com sucesso!\n');

// 3. Enviar termos para importação
console.log('📤 Enviando termos para a API...');
const importRes = await fetch(`${API_URL}/api/warranties/templates/importar`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({ termos: dados.termos })
});

const resultado = await importRes.json();

if (!importRes.ok) {
  console.error('❌ Erro na importação:', resultado.error);
  process.exit(1);
}

// 4. Resultado
console.log(`\n✅ ${resultado.message}`);
console.log('\n📋 Termos importados:');
resultado.importados.forEach(t => {
  console.log(`   ✔ [ID ${t.id}] ${t.ref_termo}`);
});
console.log('\n🎉 Importação concluída! Os templates estão disponíveis no A2-PDV.\n');
