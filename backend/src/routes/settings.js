import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import masterDb from '../config/masterDatabase.js';

const router = express.Router();

// ── GET /settings — Configurações da loja ──────────────────────────
router.get('/', authenticateToken, (req, res) => {
  try {
    const db = req.tenantDb;
    const uid = req.user.ownerId;
    let config = db.prepare('SELECT * FROM configuracoes_loja WHERE usuario_id = ?').get(uid);
    if (!config) {
      db.prepare('INSERT OR IGNORE INTO configuracoes_loja (usuario_id) VALUES (?)').run(uid);
      config = db.prepare('SELECT * FROM configuracoes_loja WHERE usuario_id = ?').get(uid);
    }
    const tenant = masterDb.prepare('SELECT nome_loja, email, cnpj, telefone, status, trial_ends_at FROM tenants WHERE id = ?').get(req.user.tenantId);
    res.json({ ...config, tenant_info: tenant });
  } catch (e) {
    console.error('Erro ao buscar configurações:', e);
    res.status(500).json({ error: 'Erro ao buscar configurações' });
  }
});

// ── PUT /settings — Atualizar configurações ────────────────────────
router.put('/', authenticateToken, (req, res) => {
  try {
    const db = req.tenantDb;
    const uid = req.user.ownerId;
    const { nome_loja, logo_url, endereco, telefone, email_contato, cor_primaria,
            cor_secundaria, mensagem_recibo, cnpj, inscricao_estadual, horario_funcionamento, redes_sociais, msg_whatsapp } = req.body;

    db.prepare('INSERT OR IGNORE INTO configuracoes_loja (usuario_id) VALUES (?)').run(uid);

    const fields = { nome_loja, logo_url, endereco, telefone, email_contato, cor_primaria,
                     cor_secundaria, mensagem_recibo, cnpj, inscricao_estadual, horario_funcionamento, redes_sociais, msg_whatsapp };
    const updates = []; const vals = [];
    Object.entries(fields).forEach(([k, v]) => { if (v !== undefined) { updates.push(`${k} = ?`); vals.push(typeof v === 'object' ? JSON.stringify(v) : v); }});

    if (updates.length > 0) {
      updates.push('updated_at = CURRENT_TIMESTAMP'); vals.push(uid);
      db.prepare(`UPDATE configuracoes_loja SET ${updates.join(', ')} WHERE usuario_id = ?`).run(...vals);
    }

    if (nome_loja) {
      masterDb.prepare('UPDATE tenants SET nome_loja = ? WHERE id = ?').run(nome_loja, req.user.tenantId);
    }

    res.json({ message: 'Configurações atualizadas com sucesso' });
  } catch (e) {
    console.error('Erro ao atualizar configurações:', e);
    res.status(500).json({ error: 'Erro ao atualizar configurações' });
  }
});

// ── GET /settings/vitrine — Configurações da vitrine ──────────────
router.get('/vitrine', authenticateToken, (req, res) => {
  try {
    const tenant = masterDb.prepare(`
      SELECT vitrine_slug, vitrine_bio, vitrine_ativo, vitrine_whatsapp
      FROM tenants WHERE id = ?
    `).get(req.user.tenantId);

    res.json({
      slug: tenant?.vitrine_slug || '',
      bio: tenant?.vitrine_bio || '',
      ativo: tenant?.vitrine_ativo !== 0,
      whatsapp: tenant?.vitrine_whatsapp || '',
      link: tenant?.vitrine_slug ? `/vitrine/${tenant.vitrine_slug}` : null
    });
  } catch (e) {
    console.error('Erro ao buscar configurações da vitrine:', e);
    res.status(500).json({ error: 'Erro ao buscar configurações da vitrine' });
  }
});

// ── PUT /settings/vitrine — Atualizar configurações da vitrine ─────
router.put('/vitrine', authenticateToken, (req, res) => {
  try {
    const { slug, bio, ativo, whatsapp } = req.body;
    const tenantId = req.user.tenantId;

    // Validar slug: apenas letras, números e hifens
    if (slug) {
      const slugClean = slug.toLowerCase().replace(/[^a-z0-9-]/g, '');
      if (slugClean !== slug.toLowerCase()) {
        return res.status(400).json({ error: 'Slug inválido. Use apenas letras, números e hifens.' });
      }

      // Verificar se slug já está em uso por outro tenant
      const existing = masterDb.prepare('SELECT id FROM tenants WHERE vitrine_slug = ? AND id != ?').get(slugClean, tenantId);
      if (existing) {
        return res.status(400).json({ error: 'Este endereço já está em uso por outra loja.' });
      }

      masterDb.prepare(`
        UPDATE tenants SET vitrine_slug = ?, vitrine_bio = ?, vitrine_ativo = ?, vitrine_whatsapp = ?
        WHERE id = ?
      `).run(slugClean, bio || null, ativo !== false ? 1 : 0, whatsapp || null, tenantId);
    } else {
      masterDb.prepare(`
        UPDATE tenants SET vitrine_slug = NULL, vitrine_bio = ?, vitrine_ativo = ?, vitrine_whatsapp = ?
        WHERE id = ?
      `).run(bio || null, ativo !== false ? 1 : 0, whatsapp || null, tenantId);
    }

    res.json({ message: 'Vitrine configurada com sucesso!' });
  } catch (e) {
    console.error('Erro ao configurar vitrine:', e);
    res.status(500).json({ error: 'Erro ao configurar vitrine' });
  }
});

export default router;
