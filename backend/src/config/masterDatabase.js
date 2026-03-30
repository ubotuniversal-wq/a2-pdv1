import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const masterDbPath = path.join(__dirname, '../../database/master.db');
const masterDb = new Database(masterDbPath);

masterDb.pragma('foreign_keys = ON');
masterDb.pragma('journal_mode = WAL');

// ─── Criar tabelas do master (SaaS) ──────────────────────────────
export function initMasterDatabase() {
  // Tabela de Tenants (lojas clientes do SaaS)
  masterDb.exec(`
    CREATE TABLE IF NOT EXISTS tenants (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      nome_loja       TEXT NOT NULL,
      email           TEXT UNIQUE NOT NULL,
      senha           TEXT NOT NULL,
      telefone        TEXT,
      cnpj            TEXT,
      db_path         TEXT NOT NULL,
      status          TEXT NOT NULL DEFAULT 'trial'
        CHECK(status IN ('trial','ativo','bloqueado','cancelado')),
      trial_ends_at   DATETIME,
      vitrine_slug    TEXT UNIQUE,
      vitrine_bio     TEXT,
      vitrine_ativo   INTEGER DEFAULT 1,
      vitrine_whatsapp TEXT,
      created_at      DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Tabela de Assinaturas
  masterDb.exec(`
    CREATE TABLE IF NOT EXISTS assinaturas (
      id               INTEGER PRIMARY KEY AUTOINCREMENT,
      tenant_id        INTEGER NOT NULL,
      plano            TEXT NOT NULL CHECK(plano IN ('mensal','trimestral','semestral','anual')),
      valor            REAL NOT NULL,
      data_inicio      TEXT NOT NULL,
      data_vencimento  TEXT NOT NULL,
      status           TEXT NOT NULL DEFAULT 'pendente'
        CHECK(status IN ('pendente','ativo','vencido','cancelado')),
      gateway_id       TEXT,
      gateway_status   TEXT,
      renovacao_auto   INTEGER DEFAULT 0,
      created_at       DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (tenant_id) REFERENCES tenants(id)
    )
  `);

  // Tabela de Pagamentos
  masterDb.exec(`
    CREATE TABLE IF NOT EXISTS pagamentos (
      id               INTEGER PRIMARY KEY AUTOINCREMENT,
      tenant_id        INTEGER NOT NULL,
      assinatura_id    INTEGER,
      valor            REAL NOT NULL,
      metodo           TEXT,
      status           TEXT NOT NULL DEFAULT 'pendente'
        CHECK(status IN ('pendente','aprovado','recusado','estornado')),
      gateway_id       TEXT UNIQUE,
      gateway_payload  TEXT,
      pagou_em         DATETIME,
      created_at       DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (tenant_id) REFERENCES tenants(id),
      FOREIGN KEY (assinatura_id) REFERENCES assinaturas(id)
    )
  `);

  // Tabela de configurações globais do SaaS
  masterDb.exec(`
    CREATE TABLE IF NOT EXISTS saas_config (
      chave TEXT PRIMARY KEY,
      valor TEXT
    )
  `);

  // Tabela de logs de admin
  masterDb.exec(`
    CREATE TABLE IF NOT EXISTS admin_logs (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      acao        TEXT NOT NULL,
      descricao   TEXT,
      tenant_id   INTEGER,
      created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Tabela system_settings (modo manutenção, anúncios)
  masterDb.exec(`
    CREATE TABLE IF NOT EXISTS system_settings (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      setting_key   TEXT UNIQUE NOT NULL,
      setting_value TEXT,
      updated_at    DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Tabela system_notifications
  masterDb.exec(`
    CREATE TABLE IF NOT EXISTS system_notifications (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      title      TEXT NOT NULL,
      message    TEXT NOT NULL,
      type       TEXT DEFAULT 'info',
      active     INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Tabela activity_logs
  masterDb.exec(`
    CREATE TABLE IF NOT EXISTS activity_logs (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      tenant_id   INTEGER,
      action_type TEXT NOT NULL,
      description TEXT,
      ip_address  TEXT,
      created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Índices
  masterDb.exec(`CREATE INDEX IF NOT EXISTS idx_tenants_email ON tenants(email)`);
  masterDb.exec(`CREATE INDEX IF NOT EXISTS idx_tenants_status ON tenants(status)`);
  masterDb.exec(`CREATE INDEX IF NOT EXISTS idx_assinaturas_tenant ON assinaturas(tenant_id)`);
  masterDb.exec(`CREATE INDEX IF NOT EXISTS idx_pagamentos_gateway ON pagamentos(gateway_id)`);

  // Inserir configurações padrão do SaaS
  const defaultConfig = [
    ['preco_mensal', '79.90'],
    ['preco_trimestral', '199.90'],
    ['preco_semestral', '349.90'],
    ['preco_anual', '599.90'],
    ['trial_days', '3'],
    ['mp_access_token', ''],
    ['mp_webhook_secret', ''],
    ['email_from', ''],
    ['email_host', ''],
    ['email_port', '587'],
    ['email_user', ''],
    ['email_pass', ''],
  ];
  const insertConfig = masterDb.prepare('INSERT OR IGNORE INTO saas_config (chave, valor) VALUES (?, ?)');
  defaultConfig.forEach(([k, v]) => insertConfig.run(k, v));

  // Inserir settings padrão
  const defaultSettings = [
    ['maintenance_mode', 'false'],
    ['system_announcement', ''],
    ['trial_period_days', '3'],
    ['default_price_monthly', '79.90'],
    ['default_price_yearly', '599.90'],
  ];
  const insertSetting = masterDb.prepare('INSERT OR IGNORE INTO system_settings (setting_key, setting_value) VALUES (?, ?)');
  defaultSettings.forEach(([k, v]) => insertSetting.run(k, v));

  // Criar admin superusuário se não existir como tenant especial
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@a2pdv.com';
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@0303';

  const adminExists = masterDb.prepare('SELECT id FROM tenants WHERE email = ?').get(adminEmail);
  if (!adminExists) {
    const hashedPassword = bcrypt.hashSync(adminPassword, 10);
    const trialEndsAt = new Date();
    trialEndsAt.setFullYear(trialEndsAt.getFullYear() + 10); // Admin = acesso permanente

    const result = masterDb.prepare(`
      INSERT INTO tenants (nome_loja, email, senha, db_path, status, trial_ends_at)
      VALUES (?, ?, ?, 'pending', 'ativo', ?)
    `).run('A2-PDV Admin', adminEmail, hashedPassword, trialEndsAt.toISOString());

    console.log('✅ Admin do SaaS criado:', adminEmail);
  }

  console.log('✅ Master database inicializado!');
}

export default masterDb;
