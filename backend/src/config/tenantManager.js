import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import { initTenantSchema } from './database.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Cache de conexões abertas: tenantId → Database instance
const tenantConnections = new Map();

/**
 * Retorna o caminho absoluto para o db de um tenant.
 */
export function getTenantDbPath(tenantId) {
  return path.join(__dirname, `../../database/tenants/tenant_${tenantId}.db`);
}

/**
 * Abre (ou retorna do cache) o banco de dados de um tenant.
 * @param {number} tenantId
 * @param {string} [dbPath] - Se não fornecido, usa o padrão
 * @returns {Database} instância do better-sqlite3
 */
export function openTenantDb(tenantId, dbPath) {
  if (tenantConnections.has(tenantId)) {
    return tenantConnections.get(tenantId);
  }

  const resolvedPath = dbPath || getTenantDbPath(tenantId);
  const db = new Database(resolvedPath);
  db.pragma('foreign_keys = ON');
  db.pragma('journal_mode = WAL');

  // ── Auto-migrations para bancos já existentes ──────────────────────────
  // Cada linha usa try/catch para ignorar se a coluna já existe.
  // Novas colunas adicionadas ao schema devem ser listadas aqui também.
  const migrations = [
    `ALTER TABLE aparelhos ADD COLUMN na_vitrine INTEGER DEFAULT 0`,
    `ALTER TABLE aparelhos ADD COLUMN imagem_url TEXT`,
    `ALTER TABLE estoque   ADD COLUMN na_vitrine INTEGER DEFAULT 0`,
    `ALTER TABLE estoque   ADD COLUMN marca TEXT`,
    `ALTER TABLE estoque   ADD COLUMN compatibilidade TEXT`,
    `ALTER TABLE fornecedores ADD COLUMN numero TEXT`,
    `ALTER TABLE fornecedores ADD COLUMN complemento TEXT`,
    `ALTER TABLE clientes     ADD COLUMN numero TEXT`,
    `ALTER TABLE clientes     ADD COLUMN complemento TEXT`,
    `ALTER TABLE clientes     ADD COLUMN bairro TEXT`,
    `ALTER TABLE fornecedores ADD COLUMN bairro TEXT`,
    `ALTER TABLE configuracoes_loja ADD COLUMN msg_whatsapp TEXT`,
  ];
  for (const sql of migrations) {
    try { db.exec(sql); } catch (_) { /* coluna já existe - ok */ }
  }
  // ────────────────────────────────────────────────────────────────────────

  tenantConnections.set(tenantId, db);
  return db;
}


/**
 * Cria um novo banco de dados para um tenant recém-cadastrado.
 * Inicializa o schema e cria o usuário interno (id=1).
 * @param {number} tenantId
 * @param {object} ownerData - { nome, email }
 * @returns {string} caminho do novo db
 */
export function createTenantDb(tenantId, ownerData) {
  const dbPath = getTenantDbPath(tenantId);
  const db = new Database(dbPath);
  db.pragma('foreign_keys = ON');
  db.pragma('journal_mode = WAL');

  // Inicializar schema completo do tenant
  initTenantSchema(db);

  // Criar o único "usuário interno" do tenant (id=1 → o dono)
  const userExists = db.prepare('SELECT id FROM usuarios WHERE id = 1').get();
  if (!userExists) {
    db.prepare(`
      INSERT INTO usuarios (id, nome, email, senha, status_pagamento, trial_ends_at)
      VALUES (1, ?, ?, 'n/a', 'Pago', datetime('now', '+10 years'))
    `).run(ownerData.nome || 'Proprietário', ownerData.email || '');
  }

  tenantConnections.set(tenantId, db);
  console.log(`✅ Tenant DB criado: tenant_${tenantId}.db`);
  return dbPath;
}

/**
 * Fecha e remove do cache a conexão de um tenant.
 * @param {number} tenantId
 */
export function closeTenantDb(tenantId) {
  if (tenantConnections.has(tenantId)) {
    tenantConnections.get(tenantId).close();
    tenantConnections.delete(tenantId);
  }
}

/**
 * Retorna todas as conexões abertas (para monitoramento).
 */
export function getActiveConnections() {
  return tenantConnections.size;
}
