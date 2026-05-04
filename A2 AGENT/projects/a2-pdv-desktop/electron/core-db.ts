import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import Database from 'better-sqlite3';
import { z } from 'zod';
import type {
  AccountReceivePayload,
  AccountsReceivable,
  AppStatus,
  CheckoutPayload,
  CheckoutSummary,
  Customer,
  CustomerPayload,
  LoginPayload,
  PaymentMethod,
  Product,
  ProductPayload,
  SearchResult,
  ServiceOrder,
  ServiceOrderPayload,
  StoreSetup,
  UserSession,
} from '../shared/types';

let instance: Database.Database | null = null;

const setupSchema = z.object({
  storeName: z.string().min(2),
  ownerName: z.string().min(2),
  email: z.email(),
  phone: z.string().min(8),
  password: z.string().min(8),
});

const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(8),
});

const orderSchema = z.object({
  clienteId: z.number().nullable(),
  imeiId: z.number().nullable(),
  status: z.enum(['em_analise', 'aguardando_peca', 'pronto', 'entregue']),
  prioridade: z.enum(['normal', 'vip', 'urgente']),
  descricao: z.string().min(3),
  diagnostico: z.string(),
  valorServico: z.number().nonnegative(),
  garantiaDias: z.number().int().nonnegative(),
  previsaoEntrega: z.string().nullable(),
});

const accountReceiveSchema = z.object({
  accountId: z.number().int().positive(),
  valor: z.number().positive(),
  observacao: z.string().optional(),
});

const customerSchema = z.object({
  nome: z.string().min(2),
  whatsapp: z.string().default(''),
  telefone: z.string().default(''),
  email: z.string().default(''),
  permiteCrediario: z.boolean(),
  limiteCredito: z.number().nonnegative(),
});

const productSchema = z.object({
  nome: z.string().min(2),
  codigoBarras: z.string().default(''),
  referencia: z.string().default(''),
  precoCusto: z.number().nonnegative(),
  precoVenda: z.number().nonnegative(),
  comissaoPct: z.number().nonnegative(),
  garantiaDiasPadrao: z.number().int().nonnegative(),
  controlarEstoque: z.boolean(),
  controlarImei: z.boolean(),
  bloquearSemEstoque: z.boolean(),
  permiteFracionado: z.boolean(),
  estoqueAtual: z.number(),
  estoqueMinimo: z.number(),
  imeiInicial: z.string().optional(),
});

const paymentMethods: PaymentMethod[] = ['dinheiro', 'pix', 'debito', 'credito'];

function ensureDir(dirPath: string) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function conn(userDataPath: string) {
  if (instance) return instance;
  const dataDir = path.join(userDataPath, 'data');
  ensureDir(dataDir);
  instance = new Database(path.join(dataDir, 'a2-pdv-desktop.db'));
  instance.pragma('journal_mode = WAL');
  instance.pragma('foreign_keys = ON');
  init(instance);
  seed(instance);
  return instance;
}

function init(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS store_profile (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      store_name TEXT NOT NULL,
      owner_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'manager',
      active BOOLEAN DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS clientes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      cpf_cnpj TEXT UNIQUE,
      whatsapp TEXT,
      telefone TEXT,
      email TEXT,
      eh_empresa BOOLEAN DEFAULT 0,
      permite_crediario BOOLEAN DEFAULT 0,
      limite_credito REAL DEFAULT 0.00,
      saldo_devedor REAL DEFAULT 0.00,
      ativo BOOLEAN DEFAULT 1,
      criado_em DATETIME DEFAULT CURRENT_TIMESTAMP,
      sincronizado BOOLEAN DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS produtos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      codigo_barras TEXT,
      referencia TEXT,
      categoria_id INTEGER,
      preco_custo REAL DEFAULT 0.00,
      preco_venda REAL NOT NULL,
      comissao_pct REAL DEFAULT 0.00,
      garantia_dias_padrao INTEGER DEFAULT 0,
      controlar_estoque BOOLEAN DEFAULT 1,
      controlar_imei BOOLEAN DEFAULT 0,
      bloquear_sem_estoque BOOLEAN DEFAULT 1,
      permite_fracionado BOOLEAN DEFAULT 0,
      estoque_atual REAL DEFAULT 0.00,
      estoque_minimo REAL DEFAULT 0.00,
      validade DATE,
      ativo BOOLEAN DEFAULT 1,
      criado_em DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS imeis (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      produto_id INTEGER REFERENCES produtos(id),
      numero TEXT NOT NULL UNIQUE,
      status TEXT DEFAULT 'em_estoque',
      venda_id INTEGER,
      os_id INTEGER,
      entrada_em DATETIME DEFAULT CURRENT_TIMESTAMP,
      saida_em DATETIME
    );
    CREATE TABLE IF NOT EXISTS vendas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cliente_id INTEGER REFERENCES clientes(id),
      vendedor_id INTEGER,
      total REAL NOT NULL,
      desconto REAL DEFAULT 0.00,
      total_liquido REAL NOT NULL,
      status TEXT DEFAULT 'finalizada',
      caixa_id INTEGER,
      criada_em DATETIME DEFAULT CURRENT_TIMESTAMP,
      sincronizada BOOLEAN DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS venda_itens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      venda_id INTEGER REFERENCES vendas(id),
      produto_id INTEGER REFERENCES produtos(id),
      imei_id INTEGER REFERENCES imeis(id),
      quantidade REAL NOT NULL,
      preco_unit REAL NOT NULL,
      preco_custo REAL DEFAULT 0.00,
      desconto REAL DEFAULT 0.00,
      garantia_vencimento DATE,
      comissao REAL DEFAULT 0.00
    );
    CREATE TABLE IF NOT EXISTS venda_pagamentos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      venda_id INTEGER REFERENCES vendas(id),
      forma TEXT NOT NULL,
      valor REAL NOT NULL,
      parcelas INTEGER DEFAULT 1,
      taxa_pct REAL DEFAULT 0.00,
      cheque_numero TEXT,
      cheque_data DATE,
      vencimento DATE
    );
    CREATE TABLE IF NOT EXISTS contas_receber (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cliente_id INTEGER REFERENCES clientes(id),
      venda_id INTEGER REFERENCES vendas(id),
      descricao TEXT,
      valor_original REAL NOT NULL,
      valor_pago REAL DEFAULT 0.00,
      saldo REAL,
      vencimento DATE,
      status TEXT DEFAULT 'em_aberto',
      criada_em DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS ordens_servico (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cliente_id INTEGER REFERENCES clientes(id),
      tecnico_id INTEGER,
      imei_id INTEGER REFERENCES imeis(id),
      status TEXT DEFAULT 'em_analise',
      prioridade TEXT DEFAULT 'normal',
      descricao TEXT NOT NULL,
      diagnostico TEXT,
      valor_servico REAL DEFAULT 0.00,
      garantia_dias INTEGER DEFAULT 90,
      previsao_entrega DATE,
      criada_em DATETIME DEFAULT CURRENT_TIMESTAMP,
      sincronizada BOOLEAN DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS modelos_mensagem (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      evento TEXT,
      template TEXT NOT NULL,
      ativo BOOLEAN DEFAULT 1
    );
    CREATE TABLE IF NOT EXISTS configuracoes (
      chave TEXT PRIMARY KEY,
      valor TEXT
    );
    CREATE TABLE IF NOT EXISTS sync_queue (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      entity_type TEXT NOT NULL,
      entity_id INTEGER NOT NULL,
      operation TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      priority INTEGER NOT NULL DEFAULT 5,
      status TEXT NOT NULL DEFAULT 'pending',
      retry_count INTEGER NOT NULL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_prod_nome ON produtos(nome);
    CREATE INDEX IF NOT EXISTS idx_prod_barras ON produtos(codigo_barras);
    CREATE INDEX IF NOT EXISTS idx_imei_numero ON imeis(numero);
    CREATE INDEX IF NOT EXISTS idx_cli_nome ON clientes(nome);
    CREATE INDEX IF NOT EXISTS idx_cr_cliente ON contas_receber(cliente_id, status, vencimento);
    CREATE TRIGGER IF NOT EXISTS atualiza_saldo_devedor_insert
    AFTER INSERT ON contas_receber
    BEGIN
      UPDATE clientes SET saldo_devedor = (
        SELECT COALESCE(SUM(saldo), 0) FROM contas_receber
        WHERE cliente_id = NEW.cliente_id AND status != 'pago'
      ) WHERE id = NEW.cliente_id;
    END;
    CREATE TRIGGER IF NOT EXISTS atualiza_saldo_devedor_update
    AFTER UPDATE ON contas_receber
    BEGIN
      UPDATE clientes SET saldo_devedor = (
        SELECT COALESCE(SUM(saldo), 0) FROM contas_receber
        WHERE cliente_id = NEW.cliente_id AND status != 'pago'
      ) WHERE id = NEW.cliente_id;
    END;
  `);
}

function setConfig(db: Database.Database, chave: string, valor: string) {
  db.prepare(`
    INSERT INTO configuracoes (chave, valor)
    VALUES (?, ?)
    ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor
  `).run(chave, valor);
}

function getConfigNumber(db: Database.Database, chave: string, fallback: number) {
  const row = db.prepare('SELECT valor FROM configuracoes WHERE chave = ?').get(chave) as { valor?: string } | undefined;
  return row?.valor ? Number(row.valor) : fallback;
}

function seed(db: Database.Database) {
  [
    ['crediario_prazo_padrao_dias', '30'],
    ['crediario_limite_global_max', '5000.00'],
    ['crediario_juros_atraso_pct', '2.00'],
    ['crediario_bloquear_inadimplente', 'true'],
    ['comissao_global_pct', '3.00'],
    ['garantia_padrao_dias', '90'],
  ].forEach(([k, v]) => setConfig(db, k, v));

  const produtos = (db.prepare('SELECT COUNT(*) total FROM produtos').get() as { total: number }).total;
  if (!produtos) {
    const insert = db.prepare(`
      INSERT INTO produtos (
        nome, codigo_barras, referencia, preco_custo, preco_venda, comissao_pct,
        garantia_dias_padrao, controlar_estoque, controlar_imei, bloquear_sem_estoque,
        permite_fracionado, estoque_atual, estoque_minimo
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insert.run('Tela iPhone 11', '7890000001111', 'IPH11-TELA', 120, 220, 5, 90, 1, 0, 1, 0, 8, 2);
    insert.run('Bateria Galaxy A12', '7890000001112', 'A12-BAT', 35, 85, 4, 180, 1, 0, 1, 0, 15, 4);
    insert.run('iPhone XR Seminovo', '7890000001113', 'IPXR-001', 900, 1350, 7, 365, 1, 1, 1, 0, 1, 1);
    const produto = db.prepare("SELECT id FROM produtos WHERE referencia = 'IPXR-001'").get() as { id: number };
    db.prepare('INSERT INTO imeis (produto_id, numero) VALUES (?, ?)').run(produto.id, '351111111111111');
  }

  const clientes = (db.prepare('SELECT COUNT(*) total FROM clientes').get() as { total: number }).total;
  if (!clientes) {
    db.prepare(`
      INSERT INTO clientes (nome, whatsapp, telefone, email, permite_crediario, limite_credito, saldo_devedor)
      VALUES
      ('Marina Silva', '5584999991111', '84999991111', 'marina@a2.local', 1, 1200, 0),
      ('Carlos Gomes', '5584988882222', '84988882222', 'carlos@a2.local', 0, 0, 0)
    `).run();
  }
}

export function getAppStatus(userDataPath: string): AppStatus {
  const db = conn(userDataPath);
  const setupComplete = Boolean(db.prepare('SELECT id FROM store_profile WHERE id = 1').get());
  const pendingSync = (db.prepare("SELECT COUNT(*) total FROM sync_queue WHERE status = 'pending'").get() as { total: number }).total;
  return {
    setupComplete,
    online: false,
    syncStatus: pendingSync ? 'offline' : 'synced',
    pendingSync,
  };
}

export function setupStore(userDataPath: string, payload: StoreSetup) {
  const parsed = setupSchema.parse(payload);
  const db = conn(userDataPath);
  if (db.prepare('SELECT id FROM store_profile WHERE id = 1').get()) {
    throw new Error('Esta instalacao ja foi configurada.');
  }
  db.transaction(() => {
    db.prepare(`
      INSERT INTO store_profile (id, store_name, owner_name, email, phone)
      VALUES (1, ?, ?, ?, ?)
    `).run(parsed.storeName, parsed.ownerName, parsed.email, parsed.phone);
    db.prepare(`
      INSERT INTO users (name, email, password_hash, role)
      VALUES (?, ?, ?, 'manager')
    `).run(parsed.ownerName, parsed.email, bcrypt.hashSync(parsed.password, 10));
  })();
  return getAppStatus(userDataPath);
}

export function login(userDataPath: string, payload: LoginPayload): UserSession {
  const parsed = loginSchema.parse(payload);
  const db = conn(userDataPath);
  const user = db.prepare('SELECT * FROM users WHERE email = ? AND active = 1').get(parsed.email) as any;
  if (!user || !bcrypt.compareSync(parsed.password, user.password_hash)) {
    throw new Error('Email ou senha invalidos.');
  }
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

export function listCustomers(userDataPath: string): Customer[] {
  return conn(userDataPath).prepare(`
    SELECT id, nome, COALESCE(whatsapp, '') AS whatsapp, COALESCE(telefone, '') AS telefone,
           COALESCE(email, '') AS email, permite_crediario AS permiteCrediario,
           limite_credito AS limiteCredito, saldo_devedor AS saldoDevedor
    FROM clientes WHERE ativo = 1 ORDER BY nome
  `).all() as Customer[];
}

export function listProducts(userDataPath: string): Product[] {
  return conn(userDataPath).prepare(`
    SELECT id, nome, COALESCE(codigo_barras, '') AS codigoBarras,
           COALESCE(referencia, '') AS referencia,
           preco_custo AS precoCusto, preco_venda AS precoVenda,
           comissao_pct AS comissaoPct, garantia_dias_padrao AS garantiaDiasPadrao,
           controlar_estoque AS controlarEstoque, controlar_imei AS controlarImei,
           bloquear_sem_estoque AS bloquearSemEstoque, permite_fracionado AS permiteFracionado,
           estoque_atual AS estoqueAtual, estoque_minimo AS estoqueMinimo
    FROM produtos WHERE ativo = 1 ORDER BY nome
  `).all() as Product[];
}

export function createCustomer(userDataPath: string, payload: CustomerPayload) {
  const parsed = customerSchema.parse(payload);
  const db = conn(userDataPath);
  const result = db.prepare(`
    INSERT INTO clientes (nome, whatsapp, telefone, email, permite_crediario, limite_credito)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    parsed.nome,
    parsed.whatsapp || null,
    parsed.telefone || null,
    parsed.email || null,
    parsed.permiteCrediario ? 1 : 0,
    parsed.permiteCrediario ? parsed.limiteCredito : 0,
  );

  db.prepare(`
    INSERT INTO sync_queue (entity_type, entity_id, operation, payload_json, priority)
    VALUES ('customer', ?, 'create', ?, 4)
  `).run(Number(result.lastInsertRowid), JSON.stringify(parsed));

  return listCustomers(userDataPath);
}

export function createProduct(userDataPath: string, payload: ProductPayload) {
  const parsed = productSchema.parse(payload);
  const db = conn(userDataPath);

  return db.transaction(() => {
    const result = db.prepare(`
      INSERT INTO produtos (
        nome, codigo_barras, referencia, preco_custo, preco_venda, comissao_pct,
        garantia_dias_padrao, controlar_estoque, controlar_imei, bloquear_sem_estoque,
        permite_fracionado, estoque_atual, estoque_minimo
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      parsed.nome,
      parsed.codigoBarras || null,
      parsed.referencia || null,
      parsed.precoCusto,
      parsed.precoVenda,
      parsed.comissaoPct,
      parsed.garantiaDiasPadrao,
      parsed.controlarEstoque ? 1 : 0,
      parsed.controlarImei ? 1 : 0,
      parsed.bloquearSemEstoque ? 1 : 0,
      parsed.permiteFracionado ? 1 : 0,
      parsed.controlarEstoque ? parsed.estoqueAtual : 0,
      parsed.controlarEstoque ? parsed.estoqueMinimo : 0,
    );

    const productId = Number(result.lastInsertRowid);

    if (parsed.controlarImei && parsed.imeiInicial) {
      db.prepare('INSERT INTO imeis (produto_id, numero) VALUES (?, ?)').run(productId, parsed.imeiInicial);
    }

    db.prepare(`
      INSERT INTO sync_queue (entity_type, entity_id, operation, payload_json, priority)
      VALUES ('product', ?, 'create', ?, 4)
    `).run(productId, JSON.stringify(parsed));

    return listProducts(userDataPath);
  })();
}

export function listAccountsReceivable(userDataPath: string): AccountsReceivable[] {
  return conn(userDataPath).prepare(`
    SELECT cr.id, cr.cliente_id AS clienteId, COALESCE(c.nome, 'Consumidor final') AS clienteNome,
           COALESCE(cr.descricao, '') AS descricao,
           valor_original AS valorOriginal, valor_pago AS valorPago,
           COALESCE(cr.saldo, cr.valor_original - cr.valor_pago) AS saldo,
           cr.vencimento, cr.status,
           CASE
             WHEN cr.vencimento IS NOT NULL
               AND date(cr.vencimento) < date('now')
               AND cr.status != 'pago'
               AND COALESCE(cr.saldo, cr.valor_original - cr.valor_pago) > 0
             THEN 1
             ELSE 0
           END AS vencido
    FROM contas_receber cr
    LEFT JOIN clientes c ON c.id = cr.cliente_id
    ORDER BY
      CASE
        WHEN cr.vencimento IS NOT NULL
          AND date(cr.vencimento) < date('now')
          AND cr.status != 'pago'
          AND COALESCE(cr.saldo, cr.valor_original - cr.valor_pago) > 0
        THEN 0
        ELSE 1
      END,
      date(COALESCE(cr.vencimento, cr.criada_em)) ASC,
      datetime(cr.criada_em) DESC
  `).all() as AccountsReceivable[];
}

export function listServiceOrders(userDataPath: string): ServiceOrder[] {
  return conn(userDataPath).prepare(`
    SELECT id, status, prioridade, descricao, COALESCE(diagnostico, '') AS diagnostico,
           valor_servico AS valorServico, previsao_entrega AS previsaoEntrega, criada_em AS criadoEm
    FROM ordens_servico ORDER BY datetime(criada_em) DESC
  `).all() as ServiceOrder[];
}

export function searchGlobal(userDataPath: string, query: string): SearchResult[] {
  const db = conn(userDataPath);
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const produtos = db.prepare(`
    SELECT id, nome, referencia, codigo_barras
    FROM produtos
    WHERE lower(nome) LIKE ? OR lower(COALESCE(referencia, '')) LIKE ? OR lower(COALESCE(codigo_barras, '')) LIKE ?
    LIMIT 8
  `).all(`%${q}%`, `%${q}%`, `%${q}%`) as any[];
  const clientes = db.prepare(`
    SELECT id, nome, whatsapp
    FROM clientes
    WHERE lower(nome) LIKE ? OR lower(COALESCE(cpf_cnpj, '')) LIKE ?
    LIMIT 8
  `).all(`%${q}%`, `%${q}%`) as any[];
  const imeis = db.prepare(`
    SELECT i.id, i.numero, p.nome
    FROM imeis i JOIN produtos p ON p.id = i.produto_id
    WHERE lower(i.numero) LIKE ?
    LIMIT 8
  `).all(`%${q}%`) as any[];
  return [
    { id: 'fn-pdv', category: 'funcoes', title: 'PDV', subtitle: 'Frente de caixa', target: 'checkout' },
    { id: 'fn-accounts', category: 'funcoes', title: 'Contas a Receber', subtitle: 'Crediario', target: 'accounts' },
    ...produtos.map((item) => ({ id: `produto-${item.id}`, category: 'produtos' as const, title: item.nome, subtitle: item.referencia || item.codigo_barras || 'Produto', target: 'checkout' })),
    ...clientes.map((item) => ({ id: `cliente-${item.id}`, category: 'clientes' as const, title: item.nome, subtitle: item.whatsapp || 'Cliente', target: 'customers' })),
    ...imeis.map((item) => ({ id: `imei-${item.id}`, category: 'imei' as const, title: item.numero, subtitle: item.nome, target: 'checkout' })),
  ].filter((item) => `${item.title} ${item.subtitle}`.toLowerCase().includes(q) || item.category !== 'funcoes');
}

export function summarizeCheckout(userDataPath: string, payload: CheckoutPayload): CheckoutSummary {
  const db = conn(userDataPath);
  const cliente = payload.clienteId ? db.prepare('SELECT * FROM clientes WHERE id = ?').get(payload.clienteId) as any : null;
  const produtos = payload.itens.map((item) => {
    const produto = db.prepare('SELECT * FROM produtos WHERE id = ?').get(item.produtoId) as any;
    if (!produto) throw new Error('Produto nao encontrado.');
    if (produto.controlar_estoque && produto.bloquear_sem_estoque && Number(produto.estoque_atual) < item.quantidade) {
      throw new Error(`Produto ${produto.nome} sem estoque suficiente.`);
    }
    if (produto.controlar_imei) {
      if (!item.imeiNumero) throw new Error(`Produto ${produto.nome} exige IMEI.`);
      const imei = db.prepare('SELECT * FROM imeis WHERE numero = ?').get(item.imeiNumero) as any;
      if (!imei || imei.status !== 'em_estoque') throw new Error(`IMEI ${item.imeiNumero} indisponivel.`);
    }
    return produto;
  });

  const subtotal = payload.itens.reduce((sum, item, index) => sum + Number(produtos[index].preco_venda) * item.quantidade, 0);
  const total = subtotal - payload.desconto;
  const totalTaxas = payload.pagamentos.reduce((sum, payment) => sum + ((payment.valor * payment.taxaPct) / 100), 0);
  const totalLiquido = total - totalTaxas;
  const custoTotal = payload.itens.reduce((sum, item, index) => sum + Number(produtos[index].preco_custo) * item.quantidade, 0);
  const totalPagamentos = payload.pagamentos.reduce((sum, payment) => sum + payment.valor, 0);
  const paymentDifference = totalPagamentos - total;

  if (!payload.pagamentos.length) {
    throw new Error('Informe ao menos uma forma de pagamento.');
  }

  for (const payment of payload.pagamentos) {
    if (payment.valor <= 0) {
      throw new Error(`Valor invalido para ${payment.forma}.`);
    }
  }

  const crediarioDisponivel = cliente ? Number(cliente.limite_credito) - Number(cliente.saldo_devedor) : 0;
  const customerAllowsCrediario = false;

  return {
    subtotal,
    desconto: payload.desconto,
    total,
    totalTaxas,
    totalLiquido,
    margemPct: total > 0 ? ((totalLiquido - custoTotal) / total) * 100 : 0,
    belowCost: totalLiquido < custoTotal,
    crediarioDisponivel,
    customerAllowsCrediario,
    paymentDifference,
  };
}

export function finalizeSale(userDataPath: string, payload: CheckoutPayload) {
  const db = conn(userDataPath);
  const summary = summarizeCheckout(userDataPath, payload);
  const prazoPadrao = getConfigNumber(db, 'crediario_prazo_padrao_dias', 30);
  const garantiaPadrao = getConfigNumber(db, 'garantia_padrao_dias', 90);

  if (Math.abs(summary.paymentDifference) > 0.01) {
    throw new Error('Soma dos pagamentos deve ser igual ao total da venda.');
  }

  return db.transaction(() => {
    const venda = db.prepare(`
      INSERT INTO vendas (cliente_id, total, desconto, total_liquido, status)
      VALUES (?, ?, ?, ?, 'finalizada')
    `).run(payload.clienteId, summary.total, payload.desconto, summary.totalLiquido);
    const vendaId = Number(venda.lastInsertRowid);

    const itemStmt = db.prepare(`
      INSERT INTO venda_itens (venda_id, produto_id, imei_id, quantidade, preco_unit, preco_custo, desconto, garantia_vencimento, comissao)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const payStmt = db.prepare(`
      INSERT INTO venda_pagamentos (venda_id, forma, valor, parcelas, taxa_pct, cheque_numero, cheque_data, vencimento)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const crStmt = db.prepare(`
      INSERT INTO contas_receber (cliente_id, venda_id, descricao, valor_original, valor_pago, saldo, vencimento, status)
      VALUES (?, ?, ?, ?, 0, ?, ?, 'em_aberto')
    `);

    for (const item of payload.itens) {
      const produto = db.prepare('SELECT * FROM produtos WHERE id = ?').get(item.produtoId) as any;
      let imeiId: number | null = null;
      if (produto.controlar_imei && item.imeiNumero) {
        const duplicate = db.prepare(`
          SELECT vi.id
          FROM venda_itens vi
          JOIN imeis i ON i.id = vi.imei_id
          WHERE i.numero = ?
          LIMIT 1
        `).get(item.imeiNumero);
        if (duplicate) throw new Error(`IMEI ${item.imeiNumero} ja vendido.`);
        const imei = db.prepare('SELECT * FROM imeis WHERE numero = ?').get(item.imeiNumero) as any;
        imeiId = imei.id;
        db.prepare(`UPDATE imeis SET status = 'vendido', venda_id = ?, saida_em = CURRENT_TIMESTAMP WHERE id = ?`).run(vendaId, imeiId);
      }

      itemStmt.run(
        vendaId,
        item.produtoId,
        imeiId,
        item.quantidade,
        produto.preco_venda,
        produto.preco_custo,
        0,
        new Date(Date.now() + garantiaPadrao * 86400000).toISOString().slice(0, 10),
        (Number(produto.preco_venda) * item.quantidade * Number(produto.comissao_pct || getConfigNumber(db, 'comissao_global_pct', 3))) / 100
      );

      if (produto.controlar_estoque) {
        db.prepare('UPDATE produtos SET estoque_atual = estoque_atual - ? WHERE id = ?').run(item.quantidade, item.produtoId);
      }
    }

    for (const payment of payload.pagamentos) {
      payStmt.run(
        vendaId,
        payment.forma,
        payment.valor,
        payment.parcelas,
        payment.taxaPct,
        null,
        null,
        null
      );

    }

    db.prepare(`
      INSERT INTO sync_queue (entity_type, entity_id, operation, payload_json, priority)
      VALUES ('sale', ?, 'create', ?, 1)
    `).run(vendaId, JSON.stringify(payload));

    return { vendaId, total: summary.total, totalLiquido: summary.totalLiquido };
  })();
}

export function saveServiceOrder(userDataPath: string, payload: ServiceOrderPayload) {
  const parsed = orderSchema.parse(payload);
  const db = conn(userDataPath);
  db.prepare(`
    INSERT INTO ordens_servico (
      cliente_id, imei_id, status, prioridade, descricao, diagnostico, valor_servico, garantia_dias, previsao_entrega
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    parsed.clienteId,
    parsed.imeiId,
    parsed.status,
    parsed.prioridade,
    parsed.descricao,
    parsed.diagnostico,
    parsed.valorServico,
    parsed.garantiaDias,
    parsed.previsaoEntrega
  );
  return listServiceOrders(userDataPath);
}

export function receiveAccountPayment(userDataPath: string, payload: AccountReceivePayload) {
  const parsed = accountReceiveSchema.parse(payload);
  const db = conn(userDataPath);

  return db.transaction(() => {
    const account = db.prepare(`
      SELECT id, cliente_id AS clienteId, venda_id AS vendaId, descricao,
             valor_original AS valorOriginal, valor_pago AS valorPago,
             COALESCE(saldo, valor_original - valor_pago) AS saldo, status
      FROM contas_receber
      WHERE id = ?
    `).get(parsed.accountId) as {
      id: number;
      clienteId: number | null;
      vendaId: number | null;
      descricao: string;
      valorOriginal: number;
      valorPago: number;
      saldo: number;
      status: string;
    } | undefined;

    if (!account) {
      throw new Error('Conta a receber nao encontrada.');
    }

    if (account.saldo <= 0 || account.status === 'pago') {
      throw new Error('Essa conta ja esta quitada.');
    }

    if (parsed.valor - account.saldo > 0.01) {
      throw new Error(`Valor maior que o saldo atual de ${account.saldo.toFixed(2)}.`);
    }

    const novoValorPago = Number(account.valorPago) + parsed.valor;
    const novoSaldo = Math.max(0, Number(account.valorOriginal) - novoValorPago);
    const novoStatus = novoSaldo <= 0.009 ? 'pago' : 'parcial';

    db.prepare(`
      UPDATE contas_receber
      SET valor_pago = ?, saldo = ?, status = ?
      WHERE id = ?
    `).run(novoValorPago, novoSaldo, novoStatus, parsed.accountId);

    db.prepare(`
      INSERT INTO sync_queue (entity_type, entity_id, operation, payload_json, priority)
      VALUES ('accounts_receivable', ?, 'receive_payment', ?, 2)
    `).run(
      parsed.accountId,
      JSON.stringify({
        accountId: parsed.accountId,
        valor: parsed.valor,
        observacao: parsed.observacao ?? '',
        saldoRestante: novoSaldo,
      }),
    );

    return listAccountsReceivable(userDataPath);
  })();
}

export function getEnabledPaymentMethods() {
  return paymentMethods;
}
