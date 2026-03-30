import masterDb from '../config/masterDatabase.js';
import { sendExpirationWarningEmail, sendBlockedEmail } from '../services/email.js';

/**
 * Verifica e atualiza o status de todos os tenants com assinatura vencida ou trial expirado.
 * Deve ser chamado diariamente via node-cron.
 */
export async function runSubscriptionCheck() {
  const hoje = new Date();
  const hojeStr = hoje.toISOString().split('T')[0];
  let processed = 0;
  let blocked = 0;
  let warned = 0;

  console.log(`\n[SubscriptionChecker] Iniciando verificação: ${hoje.toISOString()}`);

  try {
    // 1. Bloquear tenants com trial expirado
    const trialExpirados = masterDb.prepare(`
      SELECT id, email, nome_loja, trial_ends_at
      FROM tenants
      WHERE status = 'trial'
        AND trial_ends_at < ?
        AND db_path != 'admin'
    `).all(hoje.toISOString());

    for (const tenant of trialExpirados) {
      masterDb.prepare("UPDATE tenants SET status = 'bloqueado' WHERE id = ?").run(tenant.id);
      masterDb.prepare("INSERT INTO admin_logs (acao, descricao, tenant_id) VALUES (?, ?, ?)").run(
        'TRIAL_EXPIRED', `Trial expirado em ${tenant.trial_ends_at}`, tenant.id
      );

      try {
        await sendBlockedEmail(tenant.email, tenant.nome_loja);
      } catch (e) {
        console.error(`[SubscriptionChecker] Erro ao enviar email bloqueio para ${tenant.email}:`, e.message);
      }

      console.log(`[SubscriptionChecker] Trial expirado → Bloqueado: ${tenant.email}`);
      blocked++;
      processed++;
    }

    // 2. Bloquear tenants com assinatura ativa mas data_vencimento ultrapassada
    const assinaturasVencidas = masterDb.prepare(`
      SELECT DISTINCT t.id, t.email, t.nome_loja
      FROM tenants t
      JOIN assinaturas a ON a.tenant_id = t.id
      WHERE t.status = 'ativo'
        AND a.status = 'ativo'
        AND a.data_vencimento < ?
        AND t.db_path != 'admin'
    `).all(hojeStr);

    for (const tenant of assinaturasVencidas) {
      masterDb.prepare("UPDATE tenants SET status = 'bloqueado' WHERE id = ?").run(tenant.id);
      masterDb.prepare("UPDATE assinaturas SET status = 'vencido' WHERE tenant_id = ? AND status = 'ativo'").run(tenant.id);
      masterDb.prepare("INSERT INTO admin_logs (acao, descricao, tenant_id) VALUES (?, ?, ?)").run(
        'SUBSCRIPTION_EXPIRED', 'Assinatura vencida — acesso bloqueado', tenant.id
      );

      try {
        await sendBlockedEmail(tenant.email, tenant.nome_loja);
      } catch (e) {
        console.error(`[SubscriptionChecker] Erro ao enviar email bloqueio para ${tenant.email}:`, e.message);
      }

      console.log(`[SubscriptionChecker] Assinatura vencida → Bloqueado: ${tenant.email}`);
      blocked++;
      processed++;
    }

    // 3. Avisar tenants com assinatura vencendo em 3 dias
    const tresProximos = new Date(hoje);
    tresProximos.setDate(tresProximos.getDate() + 3);
    const tresProximosStr = tresProximos.toISOString().split('T')[0];

    const proximosVencimento = masterDb.prepare(`
      SELECT DISTINCT t.id, t.email, t.nome_loja, a.data_vencimento
      FROM tenants t
      JOIN assinaturas a ON a.tenant_id = t.id
      WHERE t.status = 'ativo'
        AND a.status = 'ativo'
        AND a.data_vencimento = ?
        AND t.db_path != 'admin'
    `).all(tresProximosStr);

    for (const tenant of proximosVencimento) {
      try {
        await sendExpirationWarningEmail(tenant.email, tenant.nome_loja, 3, tenant.data_vencimento);
        console.log(`[SubscriptionChecker] Aviso de vencimento enviado: ${tenant.email}`);
        warned++;
        processed++;
      } catch (e) {
        console.error(`[SubscriptionChecker] Erro ao enviar aviso para ${tenant.email}:`, e.message);
      }
    }

    // 4. Avisar tenants com trial vencendo em 1 dia
    const amanha = new Date(hoje);
    amanha.setDate(amanha.getDate() + 1);

    const trialsProximos = masterDb.prepare(`
      SELECT id, email, nome_loja, trial_ends_at
      FROM tenants
      WHERE status = 'trial'
        AND DATE(trial_ends_at) = ?
        AND db_path != 'admin'
    `).all(amanha.toISOString().split('T')[0]);

    for (const tenant of trialsProximos) {
      try {
        await sendExpirationWarningEmail(tenant.email, tenant.nome_loja, 1, tenant.trial_ends_at);
        console.log(`[SubscriptionChecker] Aviso trial vencendo amanhã: ${tenant.email}`);
        warned++;
        processed++;
      } catch (e) {
        console.error(`[SubscriptionChecker] Erro ao enviar aviso trial para ${tenant.email}:`, e.message);
      }
    }

    console.log(`[SubscriptionChecker] Concluído: ${processed} processados, ${blocked} bloqueados, ${warned} alertas enviados\n`);
    return { processed, blocked, warned };
  } catch (error) {
    console.error('[SubscriptionChecker] Erro crítico:', error);
    throw error;
  }
}

/**
 * Inicia o agendador de verificação de assinaturas.
 * Roda todos os dias às 02:00 da madrugada.
 */
export async function startSubscriptionScheduler() {
  try {
    const cron = await import('node-cron');

    // Roda todo dia às 02:00
    cron.default.schedule('0 2 * * *', async () => {
      try {
        await runSubscriptionCheck();
      } catch (error) {
        console.error('[SubscriptionChecker] Erro no job agendado:', error);
      }
    }, {
      timezone: 'America/Sao_Paulo'
    });

    console.log('⏰ Agendador de assinaturas iniciado (roda diariamente às 02:00 BRT)');
  } catch (error) {
    console.warn('⚠️ node-cron não disponível. Instale com: npm install node-cron');
    console.warn('   O agendador automático de assinaturas não estará ativo.');
  }
}
