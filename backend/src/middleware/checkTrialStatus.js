import masterDb from '../config/masterDatabase.js';

/**
 * Verifica o status da assinatura/trial do tenant no master.db.
 * Bloqueia o acesso se vencido ou bloqueado.
 */
export const checkTrialStatus = (req, res, next) => {
  try {
    // SuperAdmin nunca é bloqueado
    if (req.user.isSuperAdmin) return next();

    const tenantId = req.user.tenantId;
    if (!tenantId) return next();

    const tenant = masterDb.prepare(
      'SELECT status, trial_ends_at FROM tenants WHERE id = ?'
    ).get(tenantId);

    if (!tenant) {
      return res.status(404).json({ error: 'Tenant não encontrado' });
    }

    // Trial ativo: verificar vencimento
    if (tenant.status === 'trial') {
      const trialEndsAt = new Date(tenant.trial_ends_at);
      const now = new Date();

      if (now > trialEndsAt) {
        // Expirou → bloquear
        masterDb.prepare("UPDATE tenants SET status = 'bloqueado' WHERE id = ?").run(tenantId);
        return res.status(403).json({
          error: 'Seu período de teste de 3 dias expirou. Contrate um plano para continuar.',
          trialExpired: true,
          code: 'TRIAL_EXPIRED'
        });
      }

      const daysLeft = Math.ceil((trialEndsAt - now) / (1000 * 60 * 60 * 24));
      req.trial = { isActive: true, daysLeft, endsAt: trialEndsAt };
      return next();
    }

    // Acesso ativo
    if (tenant.status === 'ativo') return next();

    // Bloqueado ou cancelado
    return res.status(403).json({
      error: 'Acesso bloqueado. Contrate ou renove seu plano para continuar.',
      status: tenant.status,
      code: 'ACCESS_BLOCKED'
    });
  } catch (error) {
    console.error('Erro ao verificar status do tenant:', error);
    res.status(500).json({ error: 'Erro ao verificar status da conta' });
  }
};

export default checkTrialStatus;
