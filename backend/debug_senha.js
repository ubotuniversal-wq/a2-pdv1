// Script de diagnóstico — verificar se a senha do tenant bate com bcrypt
import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const masterDbPath = path.join(__dirname, 'database/master.db');
const db = new Database(masterDbPath);

const email = 'dev@a2pdv.com';
const senhaTestada = 'Dev@12345';

const tenant = db.prepare('SELECT id, email, senha, status FROM tenants WHERE email = ?').get(email);
if (!tenant) {
  console.log('❌ Tenant não encontrado:', email);
  process.exit(1);
}

console.log('✅ Tenant encontrado:', { id: tenant.id, email: tenant.email, status: tenant.status });
console.log('🔐 Hash salvo no banco:', tenant.senha);

const match = await bcrypt.compare(senhaTestada, tenant.senha);
console.log(`\n🔍 bcrypt.compare('${senhaTestada}', hash) =`, match);

if (match) {
  console.log('✅ SENHA CORRETA — O requireManagerPassword DEVE funcionar!');
} else {
  console.log('❌ SENHA INCORRETA — O hash no banco não corresponde à senha testada!');
  console.log('💡 Recriando hash correto...');
  const novoHash = bcrypt.hashSync(senhaTestada, 10);
  db.prepare('UPDATE tenants SET senha = ? WHERE id = ?').run(novoHash, tenant.id);
  console.log('✅ Hash atualizado. Reinicie o servidor.');
}

db.close();
