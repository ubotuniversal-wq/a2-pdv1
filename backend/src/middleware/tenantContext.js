import { openTenantDb } from '../config/tenantManager.js';
import masterDb from '../config/masterDatabase.js';

/**
 * Middleware que abre o banco do tenant e injeta req.tenantDb.
 * IMPORTANTE: Aplicado globalmente em /api/, mas graceful quando
 * req.user não está definido (o authenticateToken nas rotas cuida disso).
 */
export const tenantContext = (req, res, next) => {
  // Se não há usuário autenticado ainda, seguir em frente
  // authenticateToken em cada rota vai barrar se necessário
  if (!req.user || !req.user.tenantId) {
    return next();
  }

  try {
    const tenantId = req.user.tenantId;

    // Buscar metadata do tenant no master db
    const tenant = masterDb.prepare('SELECT id, db_path, status FROM tenants WHERE id = ?').get(tenantId);
    if (!tenant) {
      return res.status(404).json({ error: 'Tenant não encontrado' });
    }

    // Abrir (ou retornar do cache) o banco do tenant
    const tenantDb = openTenantDb(tenantId, tenant.db_path !== 'admin' ? tenant.db_path : null);
    req.tenantDb = tenantDb;
    req.tenant = tenant;

    next();
  } catch (error) {
    console.error('Erro ao abrir banco do tenant:', error);
    return res.status(500).json({ error: 'Erro interno ao carregar dados da loja' });
  }
};

export default tenantContext;
