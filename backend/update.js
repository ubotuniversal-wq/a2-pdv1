import Database from 'better-sqlite3';

const dbPath = 'C:/Users/ANDINHO94/Documents/ia/31.03.26 projeto site a2 pdv/projeto site a2 pdv/backend/database/tenants/tenant_1.db';
const db = new Database(dbPath);

const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
console.log(tables);
db.close();
