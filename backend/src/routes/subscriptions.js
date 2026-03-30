import express from 'express';
import masterDb from '../config/masterDatabase.js';
import { authenticateToken } from '../middleware/auth.js';
import { checkTrialStatus } from '../middleware/checkTrialStatus.js';

const router = express.Router();

// ── GET /plans — Listar planos disponíveis ────────────────────────
router.get('/plans', (req, res) => {
  try {
    const config = masterDb.prepare('SELECT chave, valor FROM saas_config WHERE chave LIKE ?').all('preco_%');
    const configObj = {};
    config.forEach(c => { configObj[c.chave] = parseFloat(c.valor); });

    const plans = [
      {
        id: 'mensal',
        nome: '1 Mês',
        descricao: 'Plano mensal com renovação manual',
        preco: configObj['preco_mensal'] || 79.90,
        dias: 30
      },
      {
        id: 'trimestral',
        nome: '3 Meses',
        descricao: 'Plano trimestral com 16% de desconto',
        preco: configObj['preco_trimestral'] || 199.90,
        dias: 90,
        desconto: '16%'
      },
      {
        id: 'semestral',
        nome: '6 Meses',
        descricao: 'Plano semestral com 27% de desconto',
        preco: configObj['preco_semestral'] || 349.90,
        dias: 180,
        desconto: '27%'
      },
      {
        id: 'anual',
        nome: '1 Ano',
        descricao: 'Plano anual com 37% de desconto — melhor custo-benefício',
        preco: configObj['preco_anual'] || 599.90,
        dias: 365,
        desconto: '37%',
        destaque: true
      }
    ];

    res.json(plans);
  } catch (e) {
    console.error('Erro ao listar planos:', e);
    res.status(500).json({ error: 'Erro ao listar planos' });
  }
});

// ── GET /current — Assinatura ativa do tenant ─────────────────────
router.get('/current', authenticateToken, (req, res) => {
  try {
    const tenantId = req.user.tenantId;
    const tenant = masterDb.prepare('SELECT status, trial_ends_at FROM tenants WHERE id = ?').get(tenantId);
    const assinatura = masterDb.prepare(
      "SELECT * FROM assinaturas WHERE tenant_id = ? AND status = 'ativo' ORDER BY data_vencimento DESC LIMIT 1"
    ).get(tenantId);
    const ultimoPagamento = masterDb.prepare(
      "SELECT * FROM pagamentos WHERE tenant_id = ? ORDER BY created_at DESC LIMIT 1"
    ).get(tenantId);

    res.json({
      status: tenant?.status,
      trial_ends_at: tenant?.trial_ends_at,
      assinatura: assinatura || null,
      ultimo_pagamento: ultimoPagamento || null
    });
  } catch (e) {
    console.error('Erro ao buscar assinatura:', e);
    res.status(500).json({ error: 'Erro ao buscar assinatura' });
  }
});

// ── POST /create — Criar assinatura + gerar pagamento ─────────────
router.post('/create', authenticateToken, async (req, res) => {
  try {
    const { plano, metodo = 'pix' } = req.body;
    const tenantId = req.user.tenantId;

    const validPlanos = ['mensal', 'trimestral', 'semestral', 'anual'];
    if (!validPlanos.includes(plano)) {
      return res.status(400).json({ error: 'Plano inválido. Use: mensal, trimestral, semestral, anual' });
    }

    const precoConfig = masterDb.prepare(`SELECT valor FROM saas_config WHERE chave = ?`).get(`preco_${plano}`);
    const valor = parseFloat(precoConfig?.valor || '79.90');

    const diasPorPlano = { mensal: 30, trimestral: 90, semestral: 180, anual: 365 };
    const diasPlano = diasPorPlano[plano];

    const dataInicio = new Date().toISOString().split('T')[0];
    const dataVenc = new Date();
    dataVenc.setDate(dataVenc.getDate() + diasPlano);
    const dataVencimento = dataVenc.toISOString().split('T')[0];

    // Criar assinatura no master.db
    const assinaturaResult = masterDb.prepare(`
      INSERT INTO assinaturas (tenant_id, plano, valor, data_inicio, data_vencimento, status)
      VALUES (?, ?, ?, ?, ?, 'pendente')
    `).run(tenantId, plano, valor, dataInicio, dataVencimento);

    const assinaturaId = assinaturaResult.lastInsertRowid;

    // Tentar gerar pagamento via Mercado Pago (se configurado)
    let paymentData = null;
    try {
      const { createPayment } = await import('../services/mercadopago.js');
      const tenant = masterDb.prepare('SELECT nome_loja, email FROM tenants WHERE id = ?').get(tenantId);

      paymentData = await createPayment({
        assinaturaId,
        valor,
        plano,
        tenant,
        metodo
      });

      if (paymentData && paymentData.gateway_id) {
        masterDb.prepare('UPDATE assinaturas SET gateway_id = ?, gateway_status = ? WHERE id = ?')
          .run(paymentData.gateway_id, paymentData.status, assinaturaId);
      }
    } catch (mpError) {
      console.warn('Mercado Pago não configurado ou erro:', mpError.message);
      // Continuar sem integração de pagamento
    }

    res.status(201).json({
      message: 'Assinatura criada com sucesso',
      assinaturaId,
      plano,
      valor,
      dataVencimento,
      pagamento: paymentData || {
        message: 'Configure as credenciais do Mercado Pago no painel admin para habilitar o pagamento automático.',
        metodo: 'manual'
      }
    });
  } catch (e) {
    console.error('Erro ao criar assinatura:', e);
    res.status(500).json({ error: 'Erro ao criar assinatura: ' + e.message });
  }
});

// ── POST /activate-manual — Ativar manualmente (admin) ───────────
router.post('/activate-manual', authenticateToken, async (req, res) => {
  try {
    const { tenant_id, assinatura_id } = req.body;
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@a2pdv.com';
    if (req.user.email !== adminEmail && !req.user.isSuperAdmin) {
      return res.status(403).json({ error: 'Apenas o administrador pode ativar manualmente' });
    }

    const targetTenantId = tenant_id || req.user.tenantId;

    // Ativar assinatura
    if (assinatura_id) {
      masterDb.prepare("UPDATE assinaturas SET status = 'ativo' WHERE id = ?").run(assinatura_id);
    }

    // Ativar tenant
    masterDb.prepare("UPDATE tenants SET status = 'ativo' WHERE id = ?").run(targetTenantId);

    // Registrar pagamento manual
    masterDb.prepare(`
      INSERT INTO pagamentos (tenant_id, assinatura_id, valor, metodo, status, pagou_em)
      VALUES (?, ?, 0, 'manual', 'aprovado', CURRENT_TIMESTAMP)
    `).run(targetTenantId, assinatura_id || null);

    masterDb.prepare("INSERT INTO admin_logs (acao, descricao, tenant_id) VALUES ('MANUAL_ACTIVATION', 'Acesso ativado manualmente', ?)").run(targetTenantId);

    res.json({ message: 'Acesso ativado com sucesso' });
  } catch (e) {
    console.error('Erro ao ativar manualmente:', e);
    res.status(500).json({ error: 'Erro ao ativar acesso' });
  }
});

// ── GET /history — Histórico de assinaturas ───────────────────────
router.get('/history', authenticateToken, (req, res) => {
  try {
    const tenantId = req.user.tenantId;
    const assinaturas = masterDb.prepare(
      'SELECT * FROM assinaturas WHERE tenant_id = ? ORDER BY created_at DESC LIMIT 20'
    ).all(tenantId);
    const pagamentos = masterDb.prepare(
      'SELECT * FROM pagamentos WHERE tenant_id = ? ORDER BY created_at DESC LIMIT 20'
    ).all(tenantId);

    res.json({ assinaturas, pagamentos });
  } catch (e) {
    res.status(500).json({ error: 'Erro ao buscar histórico' });
  }
});

export default router;
