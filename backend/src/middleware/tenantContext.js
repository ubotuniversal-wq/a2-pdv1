import { openTenantDb } from '../config/tenantManager.js';
import masterDb from '../config/masterDatabase.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Middleware que abre o banco do tenant e injeta req.tenantDb.
 */
export const tenantContext = (req, res, next) => {
  if (!req.user || !req.user.tenantId) {
    return res.status(401).json({ error: 'Não autenticado' });
  }

  try {
    const tenantId = req.user.tenantId;

    const tenant = masterDb.prepare('SELECT id, db_path, status FROM tenants WHERE id = ?').get(tenantId);
    if (!tenant) {
      return res.status(404).json({ error: 'Tenant não encontrado' });
    }

    // Resolver caminho do banco: aceita absoluto, relativo ou valores legacy
    let resolvedPath = null;
    const legacyValues = ['pending', 'setup', 'admin', null, undefined, ''];
    if (!legacyValues.includes(tenant.db_path)) {
      // db_path pode ser relativo (ex: 'tenants/tenant_1.db') ou absoluto
      resolvedPath = path.isAbsolute(tenant.db_path)
        ? tenant.db_path
        : path.join(__dirname, '../../database', tenant.db_path);
    }

    // Abrir (ou retornar do cache) o banco do tenant
    const tenantDb = openTenantDb(tenantId, resolvedPath);
    req.tenantDb = tenantDb;
    req.tenant = tenant;

    next();
  } catch (error) {
    console.error('Erro ao abrir banco do tenant:', error);
    return res.status(500).json({ error: 'Erro interno ao carregar dados da loja' });
  }
};

export default tenantContext;
