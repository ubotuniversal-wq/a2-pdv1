import express from 'express';
import masterDb from '../config/masterDatabase.js';
import crypto from 'crypto';

const router = express.Router();

// ── POST /mercadopago — Webhook do Mercado Pago ───────────────────
router.post('/mercadopago', express.raw({ type: '*/*' }), async (req, res) => {
  try {
    // Validar assinatura do webhook (segurança)
    const mpWebhookSecret = masterDb.prepare(
      "SELECT valor FROM saas_config WHERE chave = 'mp_webhook_secret'"
    ).get()?.valor;

    if (mpWebhookSecret) {
      const signature = req.headers['x-signature'];
      const requestId = req.headers['x-request-id'];

      if (signature) {
        const [tsPart, v1Part] = signature.split(',');
        const ts = tsPart?.split('=')[1];
        const v1 = v1Part?.split('=')[1];

        const bodyStr = Buffer.isBuffer(req.body) ? req.body.toString() : JSON.stringify(req.body);
        const manifest = `id:${req.query['data.id']};request-id:${requestId};ts:${ts};`;
        const expectedHash = crypto.createHmac('sha256', mpWebhookSecret).update(manifest).digest('hex');

        if (v1 !== expectedHash) {
          console.warn('Webhook MP: assinatura inválida');
          return res.status(401).json({ error: 'Assinatura inválida' });
        }
      }
    }

    const body = Buffer.isBuffer(req.body) ? JSON.parse(req.body.toString()) : req.body;
    const { type, data } = body;

    console.log('Webhook MP recebido:', { type, data });

    if (type === 'payment') {
      const paymentId = data?.id;
      if (!paymentId) return res.sendStatus(200);

      // Verificar idempotência: evitar processar o mesmo pagamento duas vezes
      const existingPayment = masterDb.prepare(
        'SELECT id FROM pagamentos WHERE gateway_id = ?'
      ).get(String(paymentId));

      if (existingPayment) {
        console.log(`Webhook MP: pagamento ${paymentId} já processado, ignorando`);
        return res.sendStatus(200);
      }

      try {
        // Buscar detalhes do pagamento via API do MP
        const { getPaymentDetails } = await import('../services/mercadopago.js');
        const paymentDetails = await getPaymentDetails(paymentId);

        const { status, external_reference, transaction_amount, payment_method_id } = paymentDetails;

        // external_reference = "assinatura_ID"
        const assinaturaId = external_reference?.replace('assinatura_', '');
        if (!assinaturaId) {
          console.error('Webhook MP: external_reference inválido:', external_reference);
          return res.sendStatus(200);
        }

        const assinatura = masterDb.prepare('SELECT * FROM assinaturas WHERE id = ?').get(assinaturaId);
        if (!assinatura) {
          console.error('Webhook MP: assinatura não encontrada:', assinaturaId);
          return res.sendStatus(200);
        }

        // Registrar pagamento
        masterDb.prepare(`
          INSERT INTO pagamentos (tenant_id, assinatura_id, valor, metodo, status, gateway_id, gateway_payload, pagou_em)
          VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
        `).run(
          assinatura.tenant_id, assinatura.id, transaction_amount,
          payment_method_id || 'pix',
          status === 'approved' ? 'aprovado' : (status === 'rejected' ? 'recusado' : 'pendente'),
          String(paymentId), JSON.stringify(paymentDetails)
        );

        if (status === 'approved') {
          // Ativar assinatura
          masterDb.prepare("UPDATE assinaturas SET status = 'ativo', gateway_status = 'approved' WHERE id = ?")
            .run(assinatura.id);

          // Ativar tenant
          masterDb.prepare("UPDATE tenants SET status = 'ativo' WHERE id = ?")
            .run(assinatura.tenant_id);

          masterDb.prepare("INSERT INTO admin_logs (acao, descricao, tenant_id) VALUES ('PAYMENT_APPROVED', ?, ?)")
            .run(`Pagamento ${paymentId} aprovado - Plano ${assinatura.plano}`, assinatura.tenant_id);

          console.log(`✅ Tenant ${assinatura.tenant_id} ativado após pagamento ${paymentId}`);

          // Enviar email de confirmação
          try {
            const { sendActivationEmail } = await import('../services/email.js');
            const tenant = masterDb.prepare('SELECT email, nome_loja FROM tenants WHERE id = ?').get(assinatura.tenant_id);
            if (tenant) {
              await sendActivationEmail(tenant.email, tenant.nome_loja, assinatura.plano, assinatura.data_vencimento);
            }
          } catch (emailError) {
            console.warn('Email de ativação não enviado:', emailError.message);
          }
        }
      } catch (apiError) {
        console.error('Erro ao processar pagamento MP:', apiError);
      }
    }

    res.sendStatus(200);
  } catch (e) {
    console.error('Erro no webhook MP:', e);
    res.sendStatus(200); // Sempre responder 200 ao MP para evitar retry
  }
});

// ── Rota de teste para desenvolvimento ───────────────────────────
if (process.env.NODE_ENV !== 'production') {
  router.post('/simulate-payment', async (req, res) => {
    try {
      const { assinatura_id, status = 'approved' } = req.body;
      if (!assinatura_id) return res.status(400).json({ error: 'assinatura_id obrigatório' });

      const assinatura = masterDb.prepare('SELECT * FROM assinaturas WHERE id = ?').get(assinatura_id);
      if (!assinatura) return res.status(404).json({ error: 'Assinatura não encontrada' });

      if (status === 'approved') {
        masterDb.prepare("UPDATE assinaturas SET status = 'ativo' WHERE id = ?").run(assinatura_id);
        masterDb.prepare("UPDATE tenants SET status = 'ativo' WHERE id = ?").run(assinatura.tenant_id);
        masterDb.prepare(`INSERT INTO pagamentos (tenant_id, assinatura_id, valor, metodo, status, gateway_id, pagou_em)
          VALUES (?, ?, ?, 'simulation', 'aprovado', ?, CURRENT_TIMESTAMP)`)
          .run(assinatura.tenant_id, assinatura.id, assinatura.valor, `SIM-${Date.now()}`);
      }

      res.json({ message: `Pagamento simulado: ${status} para assinatura ${assinatura_id}` });
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });
}

export default router;
