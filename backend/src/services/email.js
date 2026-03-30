import masterDb from '../config/masterDatabase.js';

/**
 * Retorna as configurações de email do master.db.
 */
function getEmailConfig() {
  const config = masterDb.prepare('SELECT chave, valor FROM saas_config WHERE chave LIKE ?').all('email_%');
  const cfg = {};
  config.forEach(c => { cfg[c.chave] = c.valor; });
  return cfg;
}

/**
 * Envia um email usando Nodemailer (se configurado).
 * Se não estiver configurado, apenas loga no console.
 */
async function sendMail({ to, subject, html }) {
  const cfg = getEmailConfig();

  if (!cfg.email_host || !cfg.email_user || !cfg.email_pass) {
    console.log(`[EMAIL SIMULADO] Para: ${to} | Assunto: ${subject}`);
    return { simulated: true };
  }

  try {
    const nodemailer = await import('nodemailer');
    const transporter = nodemailer.default.createTransport({
      host: cfg.email_host,
      port: parseInt(cfg.email_port || '587'),
      secure: parseInt(cfg.email_port || '587') === 465,
      auth: { user: cfg.email_user, pass: cfg.email_pass }
    });

    const result = await transporter.sendMail({
      from: `"A2 PDV" <${cfg.email_from || cfg.email_user}>`,
      to,
      subject,
      html
    });

    return { messageId: result.messageId };
  } catch (error) {
    console.error('Erro ao enviar email:', error.message);
    return { error: error.message };
  }
}

// ── Templates de email ─────────────────────────────────────────────

export async function sendWelcomeEmail(email, nomeLoja, trialDays = 3) {
  return sendMail({
    to: email,
    subject: `🎉 Bem-vindo ao A2 PDV, ${nomeLoja}!`,
    html: `
      <div style="font-family:sans-serif;max-width:600px;margin:0 auto;background:#f9f9f9;padding:20px;border-radius:10px">
        <div style="background:#1a73e8;padding:20px;border-radius:8px;text-align:center">
          <h1 style="color:white;margin:0">A2 PDV</h1>
          <p style="color:#e8f0fe;margin:5px 0">Sistema de Gestão para Assistência Técnica</p>
        </div>
        <div style="padding:24px;background:white;border-radius:8px;margin-top:16px">
          <h2 style="color:#333">Bem-vindo, <strong>${nomeLoja}</strong>! 👋</h2>
          <p style="color:#666">Sua conta foi criada com sucesso. Seu período de teste gratuito de <strong>${trialDays} dias</strong> já começou.</p>
          <p style="color:#666">Durante o período de teste você tem acesso completo a todas as funcionalidades:</p>
          <ul style="color:#666">
            <li>✅ Vendas e PDV</li>
            <li>✅ Ordens de Serviço</li>
            <li>✅ Controle de Estoque</li>
            <li>✅ Financeiro Completo</li>
            <li>✅ Gestão de Clientes</li>
          </ul>
          <div style="background:#fef3c7;border-left:4px solid #f59e0b;padding:12px;border-radius:4px;margin:16px 0">
            <p style="margin:0;color:#92400e"><strong>⚠️ Após o período de teste</strong>, contrate um plano para continuar usando o sistema.</p>
          </div>
          <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/login" 
             style="display:inline-block;background:#1a73e8;color:white;padding:12px 24px;border-radius:6px;text-decoration:none;font-weight:bold;margin-top:8px">
            Acessar o Sistema →
          </a>
        </div>
        <p style="text-align:center;color:#999;font-size:12px;margin-top:16px">© 2024 A2 PDV - Todos os direitos reservados</p>
      </div>
    `
  });
}

export async function sendActivationEmail(email, nomeLoja, plano, dataVencimento) {
  const planosNomes = { mensal: '1 Mês', trimestral: '3 Meses', semestral: '6 Meses', anual: '1 Ano' };
  return sendMail({
    to: email,
    subject: `✅ Pagamento confirmado - Plano ${planosNomes[plano] || plano} ativado!`,
    html: `
      <div style="font-family:sans-serif;max-width:600px;margin:0 auto;background:#f9f9f9;padding:20px;border-radius:10px">
        <div style="background:#059669;padding:20px;border-radius:8px;text-align:center">
          <h1 style="color:white;margin:0">✅ Pagamento Confirmado!</h1>
        </div>
        <div style="padding:24px;background:white;border-radius:8px;margin-top:16px">
          <h2 style="color:#333">Olá, <strong>${nomeLoja}</strong>!</h2>
          <p style="color:#666">Seu pagamento foi aprovado e o acesso ao <strong>A2 PDV</strong> está ativo.</p>
          <table style="width:100%;border-collapse:collapse;margin:16px 0">
            <tr style="background:#f3f4f6">
              <td style="padding:10px;font-weight:bold;color:#555">Plano</td>
              <td style="padding:10px;color:#333">${planosNomes[plano] || plano}</td>
            </tr>
            <tr>
              <td style="padding:10px;font-weight:bold;color:#555">Vencimento</td>
              <td style="padding:10px;color:#333">${new Date(dataVencimento).toLocaleDateString('pt-BR')}</td>
            </tr>
          </table>
          <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/login"
             style="display:inline-block;background:#059669;color:white;padding:12px 24px;border-radius:6px;text-decoration:none;font-weight:bold">
            Acessar o Sistema →
          </a>
        </div>
        <p style="text-align:center;color:#999;font-size:12px;margin-top:16px">© 2024 A2 PDV</p>
      </div>
    `
  });
}

export async function sendExpirationWarningEmail(email, nomeLoja, daysLeft, dataVencimento) {
  return sendMail({
    to: email,
    subject: `⚠️ Sua assinatura do A2 PDV vence em ${daysLeft} dia(s)`,
    html: `
      <div style="font-family:sans-serif;max-width:600px;margin:0 auto;background:#f9f9f9;padding:20px;border-radius:10px">
        <div style="background:#f59e0b;padding:20px;border-radius:8px;text-align:center">
          <h1 style="color:white;margin:0">⚠️ Assinatura Próxima do Vencimento</h1>
        </div>
        <div style="padding:24px;background:white;border-radius:8px;margin-top:16px">
          <h2 style="color:#333">Olá, <strong>${nomeLoja}</strong>!</h2>
          <p style="color:#666">Sua assinatura do <strong>A2 PDV</strong> vence em <strong>${daysLeft} dia(s)</strong> (${new Date(dataVencimento).toLocaleDateString('pt-BR')}).</p>
          <p style="color:#666">Renove agora para não perder acesso ao sistema.</p>
          <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/app/subscription"
             style="display:inline-block;background:#f59e0b;color:white;padding:12px 24px;border-radius:6px;text-decoration:none;font-weight:bold">
            Renovar Assinatura →
          </a>
        </div>
      </div>
    `
  });
}

export async function sendBlockedEmail(email, nomeLoja) {
  return sendMail({
    to: email,
    subject: `🔒 Acesso ao A2 PDV bloqueado por falta de pagamento`,
    html: `
      <div style="font-family:sans-serif;max-width:600px;margin:0 auto;background:#f9f9f9;padding:20px;border-radius:10px">
        <div style="background:#dc2626;padding:20px;border-radius:8px;text-align:center">
          <h1 style="color:white;margin:0">🔒 Acesso Bloqueado</h1>
        </div>
        <div style="padding:24px;background:white;border-radius:8px;margin-top:16px">
          <h2 style="color:#333">Olá, <strong>${nomeLoja}</strong>!</h2>
          <p style="color:#666">Seu acesso ao <strong>A2 PDV</strong> foi bloqueado por falta de pagamento.</p>
          <p style="color:#666">Seus dados estão preservados. Contrate um plano para reativar o acesso.</p>
          <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/app/subscription"
             style="display:inline-block;background:#dc2626;color:white;padding:12px 24px;border-radius:6px;text-decoration:none;font-weight:bold">
            Reativar Acesso →
          </a>
        </div>
      </div>
    `
  });
}
