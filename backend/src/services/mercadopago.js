import masterDb from '../config/masterDatabase.js';

/**
 * Cria um pagamento no Mercado Pago.
 * Requer MP_ACCESS_TOKEN configurado no saas_config do master.db.
 */
export async function createPayment({ assinaturaId, valor, plano, tenant, metodo = 'pix' }) {
  const accessToken = masterDb.prepare(
    "SELECT valor FROM saas_config WHERE chave = 'mp_access_token'"
  ).get()?.valor;

  if (!accessToken || accessToken === '') {
    throw new Error(
      'MERCADO_PAGO_NOT_CONFIGURED: Configure o MP_ACCESS_TOKEN no painel admin para aceitar pagamentos.'
    );
  }

  const planosNomes = {
    mensal: 'Plano Mensal - A2 PDV',
    trimestral: 'Plano Trimestral - A2 PDV',
    semestral: 'Plano Semestral - A2 PDV',
    anual: 'Plano Anual - A2 PDV'
  };

  const payload = {
    transaction_amount: valor,
    description: planosNomes[plano] || `Assinatura A2 PDV - ${plano}`,
    payment_method_id: metodo === 'pix' ? 'pix' : undefined,
    payer: {
      email: tenant.email
    },
    external_reference: `assinatura_${assinaturaId}`,
    notification_url: process.env.WEBHOOK_URL || null,
    statement_descriptor: 'A2PDV'
  };

  const response = await fetch('https://api.mercadopago.com/v1/payments', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      'X-Idempotency-Key': `a2pdv-assinatura-${assinaturaId}-${Date.now()}`
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(`Erro na API do Mercado Pago: ${error.message || response.statusText}`);
  }

  const data = await response.json();

  let pixData = null;
  if (data.payment_method_id === 'pix' && data.point_of_interaction?.transaction_data) {
    pixData = {
      qr_code: data.point_of_interaction.transaction_data.qr_code,
      qr_code_base64: data.point_of_interaction.transaction_data.qr_code_base64,
      ticket_url: data.point_of_interaction.transaction_data.ticket_url
    };
  }

  return {
    gateway_id: String(data.id),
    status: data.status,
    status_detail: data.status_detail,
    valor: data.transaction_amount,
    metodo: data.payment_method_id,
    pix: pixData,
    link_pagamento: data.init_point || null
  };
}

/**
 * Busca detalhes de um pagamento no Mercado Pago.
 * @param {string|number} paymentId
 */
export async function getPaymentDetails(paymentId) {
  const accessToken = masterDb.prepare(
    "SELECT valor FROM saas_config WHERE chave = 'mp_access_token'"
  ).get()?.valor;

  if (!accessToken || accessToken === '') {
    throw new Error('MERCADO_PAGO_NOT_CONFIGURED');
  }

  const response = await fetch(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
    headers: { 'Authorization': `Bearer ${accessToken}` }
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(`Erro ao buscar pagamento ${paymentId}: ${error.message || response.statusText}`);
  }

  return await response.json();
}
