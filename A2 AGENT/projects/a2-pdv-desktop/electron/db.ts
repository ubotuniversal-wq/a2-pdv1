import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import Database from 'better-sqlite3';
import { z } from 'zod';
import type {
  AppStatus,
  CheckoutPayload,
  CheckoutQuote,
  Customer,
  LoginPayload,
  PaymentMethod,
  Product,
  QuickAction,
  SaleReceipt,
  SearchResult,
  ServiceOrder,
  ServiceOrderPayload,
  SetupPayload,
  StoreProfile,
  UserSession,
  WorkspaceData,
} from '../shared/types';

let dbInstance: Database.Database | null = null;

const paymentMethodFeeDefaults: Record<PaymentMethod, number> = {
  dinheiro: 0,
  pix: 0,
  debito: 1.89,
  credito: 4.39,
};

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

const serviceOrderSchema = z.object({
  customerName: z.string().min(2),
  deviceName: z.string().min(2),
  imei: z.string().optional().default(''),
  issueReported: z.string().min(2),
  diagnosis: z.string().optional().default(''),
  status: z.enum(['aberta', 'em andamento', 'concluida', 'entregue']),
  estimatedTotal: z.number().nonnegative(),
  warrantyUntil: z.string().nullable(),
});

function ensureDir(dirPath: string) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

export function openDatabase(userDataPath: string) {
  if (dbInstance) {
    return dbInstance;
  }

  const dataDir = path.join(userDataPath, 'data');
  ensureDir(dataDir);
  const dbPath = path.join(dataDir, 'a2-pdv-desktop.db');
  dbInstance = new Database(dbPath);
  dbInstance.pragma('journal_mode = WAL');
  dbInstance.pragma('foreign_keys = ON');
  initSchema(dbInstance);
  seedDefaults(dbInstance);
  return dbInstance;
}

function requireDb(userDataPath: string) {
  return openDatabase(userDataPath);
}

function initSchema(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS store_profile (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      store_name TEXT NOT NULL,
      owner_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      default_margin_pct REAL NOT NULL DEFAULT 12,
      default_warranty_days INTEGER NOT NULL DEFAULT 30,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'manager',
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      whatsapp TEXT NOT NULL DEFAULT '',
      search_blob TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      sku TEXT NOT NULL,
      barcode TEXT NOT NULL DEFAULT '',
      imei TEXT,
      category TEXT NOT NULL DEFAULT '',
      cost_price REAL NOT NULL DEFAULT 0,
      sale_price REAL NOT NULL DEFAULT 0,
      stock_qty INTEGER NOT NULL DEFAULT 0,
      default_warranty_days INTEGER NOT NULL DEFAULT 30,
      active INTEGER NOT NULL DEFAULT 1,
      search_blob TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_products_sku ON products(sku);
    CREATE INDEX IF NOT EXISTS idx_products_barcode ON products(barcode);
    CREATE INDEX IF NOT EXISTS idx_products_imei ON products(imei);

    CREATE TABLE IF NOT EXISTS service_orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      customer_name TEXT NOT NULL,
      device_name TEXT NOT NULL,
      imei TEXT NOT NULL DEFAULT '',
      issue_reported TEXT NOT NULL,
      diagnosis TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'aberta',
      estimated_total REAL NOT NULL DEFAULT 0,
      warranty_until TEXT,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      customer_name TEXT NOT NULL DEFAULT 'Consumidor final',
      subtotal REAL NOT NULL DEFAULT 0,
      discount_total REAL NOT NULL DEFAULT 0,
      fee_total REAL NOT NULL DEFAULT 0,
      grand_total REAL NOT NULL DEFAULT 0,
      net_total REAL NOT NULL DEFAULT 0,
      margin_value REAL NOT NULL DEFAULT 0,
      margin_pct REAL NOT NULL DEFAULT 0,
      warranty_days INTEGER NOT NULL DEFAULT 30,
      warranty_until TEXT,
      sync_status TEXT NOT NULL DEFAULT 'local',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS sale_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sale_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      product_name TEXT NOT NULL,
      imei TEXT,
      quantity INTEGER NOT NULL DEFAULT 1,
      unit_price REAL NOT NULL DEFAULT 0,
      cost_price REAL NOT NULL DEFAULT 0,
      line_total REAL NOT NULL DEFAULT 0,
      FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS sale_payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sale_id INTEGER NOT NULL,
      method TEXT NOT NULL,
      installments INTEGER NOT NULL DEFAULT 1,
      fee_pct REAL NOT NULL DEFAULT 0,
      gross_amount REAL NOT NULL DEFAULT 0,
      fee_amount REAL NOT NULL DEFAULT 0,
      net_amount REAL NOT NULL DEFAULT 0,
      FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS quick_actions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      code TEXT NOT NULL,
      label TEXT NOT NULL,
      icon TEXT NOT NULL,
      hotkey TEXT NOT NULL,
      position INTEGER NOT NULL,
      enabled INTEGER NOT NULL DEFAULT 1,
      UNIQUE(user_id, code),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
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
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);
}

function seedDefaults(db: Database.Database) {
  const productsCount = db.prepare('SELECT COUNT(*) AS total FROM products').get() as { total: number };
  if (productsCount.total === 0) {
    const insert = db.prepare(`
      INSERT INTO products (name, sku, barcode, imei, category, cost_price, sale_price, stock_qty, default_warranty_days, search_blob)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const samples = [
      ['Tela iPhone 11', 'IPH11-TELA', '7890000001111', null, 'Displays', 120, 220, 8, 90],
      ['Bateria Galaxy A12', 'A12-BAT', '7890000001112', null, 'Baterias', 35, 85, 15, 180],
      ['iPhone XR Seminovo', 'IPXR-001', '7890000001113', '351111111111111', 'Aparelhos', 900, 1350, 1, 365],
    ];

    for (const [name, sku, barcode, imei, category, costPrice, salePrice, stockQty, warrantyDays] of samples) {
      insert.run(
        name,
        sku,
        barcode,
        imei,
        category,
        costPrice,
        salePrice,
        stockQty,
        warrantyDays,
        `${name} ${sku} ${barcode} ${imei ?? ''} ${category}`.toLowerCase()
      );
    }
  }

  const customersCount = db.prepare('SELECT COUNT(*) AS total FROM customers').get() as { total: number };
  if (customersCount.total === 0) {
    const insert = db.prepare(`
      INSERT INTO customers (name, phone, email, whatsapp, search_blob)
      VALUES (?, ?, ?, ?, ?)
    `);
    const samples = [
      ['Marina Silva', '84999991111', 'marina@a2.local', '5584999991111'],
      ['Carlos Gomes', '84988882222', 'carlos@a2.local', '5584988882222'],
    ];

    for (const [name, phone, email, whatsapp] of samples) {
      insert.run(name, phone, email, whatsapp, `${name} ${phone} ${email} ${whatsapp}`.toLowerCase());
    }
  }
}

function seedQuickActions(db: Database.Database, userId: number) {
  const existing = db.prepare('SELECT COUNT(*) AS total FROM quick_actions WHERE user_id = ?').get(userId) as { total: number };
  if (existing.total > 0) {
    return;
  }

  const insert = db.prepare(`
    INSERT INTO quick_actions (user_id, code, label, icon, hotkey, position, enabled)
    VALUES (?, ?, ?, ?, ?, ?, 1)
  `);

  const items = [
    ['sangria', 'Sangria', 'ArrowDownCircle', 'Alt+S', 1],
    ['reforco', 'Reforco', 'ArrowUpCircle', 'Alt+R', 2],
    ['consulta-preco', 'Preco', 'Search', 'Alt+P', 3],
    ['whatsapp', 'WhatsApp', 'MessageCircle', 'Alt+W', 4],
  ];

  for (const [code, label, icon, hotkey, position] of items) {
    insert.run(userId, code, label, icon, hotkey, position);
  }
}

function mapStoreProfile(row: any): StoreProfile {
  return {
    storeName: row.store_name,
    ownerName: row.owner_name,
    email: row.email,
    phone: row.phone,
    defaultMarginPct: Number(row.default_margin_pct),
    defaultWarrantyDays: Number(row.default_warranty_days),
  };
}

function nextCode(db: Database.Database, prefix: 'VD' | 'OS', table: 'sales' | 'service_orders') {
  const row = db.prepare(`SELECT code FROM ${table} ORDER BY id DESC LIMIT 1`).get() as { code?: string } | undefined;
  const last = row?.code ? Number(String(row.code).split('-')[1]) : 0;
  return `${prefix}-${String(last + 1).padStart(5, '0')}`;
}

export function getAppStatus(userDataPath: string): AppStatus {
  const db = requireDb(userDataPath);
  const profile = db.prepare('SELECT * FROM store_profile WHERE id = 1').get();
  return {
    setupComplete: Boolean(profile),
    online: false,
    syncStatus: 'offline',
    store: profile ? mapStoreProfile(profile) : null,
  };
}

export function setupStore(userDataPath: string, payload: SetupPayload) {
  const parsed = setupSchema.parse(payload);
  const db = requireDb(userDataPath);
  const existing = db.prepare('SELECT id FROM store_profile WHERE id = 1').get();
  if (existing) {
    throw new Error('Esta instalacao ja foi configurada.');
  }

  db.transaction(() => {
    db.prepare(`
      INSERT INTO store_profile (id, store_name, owner_name, email, phone)
      VALUES (1, ?, ?, ?, ?)
    `).run(parsed.storeName, parsed.ownerName, parsed.email, parsed.phone);

    const hash = bcrypt.hashSync(parsed.password, 10);
    const result = db.prepare(`
      INSERT INTO users (name, email, password_hash, role)
      VALUES (?, ?, ?, 'manager')
    `).run(parsed.ownerName, parsed.email, hash);

    seedQuickActions(db, Number(result.lastInsertRowid));
  })();

  return getAppStatus(userDataPath);
}

export function login(userDataPath: string, payload: LoginPayload): UserSession {
  const parsed = loginSchema.parse(payload);
  const db = requireDb(userDataPath);
  const user = db.prepare('SELECT * FROM users WHERE email = ? AND active = 1').get(parsed.email) as any;

  if (!user || !bcrypt.compareSync(parsed.password, user.password_hash)) {
    throw new Error('Email ou senha invalidos.');
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

export function getDashboard(userDataPath: string) {
  const db = requireDb(userDataPath);
  const grossSales = (db.prepare('SELECT COALESCE(SUM(grand_total), 0) AS total FROM sales').get() as { total: number }).total;
  const openOrders = (db.prepare(`SELECT COUNT(*) AS total FROM service_orders WHERE status IN ('aberta', 'em andamento')`).get() as { total: number }).total;
  const lowStockCount = (db.prepare('SELECT COUNT(*) AS total FROM products WHERE stock_qty <= 3').get() as { total: number }).total;
  const averageTicket = (db.prepare('SELECT COALESCE(AVG(grand_total), 0) AS avg FROM sales').get() as { avg: number }).avg;

  return {
    grossSales: Number(grossSales),
    openOrders,
    lowStockCount,
    averageTicket: Number(averageTicket),
  };
}

export function listProducts(userDataPath: string): Product[] {
  const db = requireDb(userDataPath);
  return db.prepare(`
    SELECT id, name, sku, barcode, imei, category,
           cost_price AS costPrice,
           sale_price AS salePrice,
           stock_qty AS stockQty,
           default_warranty_days AS defaultWarrantyDays
    FROM products
    WHERE active = 1
    ORDER BY name
  `).all() as Product[];
}

export function listCustomers(userDataPath: string): Customer[] {
  const db = requireDb(userDataPath);
  return db.prepare(`
    SELECT id, name, phone, email, whatsapp
    FROM customers
    ORDER BY name
  `).all() as Customer[];
}

export function listServiceOrders(userDataPath: string): ServiceOrder[] {
  const db = requireDb(userDataPath);
  return db.prepare(`
    SELECT id,
           code,
           customer_name AS customerName,
           device_name AS deviceName,
           imei,
           issue_reported AS issueReported,
           diagnosis,
           status,
           estimated_total AS estimatedTotal,
           warranty_until AS warrantyUntil,
           updated_at AS updatedAt
    FROM service_orders
    ORDER BY datetime(updated_at) DESC
  `).all() as ServiceOrder[];
}

export function listQuickActions(userDataPath: string, userId: number): QuickAction[] {
  const db = requireDb(userDataPath);
  return db.prepare(`
    SELECT id, code, label, icon, hotkey, position, enabled
    FROM quick_actions
    WHERE user_id = ?
    ORDER BY position ASC
  `).all(userId) as QuickAction[];
}

export function quoteCheckout(userDataPath: string, payload: CheckoutPayload): CheckoutQuote {
  const db = requireDb(userDataPath);
  const store = db.prepare('SELECT default_margin_pct FROM store_profile WHERE id = 1').get() as { default_margin_pct: number } | undefined;

  const items = payload.items.map((item) => {
    const product = db.prepare('SELECT id, name, cost_price, sale_price, stock_qty FROM products WHERE id = ?').get(item.productId) as any;
    if (!product) {
      throw new Error('Produto nao encontrado.');
    }
    if (product.stock_qty < item.quantity) {
      throw new Error(`Estoque insuficiente para ${product.name}.`);
    }
    return { ...product, quantity: item.quantity };
  });

  const subtotal = items.reduce((sum, item) => sum + Number(item.sale_price) * item.quantity, 0);
  const feeTotal = payload.payments.reduce((sum, payment) => {
    const feePct = payment.feePct || paymentMethodFeeDefaults[payment.method];
    return sum + (payment.grossAmount * feePct) / 100;
  }, 0);
  const grandTotal = subtotal - payload.discountTotal;
  const netTotal = grandTotal - feeTotal;
  const costTotal = items.reduce((sum, item) => sum + Number(item.cost_price) * item.quantity, 0);
  const marginValue = netTotal - costTotal;
  const marginPct = grandTotal > 0 ? (marginValue / grandTotal) * 100 : 0;

  return {
    subtotal,
    feeTotal,
    grandTotal,
    netTotal,
    marginValue,
    marginPct,
    belowMargin: marginPct < Number(store?.default_margin_pct ?? 12),
  };
}

export function checkoutOneClick(userDataPath: string, payload: CheckoutPayload): SaleReceipt {
  const db = requireDb(userDataPath);
  const quote = quoteCheckout(userDataPath, payload);
  const paymentTotal = payload.payments.reduce((sum, payment) => sum + payment.grossAmount, 0);
  if (Math.abs(paymentTotal - quote.grandTotal) > 0.01) {
    throw new Error('Total de pagamentos deve ser igual ao total da venda.');
  }

  const warrantyUntil = payload.warrantyDays > 0
    ? new Date(Date.now() + payload.warrantyDays * 24 * 60 * 60 * 1000).toISOString()
    : null;

  return db.transaction(() => {
    const saleCode = nextCode(db, 'VD', 'sales');
    const saleResult = db.prepare(`
      INSERT INTO sales (code, customer_name, subtotal, discount_total, fee_total, grand_total, net_total, margin_value, margin_pct, warranty_days, warranty_until)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      saleCode,
      payload.customerName || 'Consumidor final',
      quote.subtotal,
      payload.discountTotal,
      quote.feeTotal,
      quote.grandTotal,
      quote.netTotal,
      quote.marginValue,
      quote.marginPct,
      payload.warrantyDays,
      warrantyUntil
    );

    const saleId = Number(saleResult.lastInsertRowid);
    const insertItem = db.prepare(`
      INSERT INTO sale_items (sale_id, product_id, product_name, imei, quantity, unit_price, cost_price, line_total)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertPayment = db.prepare(`
      INSERT INTO sale_payments (sale_id, method, installments, fee_pct, gross_amount, fee_amount, net_amount)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const updateStock = db.prepare('UPDATE products SET stock_qty = stock_qty - ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?');
    const enqueue = db.prepare(`
      INSERT INTO sync_queue (entity_type, entity_id, operation, payload_json, priority)
      VALUES ('sale', ?, 'create', ?, 1)
    `);

    for (const item of payload.items) {
      const product = db.prepare('SELECT * FROM products WHERE id = ?').get(item.productId) as any;
      const duplicateSale = product.imei
        ? db.prepare(`
            SELECT si.id
            FROM sale_items si
            JOIN sales s ON s.id = si.sale_id
            WHERE si.imei = ?
            LIMIT 1
          `).get(product.imei)
        : null;

      if (duplicateSale) {
        throw new Error(`IMEI ${product.imei} ja registrado em outra venda.`);
      }

      insertItem.run(
        saleId,
        product.id,
        product.name,
        product.imei,
        item.quantity,
        product.sale_price,
        product.cost_price,
        product.sale_price * item.quantity
      );
      updateStock.run(item.quantity, product.id);
    }

    for (const payment of payload.payments) {
      const feePct = payment.feePct || paymentMethodFeeDefaults[payment.method];
      const feeAmount = (payment.grossAmount * feePct) / 100;
      insertPayment.run(
        saleId,
        payment.method,
        payment.installments,
        feePct,
        payment.grossAmount,
        feeAmount,
        payment.grossAmount - feeAmount
      );
    }

    enqueue.run(saleId, JSON.stringify(payload));

    return {
      saleCode,
      total: quote.grandTotal,
      warrantyUntil,
    };
  })();
}

export function saveServiceOrder(userDataPath: string, payload: ServiceOrderPayload) {
  const parsed = serviceOrderSchema.parse(payload);
  const db = requireDb(userDataPath);
  db.prepare(`
    INSERT INTO service_orders (code, customer_name, device_name, imei, issue_reported, diagnosis, status, estimated_total, warranty_until)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    nextCode(db, 'OS', 'service_orders'),
    parsed.customerName,
    parsed.deviceName,
    parsed.imei,
    parsed.issueReported,
    parsed.diagnosis,
    parsed.status,
    parsed.estimatedTotal,
    parsed.warrantyUntil
  );

  return listServiceOrders(userDataPath);
}

export function searchGlobal(userDataPath: string, query: string): SearchResult[] {
  const db = requireDb(userDataPath);
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [];

  const functions: SearchResult[] = [
    { id: 'fn-checkout', category: 'funcoes', title: 'Checkout de Um Clique', subtitle: 'Fechar venda com split payment', target: 'checkout' },
    { id: 'fn-orders', category: 'funcoes', title: 'Ordens de Serviço', subtitle: 'Módulo de oficina e garantia', target: 'orders' },
    { id: 'fn-settings', category: 'funcoes', title: 'Configurações', subtitle: 'Taxas, garantia e atalhos', target: 'settings' },
  ].filter((item) => `${item.title} ${item.subtitle}`.toLowerCase().includes(normalized));

  const products = db.prepare(`
    SELECT id, name, category, imei
    FROM products
    WHERE search_blob LIKE ?
    ORDER BY name
    LIMIT 8
  `).all(`%${normalized}%`) as any[];

  const customers = db.prepare(`
    SELECT id, name, whatsapp
    FROM customers
    WHERE search_blob LIKE ?
    ORDER BY name
    LIMIT 8
  `).all(`%${normalized}%`) as any[];

  return [
    ...functions,
    ...products.map((item) => ({
      id: `product-${item.id}`,
      category: item.imei ? 'imei' : 'produtos',
      title: item.name,
      subtitle: item.imei ? `IMEI ${item.imei}` : item.category,
      target: 'checkout',
    })),
    ...customers.map((item) => ({
      id: `customer-${item.id}`,
      category: 'clientes' as const,
      title: item.name,
      subtitle: item.whatsapp || 'Cliente',
      target: 'customers',
    })),
  ];
}

export function getWorkspaceData(userDataPath: string, session: UserSession): WorkspaceData {
  return {
    status: getAppStatus(userDataPath),
    session,
    dashboard: getDashboard(userDataPath),
    products: listProducts(userDataPath),
    customers: listCustomers(userDataPath),
    serviceOrders: listServiceOrders(userDataPath),
    quickActions: listQuickActions(userDataPath, session.id),
  };
}
