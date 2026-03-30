import express from 'express';
import masterDb from '../config/masterDatabase.js';
import { authenticateToken } from '../middleware/auth.js';
import { isAdmin } from '../middleware/adminAuth.js';

const router = express.Router();

// ── Estatísticas gerais do SaaS ───────────────────────────────────
router.get('/system-stats', authenticateToken, isAdmin, (req, res) => {
  try {
    const totalTenants = masterDb.prepare("SELECT COUNT(*) as total FROM tenants WHERE db_path != 'admin' AND email != ?").get(process.env.ADMIN_EMAIL || 'admin@a2pdv.com').total;
    const activeTenants = masterDb.prepare("SELECT COUNT(*) as total FROM tenants WHERE status = 'ativo' AND db_path != 'admin'").get().total;
    const trialTenants = masterDb.prepare("SELECT COUNT(*) as total FROM tenants WHERE status = 'trial'").get().total;
    const blockedTenants = masterDb.prepare("SELECT COUNT(*) as total FROM tenants WHERE status IN ('bloqueado','cancelado')").get().total;
    const totalRevenue = masterDb.prepare("SELECT COALESCE(SUM(valor),0) as total FROM pagamentos WHERE status = 'aprovado'").get().total;
    const recentTenants = masterDb.prepare("SELECT id,nome_loja,email,status,created_at,trial_ends_at FROM tenants WHERE db_path != 'admin' ORDER BY created_at DESC LIMIT 10").all();

    // Receita por mês
    const revenueByMonth = masterDb.prepare(`
      SELECT 
        strftime('%Y-%m', pagou_em) as month,
        COUNT(*) as total_vendas,
        SUM(valor) as receita
      FROM pagamentos 
      WHERE status = 'aprovado' AND pagou_em IS NOT NULL
      GROUP BY strftime('%Y-%m', pagou_em)
      ORDER BY month DESC
      LIMIT 12
    `).all();

    res.json({ 
      totalTenants, activeTenants, trialTenants, blockedTenants, 
      totalRevenue, recentTenants, revenueByMonth,
      // compatibilidade com campos antigos do frontend
      totalProducts: 0,
      totalSales: 0,
      mostActiveUsers: [],
    });
  } catch (e) {
    console.error('Erro ao buscar stats:', e);
    res.status(500).json({ error: 'Erro ao buscar estatísticas' });
  }
});

// ── Listar todos os tenants ───────────────────────────────────────
router.get('/tenants', authenticateToken, isAdmin, (req, res) => {
  try {
    const { status, search, page = 1, limit = 100 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@a2pdv.com';

    let q = "SELECT id, nome_loja as nome, email, telefone, cnpj, status as status_pagamento, trial_ends_at, created_at FROM tenants WHERE email != ?";
    const p = [adminEmail];

    if (status) { q += ' AND status = ?'; p.push(status); }
    if (search) { q += ' AND (nome_loja LIKE ? OR email LIKE ?)'; const s = `%${search}%`; p.push(s, s); }

    q += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    p.push(parseInt(limit), offset);

    const tenants = masterDb.prepare(q).all(...p);
    res.json(tenants);
  } catch (e) {
    console.error('Erro ao listar tenants:', e);
    res.status(500).json({ error: 'Erro ao listar tenants' });
  }
});

// ── Alterar status de tenant ──────────────────────────────────────
router.put('/tenants/:id/status', authenticateToken, isAdmin, (req, res) => {
  try {
    const { new_status, motivo } = req.body;
    const validStatuses = ['trial', 'ativo', 'bloqueado', 'cancelado'];
    if (!validStatuses.includes(new_status)) {
      return res.status(400).json({ error: 'Status inválido. Use: trial, ativo, bloqueado, cancelado' });
    }

    const tenant = masterDb.prepare('SELECT id FROM tenants WHERE id = ?').get(req.params.id);
    if (!tenant) return res.status(404).json({ error: 'Tenant não encontrado' });

    masterDb.prepare('UPDATE tenants SET status = ? WHERE id = ?').run(new_status, req.params.id);
    masterDb.prepare("INSERT INTO admin_logs (acao, descricao, tenant_id) VALUES (?, ?, ?)").run(
      'STATUS_CHANGE', `Status alterado para ${new_status}. ${motivo || ''}`, req.params.id
    );

    res.json({ message: `Status alterado para ${new_status}` });
  } catch (e) {
    console.error('Erro ao alterar status:', e);
    res.status(500).json({ error: 'Erro ao alterar status do tenant' });
  }
});

// ── Rota PUT genérica para atualizar tenant (compatibilidade frontend) ─
router.put('/tenants/:id', authenticateToken, isAdmin, (req, res) => {
  try {
    const { status_pagamento, nome, telefone } = req.body;
    const tenant = masterDb.prepare('SELECT id FROM tenants WHERE id = ?').get(req.params.id);
    if (!tenant) return res.status(404).json({ error: 'Tenant não encontrado' });

    // Mapear status_pagamento para status interno
    const statusMap = {
      'Pago': 'ativo',
      'Trial': 'trial',
      'Teste': 'trial',
      'Pendente': 'bloqueado',
      'Cancelado': 'cancelado',
    };

    if (status_pagamento && statusMap[status_pagamento]) {
      masterDb.prepare('UPDATE tenants SET status = ? WHERE id = ?').run(statusMap[status_pagamento], req.params.id);
    }
    if (nome) masterDb.prepare('UPDATE tenants SET nome_loja = ? WHERE id = ?').run(nome, req.params.id);
    if (telefone) masterDb.prepare('UPDATE tenants SET telefone = ? WHERE id = ?').run(telefone, req.params.id);

    res.json({ message: 'Tenant atualizado com sucesso' });
  } catch (e) {
    console.error('Erro ao atualizar tenant:', e);
    res.status(500).json({ error: 'Erro ao atualizar tenant' });
  }
});

// ── Deletar tenant ────────────────────────────────────────────────
router.delete('/tenants/:id', authenticateToken, isAdmin, (req, res) => {
  try {
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@a2pdv.com';
    const tenant = masterDb.prepare('SELECT id, email FROM tenants WHERE id = ?').get(req.params.id);
    if (!tenant) return res.status(404).json({ error: 'Tenant não encontrado' });
    if (tenant.email === adminEmail) return res.status(403).json({ error: 'Não é possível remover o administrador' });

    masterDb.prepare("INSERT INTO admin_logs (acao, descricao, tenant_id) VALUES ('DELETE_TENANT', ?, ?)").run(`Tenant removido`, req.params.id);
    masterDb.prepare('DELETE FROM assinaturas WHERE tenant_id = ?').run(req.params.id);
    masterDb.prepare('DELETE FROM pagamentos WHERE tenant_id = ?').run(req.params.id);
    masterDb.prepare('DELETE FROM tenants WHERE id = ?').run(req.params.id);

    res.json({ message: 'Tenant removido com sucesso' });
  } catch (e) {
    console.error('Erro ao deletar tenant:', e);
    res.status(500).json({ error: 'Erro ao remover tenant' });
  }
});

// ── Atualização em massa de status ────────────────────────────────
router.put('/tenants/bulk-status', authenticateToken, isAdmin, (req, res) => {
  try {
    const { tenant_ids, new_status } = req.body;
    if (!tenant_ids || !Array.isArray(tenant_ids) || !new_status) {
      return res.status(400).json({ error: 'tenant_ids e new_status são obrigatórios' });
    }

    const statusMap = {
      'Pago': 'ativo',
      'Trial': 'trial',
      'Pendente': 'bloqueado',
      'Cancelado': 'cancelado',
      'ativo': 'ativo',
      'trial': 'trial',
      'bloqueado': 'bloqueado',
      'cancelado': 'cancelado',
    };

    const mappedStatus = statusMap[new_status] || new_status;
    const update = masterDb.prepare('UPDATE tenants SET status = ? WHERE id = ?');
    const updateMany = masterDb.transaction((ids) => {
      ids.forEach(id => update.run(mappedStatus, id));
    });
    updateMany(tenant_ids);
    res.json({ message: `${tenant_ids.length} tenants atualizados para ${mappedStatus}` });
  } catch (e) {
    console.error('Erro ao atualizar em massa:', e);
    res.status(500).json({ error: 'Erro ao atualizar status em massa' });
  }
});

// ── Configurações do SaaS ─────────────────────────────────────────
router.get('/settings', authenticateToken, isAdmin, (req, res) => {
  try {
    const settings = masterDb.prepare('SELECT setting_key, setting_value FROM system_settings').all();
    const config = masterDb.prepare('SELECT chave, valor FROM saas_config').all();
    const settingsObj = {};
    settings.forEach(s => { settingsObj[s.setting_key] = s.setting_value; });
    config.forEach(c => { settingsObj[c.chave] = c.valor; });
    res.json(settingsObj);
  } catch (e) {
    console.error('Erro ao buscar configurações:', e);
    res.status(500).json({ error: 'Erro ao buscar configurações' });
  }
});

router.put('/settings', authenticateToken, isAdmin, (req, res) => {
  try {
    const { maintenance_mode, system_announcement, trial_period_days,
            preco_mensal, preco_trimestral, preco_semestral, preco_anual,
            default_price_monthly, default_price_yearly,
            mp_access_token, mp_webhook_secret, webhook_url } = req.body;

    const updateSetting = masterDb.prepare('UPDATE system_settings SET setting_value = ?, updated_at = CURRENT_TIMESTAMP WHERE setting_key = ?');
    const updateConfig = masterDb.prepare('INSERT OR REPLACE INTO saas_config (chave, valor) VALUES (?, ?)');

    if (maintenance_mode !== undefined) updateSetting.run(String(maintenance_mode), 'maintenance_mode');
    if (system_announcement !== undefined) updateSetting.run(system_announcement, 'system_announcement');
    if (trial_period_days !== undefined) {
      updateSetting.run(String(trial_period_days), 'trial_period_days');
      updateConfig.run('trial_days', String(trial_period_days));
    }
    if (default_price_monthly !== undefined) {
      updateSetting.run(String(default_price_monthly), 'default_price_monthly');
      updateConfig.run('preco_mensal', String(default_price_monthly));
    }
    if (default_price_yearly !== undefined) {
      updateSetting.run(String(default_price_yearly), 'default_price_yearly');
      updateConfig.run('preco_anual', String(default_price_yearly));
    }
    if (preco_mensal !== undefined) updateConfig.run('preco_mensal', String(preco_mensal));
    if (preco_trimestral !== undefined) updateConfig.run('preco_trimestral', String(preco_trimestral));
    if (preco_semestral !== undefined) updateConfig.run('preco_semestral', String(preco_semestral));
    if (preco_anual !== undefined) updateConfig.run('preco_anual', String(preco_anual));

    // ── Mercado Pago ──────────────────────────────────────────────
    if (mp_access_token !== undefined) updateConfig.run('mp_access_token', String(mp_access_token));
    if (mp_webhook_secret !== undefined) updateConfig.run('mp_webhook_secret', String(mp_webhook_secret));
    if (webhook_url !== undefined) {
      updateConfig.run('webhook_url', String(webhook_url));
      // Also update the env-level variable for the current process
      process.env.WEBHOOK_URL = webhook_url;
    }

    masterDb.prepare("INSERT INTO admin_logs (acao, descricao) VALUES ('SETTINGS_UPDATE', 'Configurações do sistema atualizadas')").run();
    res.json({ message: 'Configurações atualizadas com sucesso' });
  } catch (e) {
    console.error('Erro ao atualizar configurações:', e);
    res.status(500).json({ error: 'Erro ao atualizar configurações' });
  }
});

// ── Testar conexão com Mercado Pago ───────────────────────────────
router.get('/mp-test', authenticateToken, isAdmin, async (req, res) => {
  try {
    const accessToken = masterDb.prepare(
      "SELECT valor FROM saas_config WHERE chave = 'mp_access_token'"
    ).get()?.valor;

    if (!accessToken || accessToken.trim() === '') {
      return res.json({ configured: false, message: 'Token do Mercado Pago não configurado.' });
    }

    // Chamar a API do MP para validar o token (listar payment methods)
    const response = await fetch('https://api.mercadopago.com/v1/payment_methods', {
      headers: { 'Authorization': `Bearer ${accessToken}` }
    });

    if (response.ok) {
      return res.json({ configured: true, message: 'Conexão com Mercado Pago estabelecida com sucesso! ✅' });
    } else {
      const err = await response.json().catch(() => ({}));
      return res.json({ configured: false, message: `Token inválido ou sem permissão: ${err.message || response.statusText}` });
    }
  } catch (e) {
    console.error('Erro ao testar MP:', e);
    res.status(500).json({ configured: false, message: 'Erro ao testar conexão: ' + e.message });
  }
});

// ── Logs de atividade ─────────────────────────────────────────────
router.get('/activity-logs', authenticateToken, isAdmin, (req, res) => {
  try {
    const { start_date, end_date, action_type, limit = 50 } = req.query;
    let q = `
      SELECT al.*, t.nome_loja as usuario_nome, t.email as usuario_email 
      FROM activity_logs al
      LEFT JOIN tenants t ON al.tenant_id = t.id
      WHERE 1=1
    `;
    const p = [];

    if (start_date) { q += ' AND date(al.created_at) >= date(?)'; p.push(start_date); }
    if (end_date)   { q += ' AND date(al.created_at) <= date(?)'; p.push(end_date); }
    if (action_type){ q += ' AND al.action_type = ?';              p.push(action_type); }

    q += ' ORDER BY al.created_at DESC LIMIT ?';
    p.push(parseInt(limit));

    res.json(masterDb.prepare(q).all(...p));
  } catch (e) {
    console.error('Erro ao buscar logs:', e);
    res.status(500).json({ error: 'Erro ao buscar logs' });
  }
});

// ── Logins Recentes (baseado em activity_logs) ────────────────────
router.get('/recent-logins', authenticateToken, isAdmin, (req, res) => {
  try {
    const logs = masterDb.prepare(`
      SELECT al.*, t.nome_loja as usuario_nome, t.email as usuario_email
      FROM activity_logs al
      LEFT JOIN tenants t ON al.tenant_id = t.id
      WHERE al.action_type = 'LOGIN'
      ORDER BY al.created_at DESC
      LIMIT 30
    `).all();
    res.json(logs);
  } catch (e) {
    console.error('Erro ao buscar logins recentes:', e);
    res.status(500).json({ error: 'Erro ao buscar logins recentes' });
  }
});

// ── Registros Recentes ────────────────────────────────────────────
router.get('/recent-registrations', authenticateToken, isAdmin, (req, res) => {
  try {
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@a2pdv.com';
    const tenants = masterDb.prepare(`
      SELECT id, nome_loja as nome, email, status as status_pagamento, created_at
      FROM tenants
      WHERE email != ?
      ORDER BY created_at DESC
      LIMIT 20
    `).all(adminEmail);

    // Mapear status interno para status de exibição
    const statusDisplayMap = {
      'ativo': 'Pago',
      'trial': 'Trial',
      'bloqueado': 'Pendente',
      'cancelado': 'Cancelado',
    };

    const result = tenants.map(t => ({
      ...t,
      status_pagamento: statusDisplayMap[t.status_pagamento] || t.status_pagamento,
    }));

    res.json(result);
  } catch (e) {
    console.error('Erro ao buscar registros recentes:', e);
    res.status(500).json({ error: 'Erro ao buscar registros recentes' });
  }
});

// ── Assinaturas ───────────────────────────────────────────────────
router.get('/subscriptions', authenticateToken, isAdmin, (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    let q = 'SELECT a.*, t.nome_loja, t.email FROM assinaturas a JOIN tenants t ON a.tenant_id = t.id WHERE 1=1';
    const p = [];
    if (status) { q += ' AND a.status = ?'; p.push(status); }
    q += ' ORDER BY a.created_at DESC LIMIT ? OFFSET ?';
    p.push(parseInt(limit), offset);
    res.json(masterDb.prepare(q).all(...p));
  } catch (e) {
    res.status(500).json({ error: 'Erro ao buscar assinaturas' });
  }
});

// ── Notificações ──────────────────────────────────────────────────
router.get('/notifications', authenticateToken, (req, res) => {
  try {
    res.json(masterDb.prepare("SELECT * FROM system_notifications WHERE active = 1 ORDER BY created_at DESC LIMIT 10").all());
  } catch (e) {
    res.status(500).json({ error: 'Erro ao buscar notificações' });
  }
});

router.get('/notifications/all', authenticateToken, isAdmin, (req, res) => {
  try {
    res.json(masterDb.prepare("SELECT * FROM system_notifications ORDER BY created_at DESC").all());
  } catch (e) {
    res.status(500).json({ error: 'Erro ao buscar notificações' });
  }
});

router.post('/notifications/broadcast', authenticateToken, isAdmin, (req, res) => {
  try {
    const { title, message, type = 'info' } = req.body;
    if (!title || !message) return res.status(400).json({ error: 'Título e mensagem são obrigatórios' });
    masterDb.prepare('INSERT INTO system_notifications (title, message, type) VALUES (?, ?, ?)').run(title, message, type);
    res.json({ message: 'Notificação enviada' });
  } catch (e) {
    res.status(500).json({ error: 'Erro ao enviar notificação' });
  }
});

router.delete('/notifications/:id', authenticateToken, isAdmin, (req, res) => {
  try {
    masterDb.prepare('DELETE FROM system_notifications WHERE id = ?').run(req.params.id);
    res.json({ message: 'Notificação removida' });
  } catch (e) {
    res.status(500).json({ error: 'Erro ao remover notificação' });
  }
});

// ── Exportar lista de tenants (CSV) ───────────────────────────────
router.get('/export/users', authenticateToken, isAdmin, (req, res) => {
  try {
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@a2pdv.com';
    const tenants = masterDb.prepare(`
      SELECT nome_loja, email, telefone, cnpj, status, created_at, trial_ends_at
      FROM tenants WHERE email != ?
      ORDER BY created_at DESC
    `).all(adminEmail);

    const statusMap = { ativo: 'Pago', trial: 'Trial', bloqueado: 'Pendente', cancelado: 'Cancelado' };

    const headers = ['Nome da Loja', 'Email', 'Telefone', 'CNPJ', 'Status', 'Cadastro', 'Trial até'];
    const rows = tenants.map(t => [
      `"${t.nome_loja || ''}"`,
      `"${t.email || ''}"`,
      `"${t.telefone || ''}"`,
      `"${t.cnpj || ''}"`,
      `"${statusMap[t.status] || t.status}"`,
      `"${t.created_at ? new Date(t.created_at).toLocaleDateString('pt-BR') : ''}"`,
      `"${t.trial_ends_at ? new Date(t.trial_ends_at).toLocaleDateString('pt-BR') : ''}"`,
    ]);

    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="usuarios.csv"');
    res.send('\uFEFF' + csv); // BOM para Excel
  } catch (e) {
    console.error('Erro ao exportar tenants:', e);
    res.status(500).json({ error: 'Erro ao exportar tenants' });
  }
});

// ── Exportar receitas (CSV) ───────────────────────────────────────
router.get('/export/revenue', authenticateToken, isAdmin, (req, res) => {
  try {
    const { start_date, end_date } = req.query;
    let q = `
      SELECT p.id, t.nome_loja, t.email, p.valor, p.metodo, p.status, p.pagou_em, p.created_at
      FROM pagamentos p
      JOIN tenants t ON p.tenant_id = t.id
      WHERE p.status = 'aprovado'
    `;
    const params = [];
    if (start_date) { q += ' AND date(p.pagou_em) >= date(?)'; params.push(start_date); }
    if (end_date)   { q += ' AND date(p.pagou_em) <= date(?)'; params.push(end_date); }
    q += ' ORDER BY p.pagou_em DESC';

    const payments = masterDb.prepare(q).all(...params);
    const headers = ['ID', 'Loja', 'Email', 'Valor', 'Método', 'Status', 'Pago em'];
    const rows = payments.map(p => [
      p.id,
      `"${p.nome_loja || ''}"`,
      `"${p.email || ''}"`,
      (p.valor || 0).toFixed(2).replace('.', ','),
      `"${p.metodo || ''}"`,
      `"${p.status || ''}"`,
      `"${p.pagou_em ? new Date(p.pagou_em).toLocaleString('pt-BR') : ''}"`,
    ]);

    const csv = [headers.join(';'), ...rows.map(r => r.join(';'))].join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="relatorio-receitas.csv"');
    res.send('\uFEFF' + csv);
  } catch (e) {
    console.error('Erro ao exportar receitas:', e);
    res.status(500).json({ error: 'Erro ao exportar receitas' });
  }
});

// ── Limpar cache ──────────────────────────────────────────────────
router.post('/clear-cache', authenticateToken, isAdmin, (req, res) => {
  try {
    // Limpar WAL checkpoint do banco
    masterDb.pragma('wal_checkpoint(TRUNCATE)');
    masterDb.prepare("INSERT INTO admin_logs (acao, descricao) VALUES ('CLEAR_CACHE', 'Cache do sistema limpo pelo administrador')").run();
    res.json({ message: 'Cache limpo com sucesso' });
  } catch (e) {
    console.error('Erro ao limpar cache:', e);
    res.status(500).json({ error: 'Erro ao limpar cache' });
  }
});

// ── Export função helper para logar ──────────────────────────────
export const logActivity = (tenantId, actionType, description, ipAddress = null) => {
  try {
    masterDb.prepare(
      'INSERT INTO activity_logs (tenant_id, action_type, description, ip_address) VALUES (?, ?, ?, ?)'
    ).run(tenantId, actionType, description, ipAddress);
  } catch (e) {
    console.error('Erro ao registrar atividade:', e);
  }
};

export default router;
