import jwt from 'jsonwebtoken';
import masterDb from '../config/masterDatabase.js';

export const checkMaintenanceMode = (req, res, next) => {
  try {
    const setting = masterDb.prepare(
      "SELECT setting_value FROM system_settings WHERE setting_key = 'maintenance_mode'"
    ).get();

    const isMaintenanceMode = setting && setting.setting_value === 'true';

    if (!isMaintenanceMode) return next();

    const fullPath = req.baseUrl + req.path;
    const publicPaths = ['/api/health', '/api/system', '/api/auth/login', '/api/auth/verify', '/api/auth/register'];

    if (publicPaths.some(p => fullPath.startsWith(p))) return next();

    // Permitir superadmin
    const authHeader = req.headers['authorization'];
    if (authHeader) {
      const token = authHeader.split(' ')[1];
      if (token) {
        try {
          const decoded = jwt.verify(token, process.env.JWT_SECRET);
          if (decoded && decoded.isSuperAdmin) return next();
        } catch (e) { /* ignorar */ }
      }
    }

    const announcement = masterDb.prepare(
      "SELECT setting_value FROM system_settings WHERE setting_key = 'system_announcement'"
    ).get();

    return res.status(503).json({
      error: 'Sistema em manutenção',
      maintenance: true,
      message: announcement?.setting_value || 'O sistema está temporariamente indisponível para manutenção.'
    });
  } catch (error) {
    console.error('Erro ao verificar modo de manutenção:', error);
    next();
  }
};

export default checkMaintenanceMode;
