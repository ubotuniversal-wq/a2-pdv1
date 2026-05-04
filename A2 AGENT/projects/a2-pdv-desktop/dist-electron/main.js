"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// electron/main.ts
var import_node_fs2 = __toESM(require("fs"));
var import_node_path2 = __toESM(require("path"));
var import_electron = require("electron");
var import_main = __toESM(require("electron-log/main"));

// electron/core-db.ts
var import_node_fs = __toESM(require("fs"));
var import_node_path = __toESM(require("path"));
var import_bcryptjs = __toESM(require("bcryptjs"));
var import_better_sqlite3 = __toESM(require("better-sqlite3"));
var import_zod = require("zod");
var instance = null;
var setupSchema = import_zod.z.object({
  storeName: import_zod.z.string().min(2),
  ownerName: import_zod.z.string().min(2),
  email: import_zod.z.email(),
  phone: import_zod.z.string().min(8),
  password: import_zod.z.string().min(8)
});
var loginSchema = import_zod.z.object({
  email: import_zod.z.email(),
  password: import_zod.z.string().min(8)
});
var orderSchema = import_zod.z.object({
  clienteId: import_zod.z.number().nullable(),
  imeiId: import_zod.z.number().nullable(),
  status: import_zod.z.enum(["em_analise", "aguardando_peca", "pronto", "entregue"]),
  prioridade: import_zod.z.enum(["normal", "vip", "urgente"]),
  descricao: import_zod.z.string().min(3),
  diagnostico: import_zod.z.string(),
  valorServico: import_zod.z.number().nonnegative(),
  garantiaDias: import_zod.z.number().int().nonnegative(),
  previsaoEntrega: import_zod.z.string().nullable()
});
var accountReceiveSchema = import_zod.z.object({
  accountId: import_zod.z.number().int().positive(),
  valor: import_zod.z.number().positive(),
  observacao: import_zod.z.string().optional()
});
var customerSchema = import_zod.z.object({
  nome: import_zod.z.string().min(2),
  whatsapp: import_zod.z.string().default(""),
  telefone: import_zod.z.string().default(""),
  email: import_zod.z.string().default(""),
  permiteCrediario: import_zod.z.boolean(),
  limiteCredito: import_zod.z.number().nonnegative()
});
var productSchema = import_zod.z.object({
  nome: import_zod.z.string().min(2),
  codigoBarras: import_zod.z.string().default(""),
  referencia: import_zod.z.string().default(""),
  precoCusto: import_zod.z.number().nonnegative(),
  precoVenda: import_zod.z.number().nonnegative(),
  comissaoPct: import_zod.z.number().nonnegative(),
  garantiaDiasPadrao: import_zod.z.number().int().nonnegative(),
  controlarEstoque: import_zod.z.boolean(),
  controlarImei: import_zod.z.boolean(),
  bloquearSemEstoque: import_zod.z.boolean(),
  permiteFracionado: import_zod.z.boolean(),
  estoqueAtual: import_zod.z.number(),
  estoqueMinimo: import_zod.z.number(),
  imeiInicial: import_zod.z.string().optional()
});
var paymentMethods = ["dinheiro", "pix", "debito", "credito"];
function ensureDir(dirPath) {
  if (!import_node_fs.default.existsSync(dirPath)) {
    import_node_fs.default.mkdirSync(dirPath, { recursive: true });
  }
}
function conn(userDataPath2) {
  if (instance) return instance;
  const dataDir = import_node_path.default.join(userDataPath2, "data");
  ensureDir(dataDir);
  instance = new import_better_sqlite3.default(import_node_path.default.join(dataDir, "a2-pdv-desktop.db"));
  instance.pragma("journal_mode = WAL");
  instance.pragma("foreign_keys = ON");
  init(instance);
  seed(instance);
  return instance;
}
function init(db) {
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
function setConfig(db, chave, valor) {
  db.prepare(`
    INSERT INTO configuracoes (chave, valor)
    VALUES (?, ?)
    ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor
  `).run(chave, valor);
}
function getConfigNumber(db, chave, fallback) {
  const row = db.prepare("SELECT valor FROM configuracoes WHERE chave = ?").get(chave);
  return row?.valor ? Number(row.valor) : fallback;
}
function seed(db) {
  [
    ["crediario_prazo_padrao_dias", "30"],
    ["crediario_limite_global_max", "5000.00"],
    ["crediario_juros_atraso_pct", "2.00"],
    ["crediario_bloquear_inadimplente", "true"],
    ["comissao_global_pct", "3.00"],
    ["garantia_padrao_dias", "90"]
  ].forEach(([k, v]) => setConfig(db, k, v));
  const produtos = db.prepare("SELECT COUNT(*) total FROM produtos").get().total;
  if (!produtos) {
    const insert = db.prepare(`
      INSERT INTO produtos (
        nome, codigo_barras, referencia, preco_custo, preco_venda, comissao_pct,
        garantia_dias_padrao, controlar_estoque, controlar_imei, bloquear_sem_estoque,
        permite_fracionado, estoque_atual, estoque_minimo
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insert.run("Tela iPhone 11", "7890000001111", "IPH11-TELA", 120, 220, 5, 90, 1, 0, 1, 0, 8, 2);
    insert.run("Bateria Galaxy A12", "7890000001112", "A12-BAT", 35, 85, 4, 180, 1, 0, 1, 0, 15, 4);
    insert.run("iPhone XR Seminovo", "7890000001113", "IPXR-001", 900, 1350, 7, 365, 1, 1, 1, 0, 1, 1);
    const produto = db.prepare("SELECT id FROM produtos WHERE referencia = 'IPXR-001'").get();
    db.prepare("INSERT INTO imeis (produto_id, numero) VALUES (?, ?)").run(produto.id, "351111111111111");
  }
  const clientes = db.prepare("SELECT COUNT(*) total FROM clientes").get().total;
  if (!clientes) {
    db.prepare(`
      INSERT INTO clientes (nome, whatsapp, telefone, email, permite_crediario, limite_credito, saldo_devedor)
      VALUES
      ('Marina Silva', '5584999991111', '84999991111', 'marina@a2.local', 1, 1200, 0),
      ('Carlos Gomes', '5584988882222', '84988882222', 'carlos@a2.local', 0, 0, 0)
    `).run();
  }
}
function getAppStatus(userDataPath2) {
  const db = conn(userDataPath2);
  const setupComplete = Boolean(db.prepare("SELECT id FROM store_profile WHERE id = 1").get());
  const pendingSync = db.prepare("SELECT COUNT(*) total FROM sync_queue WHERE status = 'pending'").get().total;
  return {
    setupComplete,
    online: false,
    syncStatus: pendingSync ? "offline" : "synced",
    pendingSync
  };
}
function setupStore(userDataPath2, payload) {
  const parsed = setupSchema.parse(payload);
  const db = conn(userDataPath2);
  if (db.prepare("SELECT id FROM store_profile WHERE id = 1").get()) {
    throw new Error("Esta instalacao ja foi configurada.");
  }
  db.transaction(() => {
    db.prepare(`
      INSERT INTO store_profile (id, store_name, owner_name, email, phone)
      VALUES (1, ?, ?, ?, ?)
    `).run(parsed.storeName, parsed.ownerName, parsed.email, parsed.phone);
    db.prepare(`
      INSERT INTO users (name, email, password_hash, role)
      VALUES (?, ?, ?, 'manager')
    `).run(parsed.ownerName, parsed.email, import_bcryptjs.default.hashSync(parsed.password, 10));
  })();
  return getAppStatus(userDataPath2);
}
function login(userDataPath2, payload) {
  const parsed = loginSchema.parse(payload);
  const db = conn(userDataPath2);
  const user = db.prepare("SELECT * FROM users WHERE email = ? AND active = 1").get(parsed.email);
  if (!user || !import_bcryptjs.default.compareSync(parsed.password, user.password_hash)) {
    throw new Error("Email ou senha invalidos.");
  }
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}
function listCustomers(userDataPath2) {
  return conn(userDataPath2).prepare(`
    SELECT id, nome, COALESCE(whatsapp, '') AS whatsapp, COALESCE(telefone, '') AS telefone,
           COALESCE(email, '') AS email, permite_crediario AS permiteCrediario,
           limite_credito AS limiteCredito, saldo_devedor AS saldoDevedor
    FROM clientes WHERE ativo = 1 ORDER BY nome
  `).all();
}
function listProducts(userDataPath2) {
  return conn(userDataPath2).prepare(`
    SELECT id, nome, COALESCE(codigo_barras, '') AS codigoBarras,
           COALESCE(referencia, '') AS referencia,
           preco_custo AS precoCusto, preco_venda AS precoVenda,
           comissao_pct AS comissaoPct, garantia_dias_padrao AS garantiaDiasPadrao,
           controlar_estoque AS controlarEstoque, controlar_imei AS controlarImei,
           bloquear_sem_estoque AS bloquearSemEstoque, permite_fracionado AS permiteFracionado,
           estoque_atual AS estoqueAtual, estoque_minimo AS estoqueMinimo
    FROM produtos WHERE ativo = 1 ORDER BY nome
  `).all();
}
function createCustomer(userDataPath2, payload) {
  const parsed = customerSchema.parse(payload);
  const db = conn(userDataPath2);
  const result = db.prepare(`
    INSERT INTO clientes (nome, whatsapp, telefone, email, permite_crediario, limite_credito)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    parsed.nome,
    parsed.whatsapp || null,
    parsed.telefone || null,
    parsed.email || null,
    parsed.permiteCrediario ? 1 : 0,
    parsed.permiteCrediario ? parsed.limiteCredito : 0
  );
  db.prepare(`
    INSERT INTO sync_queue (entity_type, entity_id, operation, payload_json, priority)
    VALUES ('customer', ?, 'create', ?, 4)
  `).run(Number(result.lastInsertRowid), JSON.stringify(parsed));
  return listCustomers(userDataPath2);
}
function createProduct(userDataPath2, payload) {
  const parsed = productSchema.parse(payload);
  const db = conn(userDataPath2);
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
      parsed.controlarEstoque ? parsed.estoqueMinimo : 0
    );
    const productId = Number(result.lastInsertRowid);
    if (parsed.controlarImei && parsed.imeiInicial) {
      db.prepare("INSERT INTO imeis (produto_id, numero) VALUES (?, ?)").run(productId, parsed.imeiInicial);
    }
    db.prepare(`
      INSERT INTO sync_queue (entity_type, entity_id, operation, payload_json, priority)
      VALUES ('product', ?, 'create', ?, 4)
    `).run(productId, JSON.stringify(parsed));
    return listProducts(userDataPath2);
  })();
}
function listAccountsReceivable(userDataPath2) {
  return conn(userDataPath2).prepare(`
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
  `).all();
}
function listServiceOrders(userDataPath2) {
  return conn(userDataPath2).prepare(`
    SELECT id, status, prioridade, descricao, COALESCE(diagnostico, '') AS diagnostico,
           valor_servico AS valorServico, previsao_entrega AS previsaoEntrega, criada_em AS criadoEm
    FROM ordens_servico ORDER BY datetime(criada_em) DESC
  `).all();
}
function searchGlobal(userDataPath2, query) {
  const db = conn(userDataPath2);
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const produtos = db.prepare(`
    SELECT id, nome, referencia, codigo_barras
    FROM produtos
    WHERE lower(nome) LIKE ? OR lower(COALESCE(referencia, '')) LIKE ? OR lower(COALESCE(codigo_barras, '')) LIKE ?
    LIMIT 8
  `).all(`%${q}%`, `%${q}%`, `%${q}%`);
  const clientes = db.prepare(`
    SELECT id, nome, whatsapp
    FROM clientes
    WHERE lower(nome) LIKE ? OR lower(COALESCE(cpf_cnpj, '')) LIKE ?
    LIMIT 8
  `).all(`%${q}%`, `%${q}%`);
  const imeis = db.prepare(`
    SELECT i.id, i.numero, p.nome
    FROM imeis i JOIN produtos p ON p.id = i.produto_id
    WHERE lower(i.numero) LIKE ?
    LIMIT 8
  `).all(`%${q}%`);
  return [
    { id: "fn-pdv", category: "funcoes", title: "PDV", subtitle: "Frente de caixa", target: "checkout" },
    { id: "fn-accounts", category: "funcoes", title: "Contas a Receber", subtitle: "Crediario", target: "accounts" },
    ...produtos.map((item) => ({ id: `produto-${item.id}`, category: "produtos", title: item.nome, subtitle: item.referencia || item.codigo_barras || "Produto", target: "checkout" })),
    ...clientes.map((item) => ({ id: `cliente-${item.id}`, category: "clientes", title: item.nome, subtitle: item.whatsapp || "Cliente", target: "customers" })),
    ...imeis.map((item) => ({ id: `imei-${item.id}`, category: "imei", title: item.numero, subtitle: item.nome, target: "checkout" }))
  ].filter((item) => `${item.title} ${item.subtitle}`.toLowerCase().includes(q) || item.category !== "funcoes");
}
function summarizeCheckout(userDataPath2, payload) {
  const db = conn(userDataPath2);
  const cliente = payload.clienteId ? db.prepare("SELECT * FROM clientes WHERE id = ?").get(payload.clienteId) : null;
  const produtos = payload.itens.map((item) => {
    const produto = db.prepare("SELECT * FROM produtos WHERE id = ?").get(item.produtoId);
    if (!produto) throw new Error("Produto nao encontrado.");
    if (produto.controlar_estoque && produto.bloquear_sem_estoque && Number(produto.estoque_atual) < item.quantidade) {
      throw new Error(`Produto ${produto.nome} sem estoque suficiente.`);
    }
    if (produto.controlar_imei) {
      if (!item.imeiNumero) throw new Error(`Produto ${produto.nome} exige IMEI.`);
      const imei = db.prepare("SELECT * FROM imeis WHERE numero = ?").get(item.imeiNumero);
      if (!imei || imei.status !== "em_estoque") throw new Error(`IMEI ${item.imeiNumero} indisponivel.`);
    }
    return produto;
  });
  const subtotal = payload.itens.reduce((sum, item, index) => sum + Number(produtos[index].preco_venda) * item.quantidade, 0);
  const total = subtotal - payload.desconto;
  const totalTaxas = payload.pagamentos.reduce((sum, payment) => sum + payment.valor * payment.taxaPct / 100, 0);
  const totalLiquido = total - totalTaxas;
  const custoTotal = payload.itens.reduce((sum, item, index) => sum + Number(produtos[index].preco_custo) * item.quantidade, 0);
  const totalPagamentos = payload.pagamentos.reduce((sum, payment) => sum + payment.valor, 0);
  const paymentDifference = totalPagamentos - total;
  if (!payload.pagamentos.length) {
    throw new Error("Informe ao menos uma forma de pagamento.");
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
    margemPct: total > 0 ? (totalLiquido - custoTotal) / total * 100 : 0,
    belowCost: totalLiquido < custoTotal,
    crediarioDisponivel,
    customerAllowsCrediario,
    paymentDifference
  };
}
function finalizeSale(userDataPath2, payload) {
  const db = conn(userDataPath2);
  const summary = summarizeCheckout(userDataPath2, payload);
  const prazoPadrao = getConfigNumber(db, "crediario_prazo_padrao_dias", 30);
  const garantiaPadrao = getConfigNumber(db, "garantia_padrao_dias", 90);
  if (Math.abs(summary.paymentDifference) > 0.01) {
    throw new Error("Soma dos pagamentos deve ser igual ao total da venda.");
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
      const produto = db.prepare("SELECT * FROM produtos WHERE id = ?").get(item.produtoId);
      let imeiId = null;
      if (produto.controlar_imei && item.imeiNumero) {
        const duplicate = db.prepare(`
          SELECT vi.id
          FROM venda_itens vi
          JOIN imeis i ON i.id = vi.imei_id
          WHERE i.numero = ?
          LIMIT 1
        `).get(item.imeiNumero);
        if (duplicate) throw new Error(`IMEI ${item.imeiNumero} ja vendido.`);
        const imei = db.prepare("SELECT * FROM imeis WHERE numero = ?").get(item.imeiNumero);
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
        new Date(Date.now() + garantiaPadrao * 864e5).toISOString().slice(0, 10),
        Number(produto.preco_venda) * item.quantidade * Number(produto.comissao_pct || getConfigNumber(db, "comissao_global_pct", 3)) / 100
      );
      if (produto.controlar_estoque) {
        db.prepare("UPDATE produtos SET estoque_atual = estoque_atual - ? WHERE id = ?").run(item.quantidade, item.produtoId);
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
function saveServiceOrder(userDataPath2, payload) {
  const parsed = orderSchema.parse(payload);
  const db = conn(userDataPath2);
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
  return listServiceOrders(userDataPath2);
}
function receiveAccountPayment(userDataPath2, payload) {
  const parsed = accountReceiveSchema.parse(payload);
  const db = conn(userDataPath2);
  return db.transaction(() => {
    const account = db.prepare(`
      SELECT id, cliente_id AS clienteId, venda_id AS vendaId, descricao,
             valor_original AS valorOriginal, valor_pago AS valorPago,
             COALESCE(saldo, valor_original - valor_pago) AS saldo, status
      FROM contas_receber
      WHERE id = ?
    `).get(parsed.accountId);
    if (!account) {
      throw new Error("Conta a receber nao encontrada.");
    }
    if (account.saldo <= 0 || account.status === "pago") {
      throw new Error("Essa conta ja esta quitada.");
    }
    if (parsed.valor - account.saldo > 0.01) {
      throw new Error(`Valor maior que o saldo atual de ${account.saldo.toFixed(2)}.`);
    }
    const novoValorPago = Number(account.valorPago) + parsed.valor;
    const novoSaldo = Math.max(0, Number(account.valorOriginal) - novoValorPago);
    const novoStatus = novoSaldo <= 9e-3 ? "pago" : "parcial";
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
        observacao: parsed.observacao ?? "",
        saldoRestante: novoSaldo
      })
    );
    return listAccountsReceivable(userDataPath2);
  })();
}
function getEnabledPaymentMethods() {
  return paymentMethods;
}

// electron/main.ts
var mainWindow = null;
import_main.default.initialize();
import_main.default.transports.console.level = false;
import_main.default.transports.file.level = "info";
function showFatalError(title, message) {
  try {
    if (import_electron.dialog?.showErrorBox) {
      import_electron.dialog.showErrorBox(title, message);
      return;
    }
  } catch {
  }
  try {
    process.stderr.write(`${title}: ${message}
`);
  } catch {
  }
}
function userDataPath() {
  return import_electron.app.getPath("userData");
}
function savedLoginPath() {
  return import_node_path2.default.join(userDataPath(), "saved-login.json");
}
function readSavedLogin() {
  try {
    const filePath = savedLoginPath();
    if (!import_node_fs2.default.existsSync(filePath)) {
      return { email: "", password: "", rememberPassword: false, hasSavedPassword: false };
    }
    const raw = JSON.parse(import_node_fs2.default.readFileSync(filePath, "utf8"));
    let password = "";
    let hasSavedPassword = false;
    if (raw.encryptedPassword && import_electron.safeStorage.isEncryptionAvailable()) {
      password = import_electron.safeStorage.decryptString(Buffer.from(raw.encryptedPassword, "base64"));
      hasSavedPassword = Boolean(password);
    }
    return {
      email: raw.email || "",
      password,
      rememberPassword: Boolean(raw.rememberPassword && hasSavedPassword),
      hasSavedPassword
    };
  } catch (error) {
    try {
      import_main.default.error("Falha ao ler credenciais salvas", error);
    } catch {
    }
    return { email: "", password: "", rememberPassword: false, hasSavedPassword: false };
  }
}
function saveLoginPreference(payload) {
  const filePath = savedLoginPath();
  const content = {
    email: payload.email,
    rememberPassword: false
  };
  if (payload.rememberPassword && payload.password && import_electron.safeStorage.isEncryptionAvailable()) {
    content.rememberPassword = true;
    content.encryptedPassword = import_electron.safeStorage.encryptString(payload.password).toString("base64");
  }
  import_node_fs2.default.writeFileSync(filePath, JSON.stringify(content, null, 2), "utf8");
  return readSavedLogin();
}
function clearSavedLogin() {
  const filePath = savedLoginPath();
  if (import_node_fs2.default.existsSync(filePath)) {
    import_node_fs2.default.unlinkSync(filePath);
  }
  return readSavedLogin();
}
function createWindow() {
  mainWindow = new import_electron.BrowserWindow({
    width: 1520,
    height: 920,
    minWidth: 1280,
    minHeight: 760,
    autoHideMenuBar: true,
    backgroundColor: "#f4f7fb",
    webPreferences: {
      preload: import_node_path2.default.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false
    }
  });
  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    void mainWindow.loadURL(devUrl);
  } else {
    void mainWindow.loadFile(import_node_path2.default.join(__dirname, "..", "dist", "index.html"));
  }
}
function registerIpc() {
  import_electron.ipcMain.handle("app:get-status", async () => getAppStatus(userDataPath()));
  import_electron.ipcMain.handle("auth:get-saved-login", async () => readSavedLogin());
  import_electron.ipcMain.handle("auth:save-login", async (_event, payload) => saveLoginPreference(payload));
  import_electron.ipcMain.handle("auth:clear-saved-login", async () => clearSavedLogin());
  import_electron.ipcMain.handle("auth:setup", async (_event, payload) => setupStore(userDataPath(), payload));
  import_electron.ipcMain.handle("auth:login", async (_event, payload) => login(userDataPath(), payload));
  import_electron.ipcMain.handle("customers:list", async () => listCustomers(userDataPath()));
  import_electron.ipcMain.handle("customers:create", async (_event, payload) => createCustomer(userDataPath(), payload));
  import_electron.ipcMain.handle("products:list", async () => listProducts(userDataPath()));
  import_electron.ipcMain.handle("products:create", async (_event, payload) => createProduct(userDataPath(), payload));
  import_electron.ipcMain.handle("accounts:list", async () => listAccountsReceivable(userDataPath()));
  import_electron.ipcMain.handle("accounts:receive", async (_event, payload) => receiveAccountPayment(userDataPath(), payload));
  import_electron.ipcMain.handle("service-orders:list", async () => listServiceOrders(userDataPath()));
  import_electron.ipcMain.handle("service-orders:save", async (_event, payload) => saveServiceOrder(userDataPath(), payload));
  import_electron.ipcMain.handle("checkout:methods", async () => getEnabledPaymentMethods());
  import_electron.ipcMain.handle("checkout:summarize", async (_event, payload) => summarizeCheckout(userDataPath(), payload));
  import_electron.ipcMain.handle("checkout:finalize", async (_event, payload) => finalizeSale(userDataPath(), payload));
  import_electron.ipcMain.handle("search:global", async (_event, query) => searchGlobal(userDataPath(), query));
  import_electron.ipcMain.handle("system:open-whatsapp", async (_event, payload) => {
    await import_electron.shell.openExternal(`https://wa.me/${payload.phone}?text=${encodeURIComponent(payload.message)}`);
    return true;
  });
  import_electron.ipcMain.handle("system:show-shortcuts", async () => {
    import_electron.dialog.showMessageBoxSync({
      type: "info",
      title: "Atalhos",
      message: "Atalhos principais",
      detail: [
        "Ctrl+K: Busca global",
        "F1: Dinheiro",
        "F2: PIX",
        "F3: Debito",
        "F4: Credito",
        "Alt+1..Alt+6: Garantias r\xE1pidas",
        "F8: Ajuda de atalhos"
      ].join("\n")
    });
  });
}
process.on("uncaughtException", (error) => {
  try {
    import_main.default.error(error);
  } catch {
  }
  showFatalError("Erro fatal", error.stack || error.message);
});
process.on("unhandledRejection", (reason) => {
  const message = reason instanceof Error ? reason.stack || reason.message : String(reason);
  try {
    import_main.default.error(message);
  } catch {
  }
  showFatalError("Erro ass\xEDncrono", message);
});
import_electron.app.whenReady().then(() => {
  import_electron.app.setAppUserModelId("com.a2tech.pdvdesktop");
  registerIpc();
  createWindow();
});
import_electron.app.on("window-all-closed", () => {
  if (process.platform !== "darwin") import_electron.app.quit();
});
import_electron.app.on("activate", () => {
  if (import_electron.BrowserWindow.getAllWindows().length === 0) createWindow();
});
