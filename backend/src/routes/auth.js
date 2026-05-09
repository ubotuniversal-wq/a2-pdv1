import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import masterDb from '../config/masterDatabase.js';
import { createTenantDb } from '../config/tenantManager.js';
import { authenticateToken } from '../middleware/auth.js';
import { authLimiter, registerLimiter } from '../middleware/rateLimiter.js';
import { validateRequest } from '../middleware/validateRequest.js';
import { registerSchema, loginSchema } from '../validators/authValidators.js';
import { sendPrizeEmail } from '../services/email.js';

const router = express.Router();

// ── POST /register — Cadastro de nova loja (novo tenant) ──────────
router.post('/register', registerLimiter, validateRequest(registerSchema), async (req, res) => {
  try {
    const { nome, email, senha, telefone, endereco, nome_loja } = req.body;

    if (!nome || !email || !senha) {
      return res.status(400).json({ error: 'Nome, email e senha são obrigatórios' });
    }

    // Verificar se email já existe
    const existing = masterDb.prepare('SELECT id FROM tenants WHERE email = ?').get(email);
    if (existing) {
      return res.status(400).json({ error: 'Email já cadastrado' });
    }

    const hashedPassword = await bcrypt.hash(senha, 10);

    // Trial de 3 dias
    const trialEndsAt = new Date();
    const trialDays = parseInt(
      masterDb.prepare("SELECT valor FROM saas_config WHERE chave = 'trial_days'").get()?.valor || '3'
    );
    trialEndsAt.setDate(trialEndsAt.getDate() + trialDays);

    // Inserir tenant no master.db
    const result = masterDb.prepare(`
      INSERT INTO tenants (nome_loja, email, senha, telefone, db_path, status, trial_ends_at)
      VALUES (?, ?, ?, ?, 'pending', 'trial', ?)
    `).run(nome_loja || nome, email, hashedPassword, telefone || null, trialEndsAt.toISOString());

    const tenantId = result.lastInsertRowid;

    // Criar banco de dados isolado para o tenant
    const dbPath = createTenantDb(tenantId, { nome, email });

    // Atualizar o caminho do db no master
    masterDb.prepare('UPDATE tenants SET db_path = ? WHERE id = ?').run(dbPath, tenantId);

    // Logar criação
    masterDb.prepare(
      "INSERT INTO admin_logs (acao, descricao, tenant_id) VALUES ('TENANT_CREATED', ?, ?)"
    ).run(`Novo tenant registrado: ${email}`, tenantId);

    res.status(201).json({
      message: `Cadastro realizado! Você tem ${trialDays} dias de teste gratuito.`,
      tenantId,
      trialEndsAt: trialEndsAt.toISOString()
    });
  } catch (error) {
    console.error('Erro no registro:', error);
    res.status(500).json({ error: 'Erro ao cadastrar. Tente novamente.' });
  }
});

// ── POST /login — Login do dono da loja ───────────────────────────
router.post('/login', authLimiter, validateRequest(loginSchema), async (req, res) => {
  try {
    const { email, senha } = req.body;

    if (!email || !senha) {
      return res.status(400).json({ error: 'Email e senha são obrigatórios' });
    }

    // Buscar tenant no master.db
    const tenant = masterDb.prepare('SELECT * FROM tenants WHERE email = ?').get(email);
    if (!tenant) {
      return res.status(401).json({ error: 'Email ou senha inválidos' });
    }

    const validPassword = await bcrypt.compare(senha, tenant.senha);
    if (!validPassword) {
      return res.status(401).json({ error: 'Email ou senha inválidos' });
    }

    const adminEmail = (process.env.ADMIN_EMAIL || 'admin@a2pdv.com').trim().toLowerCase();
    const isSuperAdmin = email.trim().toLowerCase() === adminEmail;

    // Verificar status (exceto superadmin)
    if (!isSuperAdmin) {
      if (tenant.status === 'bloqueado' || tenant.status === 'cancelado') {
        // Verificar se era trial e expirou
        if (tenant.status === 'bloqueado' && tenant.trial_ends_at) {
          const trialEndsAt = new Date(tenant.trial_ends_at);
          if (new Date() > trialEndsAt) {
            return res.status(403).json({
              error: 'Seu período de teste expirou. Contrate um plano para continuar.',
              trialExpired: true,
              code: 'TRIAL_EXPIRED'
            });
          }
        }
        return res.status(403).json({
          error: 'Acesso bloqueado. Contrate ou renove seu plano.',
          code: 'ACCESS_BLOCKED'
        });
      }
    }

    // Gerar token JWT com tenantId
    const tokenPayload = {
      tenantId: tenant.id,
      email: tenant.email,
      nome: tenant.nome_loja,
      status: tenant.status,
      isSuperAdmin
    };

    const token = jwt.sign(tokenPayload, process.env.JWT_SECRET, { expiresIn: '24h' });

    // Logar login
    masterDb.prepare(
      "INSERT INTO activity_logs (tenant_id, action_type, description, ip_address) VALUES (?, 'LOGIN', ?, ?)"
    ).run(tenant.id, `Login: ${email}`, req.ip);

    // Dados do trial (se aplicável)
    let trialInfo = null;
    if (tenant.status === 'trial' && tenant.trial_ends_at) {
      const trialEndsAt = new Date(tenant.trial_ends_at);
      const daysLeft = Math.max(0, Math.ceil((trialEndsAt - new Date()) / (1000 * 60 * 60 * 24)));
      trialInfo = { isActive: true, daysLeft, endsAt: trialEndsAt.toISOString() };
    }

    const { senha: _, ...tenantData } = tenant;

    res.json({
      message: 'Login realizado com sucesso',
      token,
      user: {
        ...tenantData,
        isSuperAdmin,
        trial: trialInfo
      }
    });
  } catch (error) {
    console.error('Erro no login:', error);
    res.status(500).json({ error: 'Erro ao realizar login' });
  }
});

// ── GET /verify — Verificar token ─────────────────────────────────
router.get('/verify', authenticateToken, (req, res) => {
  try {
    const tenant = masterDb.prepare('SELECT * FROM tenants WHERE id = ?').get(req.user.tenantId);
    if (!tenant) {
      return res.status(404).json({ error: 'Tenant não encontrado' });
    }

    let trialInfo = null;
    if (tenant.status === 'trial' && tenant.trial_ends_at) {
      const trialEndsAt = new Date(tenant.trial_ends_at);
      const daysLeft = Math.max(0, Math.ceil((trialEndsAt - new Date()) / (1000 * 60 * 60 * 24)));
      trialInfo = { isActive: true, daysLeft, endsAt: trialEndsAt.toISOString() };
    }

    const { senha: _, ...tenantData } = tenant;
    res.json({
      valid: true,
      user: {
        ...tenantData,
        isSuperAdmin: req.user.isSuperAdmin,
        trial: trialInfo
      }
    });
  } catch (error) {
    console.error('Erro ao verificar token:', error);
    res.status(500).json({ error: 'Erro ao verificar token' });
  }
});

// ── GET /trial-status — Status do trial/assinatura ────────────────
router.get('/trial-status', authenticateToken, (req, res) => {
  try {
    const tenant = masterDb.prepare(
      'SELECT status, trial_ends_at FROM tenants WHERE id = ?'
    ).get(req.user.tenantId);

    if (!tenant) return res.status(404).json({ error: 'Tenant não encontrado' });

    const response = {
      status: tenant.status,
      isPaid: tenant.status === 'ativo',
      isBlocked: tenant.status === 'bloqueado' || tenant.status === 'cancelado',
      isTrial: tenant.status === 'trial'
    };

    if (tenant.status === 'trial' && tenant.trial_ends_at) {
      const trialEndsAt = new Date(tenant.trial_ends_at);
      const daysLeft = Math.ceil((trialEndsAt - new Date()) / (1000 * 60 * 60 * 24));
      response.trial = {
        isActive: true,
        daysLeft: Math.max(0, daysLeft),
        endsAt: trialEndsAt.toISOString(),
        isExpired: daysLeft <= 0
      };
    }

    // Buscar assinatura ativa (se houver)
    const assinaturaAtiva = masterDb.prepare(`
      SELECT * FROM assinaturas WHERE tenant_id = ? AND status = 'ativo' ORDER BY data_vencimento DESC LIMIT 1
    `).get(req.user.tenantId);

    if (assinaturaAtiva) {
      response.assinatura = assinaturaAtiva;
    }

    res.json(response);
  } catch (error) {
    console.error('Erro ao verificar status do trial:', error);
    res.status(500).json({ error: 'Erro ao verificar status da conta' });
  }
});

// ── POST /roleta-premio — Enviar email com o prêmio ganho ─────────
router.post('/roleta-premio', async (req, res) => {
  try {
    const { email, code, prizeName } = req.body;
    if (!email || !code || !prizeName) {
      return res.status(400).json({ error: 'Dados inválidos' });
    }

    // Salvar o lead num arquivo txt simples ou enviar pro BD (por enquanto apenas email)
    masterDb.prepare(
      "INSERT INTO activity_logs (tenant_id, action_type, description, ip_address) VALUES (NULL, 'ROLETA_LEAD', ?, ?)"
    ).run(`Email: ${email} | Prêmio: ${prizeName} (${code})`, req.ip);

    await sendPrizeEmail(email, code, prizeName);
    
    res.json({ message: 'Email enviado com sucesso!' });
  } catch (error) {
    console.error('Erro ao enviar email da roleta:', error);
    res.status(500).json({ error: 'Erro ao enviar email' });
  }
});

export default router;
