import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

dotenv.config();

import { initMasterDatabase } from './src/config/masterDatabase.js';
import { apiLimiter } from './src/middleware/rateLimiter.js';
import { checkMaintenanceMode } from './src/middleware/maintenanceMode.js';
import tenantContext from './src/middleware/tenantContext.js';
import { authenticateToken } from './src/middleware/auth.js';
import { startSubscriptionScheduler } from './src/jobs/subscriptionChecker.js';


// Importar rotas
import authRoutes from './src/routes/auth.js';
import usersRoutes from './src/routes/users.js';
import salesRoutes from './src/routes/sales.js';
import stockRoutes from './src/routes/stock.js';
import employeesRoutes from './src/routes/employees.js';
import financialRoutes from './src/routes/financial.js';
import analyticsRoutes from './src/routes/analytics.js';
import categoriesRoutes from './src/routes/categories.js';
import clientsRoutes from './src/routes/clients.js';
import uploadRoutes from './src/routes/upload.js';
import settingsRoutes from './src/routes/settings.js';
import adminRoutes from './src/routes/admin.js';
import suppliersRoutes from './src/routes/suppliers.js';
import machinesRoutes from './src/routes/machines.js';
import paymentMethodsRoutes from './src/routes/paymentMethods.js';
import billsRoutes from './src/routes/bills.js';
import serviceOrdersRoutes from './src/routes/serviceOrders.js';
import warrantiesRoutes from './src/routes/warranties.js';
import systemRoutes from './src/routes/system.js';
import devicesRoutes from './src/routes/devices.js';
import receivablesRoutes from './src/routes/receivables.js';
import subscriptionsRoutes from './src/routes/subscriptions.js';
import webhooksRoutes from './src/routes/webhooks.js';
import vitrineRoutes from './src/routes/vitrine.js';
import garantiaPublicaRoutes from './src/routes/garantiaPublica.js';
import fiscalRoutes from './src/routes/fiscal.js';
import tasksRoutes from './src/routes/tasks.js';
import servicesRoutes from './src/routes/services.js';
import loyaltyRoutes from './src/routes/loyalty.js';


const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ── Garantir que pastas necessárias existam (Railway/containers) ──
const dbDir = path.join(__dirname, 'database');
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(dbDir)) fs.mkdirSync(dbDir, { recursive: true });
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const app = express();
const PORT = process.env.PORT || 3001;

// Confiar em proxies (Nginx, Railway, etc.)
app.set('trust proxy', 1);

// Inicializar master database (SaaS) e s\u00f3 depois iniciar servidor
await initMasterDatabase();

// Iniciar job de verifica\u00e7\u00e3o de assinaturas (di\u00e1rio \u00e0s 02:00 BRT)
startSubscriptionScheduler();


// ── Middlewares globais ───────────────────────────────────────────
app.use(helmet());
app.use(cors({
  origin: (origin, callback) => {
    // Sem origin (ex: mobile, Postman, server-to-server) → sempre permite
    if (!origin) return callback(null, true);
    // Sempre permite Railway e localhost
    if (/\.railway\.app$/.test(origin)) return callback(null, true);
    if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return callback(null, true);
    // ALLOWED_ORIGIN adicional via variável de ambiente
    const allowed = process.env.ALLOWED_ORIGIN;
    if (!allowed) return callback(null, true); // Sem restrição em dev
    const allowedList = allowed.split(',').map(o => o.trim());
    if (allowedList.some(a => origin.startsWith(a))) return callback(null, true);
    return callback(null, false); // Bloqueia sem jogar erro (não gera 500)
  },
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Servir uploads estáticos
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ── Health check (antes de tudo) ─────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'A2-PDV SaaS Backend está rodando!', timestamp: new Date().toISOString() });
});

// ── Rate limiting ─────────────────────────────────────────────────
app.use('/api/', apiLimiter);

// ── Rotas públicas (sem manutenção, sem tenant) ───────────────────
app.use('/api/system', systemRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/webhooks', webhooksRoutes); // Webhooks de pagamento (sem auth)
app.use('/api/vitrine', vitrineRoutes);  // Vitrine pública (sem auth)
app.use('/api/garantia-publica', garantiaPublicaRoutes); // Garantia pública QR (sem auth)


// ── Modo manutenção ───────────────────────────────────────────────
app.use('/api/', checkMaintenanceMode);

// ── Tenant context: injeta req.tenantDb em todas as rotas autenticadas ──
// ORDEM: authenticateToken PRIMEIRO (define req.user), depois tenantContext (usa req.user)
app.use('/api/users', authenticateToken, tenantContext);
app.use('/api/sales', authenticateToken, tenantContext);
app.use('/api/stock', authenticateToken, tenantContext);
app.use('/api/employees', authenticateToken, tenantContext);
app.use('/api/financial', authenticateToken, tenantContext);
app.use('/api/analytics', authenticateToken, tenantContext);
app.use('/api/categories', authenticateToken, tenantContext);
app.use('/api/clients', authenticateToken, tenantContext);
app.use('/api/upload', authenticateToken, tenantContext);
app.use('/api/settings', authenticateToken, tenantContext);
app.use('/api/admin', authenticateToken); // Admin usa masterDb diretamente, sem tenantContext
app.use('/api/suppliers', authenticateToken, tenantContext);
app.use('/api/machines', authenticateToken, tenantContext);
app.use('/api/payment-methods', authenticateToken, tenantContext);
app.use('/api/bills', authenticateToken, tenantContext);
app.use('/api/service-orders', authenticateToken, tenantContext);
app.use('/api/warranties', authenticateToken, tenantContext);
app.use('/api/fiscal', authenticateToken, tenantContext);
app.use('/api/devices', authenticateToken, tenantContext);

app.use('/api/receivables', authenticateToken, tenantContext);
app.use('/api/subscriptions', authenticateToken, tenantContext);
app.use('/api/tasks', authenticateToken, tenantContext);
app.use('/api/services', authenticateToken, tenantContext);
app.use('/api/loyalty', authenticateToken, tenantContext);

// ── Rotas protegidas (auth+tenantContext já aplicados acima) ─────────────────────────────────────────────
app.use('/api/users', usersRoutes);
app.use('/api/sales', salesRoutes);
app.use('/api/stock', stockRoutes);
app.use('/api/employees', employeesRoutes);
app.use('/api/financial', financialRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/categories', categoriesRoutes);
app.use('/api/clients', clientsRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/suppliers', suppliersRoutes);
app.use('/api/machines', machinesRoutes);
app.use('/api/payment-methods', paymentMethodsRoutes);
app.use('/api/bills', billsRoutes);
app.use('/api/service-orders', serviceOrdersRoutes);
app.use('/api/warranties', warrantiesRoutes);
app.use('/api/fiscal', fiscalRoutes);
app.use('/api/devices', devicesRoutes);

app.use('/api/receivables', receivablesRoutes);
app.use('/api/subscriptions', subscriptionsRoutes);
app.use('/api/tasks', tasksRoutes);
app.use('/api/services', servicesRoutes);
app.use('/api/loyalty', loyaltyRoutes);

// ── Servir frontend React ─────────────────────────────────────────
app.use(express.static(path.join(__dirname, 'dist')));

// ── Tratamento de erros global ────────────────────────────────────
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    error: 'Erro interno do servidor',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// Fallback SPA (deve vir DEPOIS do error handler para não pegar erros)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

// ── Iniciar servidor ─────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`🚀 A2-PDV SaaS rodando na porta ${PORT}`);
  console.log(`📊 Ambiente: ${process.env.NODE_ENV}`);
  console.log(`🔗 Health check: http://localhost:${PORT}/api/health`);
});
