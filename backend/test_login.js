import bcrypt from 'bcryptjs';
import Database from 'better-sqlite3';

const dbPath = 'C:/Users/ANDINHO94/Documents/ia/31.03.26 projeto site a2 pdv/projeto site a2 pdv/backend/database/master.db';
const db = new Database(dbPath);

const email = 'dev@a2pdv.com';
const tenant = db.prepare('SELECT * FROM tenants WHERE email = ?').get(email);

if (!tenant) {
    console.log('Tenant não encontrado!');
} else {
    console.log('Tenant encontrado:', tenant.email);
    console.log('Status:', tenant.status);
    console.log('Senha (hash):', tenant.senha);
    const isValid = bcrypt.compareSync('Dev@12345', tenant.senha);
    console.log('A senha Dev@12345 é válida?', isValid);
}
db.close();
