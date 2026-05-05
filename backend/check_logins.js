import Database from 'better-sqlite3';

const dbPath = 'C:/Users/ANDINHO94/Documents/ia/31.03.26 projeto site a2 pdv/projeto site a2 pdv/backend/database/master.db';

try {
    const db = new Database(dbPath);
    const tenants = db.prepare('SELECT id, nome_loja, email, status, db_path, created_at FROM tenants').all();
    console.log('=== LOGINS NO BANCO LOCAL ===');
    console.table(tenants);
    db.close();
} catch (e) {
    console.log('Erro ao ler banco local:', e.message);
}
