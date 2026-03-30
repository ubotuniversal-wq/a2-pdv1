import express from 'express';
import masterDb from '../config/masterDatabase.js';

const router = express.Router();

router.get('/status', (req, res) => {
  try {
    const maintenance = masterDb.prepare("SELECT setting_value FROM system_settings WHERE setting_key = 'maintenance_mode'").get();
    const announcement = masterDb.prepare("SELECT setting_value FROM system_settings WHERE setting_key = 'system_announcement'").get();
    const isMaintenanceMode = maintenance && maintenance.setting_value === 'true';

    res.json({
      maintenance: isMaintenanceMode,
      message: isMaintenanceMode ? (announcement?.setting_value || 'Sistema em manutenção') : null,
      status: isMaintenanceMode ? 'maintenance' : 'online'
    });
  } catch (e) {
    console.error('Erro ao verificar status:', e);
    res.json({ maintenance: false, status: 'online' });
  }
});

router.get('/notifications', (req, res) => {
  try {
    const notifications = masterDb.prepare(
      "SELECT id, title, message, type, created_at FROM system_notifications WHERE active = 1 ORDER BY created_at DESC LIMIT 10"
    ).all();
    res.json(notifications);
  } catch (e) {
    console.error('Erro ao buscar notificações:', e);
    res.json([]);
  }
});

router.post('/notifications/:id/dismiss', (req, res) => {
  res.json({ success: true });
});

export default router;
