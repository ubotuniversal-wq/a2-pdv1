import express from 'express';
import masterDb from '../config/masterDatabase.js';
import { openTenantDb } from '../config/tenantManager.js';

const router = express.Router();

/**
 * GET /api/vitrine/:slug
 * Retorna os dados públicos da loja (sem autenticação)
 */
router.get('/:slug', (req, res) => {
  try {
    const { slug } = req.params;
    const tenant = masterDb.prepare(`
      SELECT id, nome_loja, vitrine_bio, vitrine_ativo, vitrine_whatsapp, vitrine_slug
      FROM tenants WHERE vitrine_slug = ? AND vitrine_ativo = 1
    `).get(slug);

    if (!tenant) {
      return res.status(404).json({ error: 'Vitrine não encontrada ou inativa' });
    }

    // Buscar configurações da loja (logo, endereço, etc) do banco do tenant
    const tenantRow = masterDb.prepare('SELECT id, db_path FROM tenants WHERE id = ?').get(tenant.id);
    let config = null;
    try {
      const db = openTenantDb(tenantRow.id, tenantRow.db_path);
      config = db.prepare('SELECT nome_loja, logo_url, endereco, telefone, email_contato, redes_sociais, horario_funcionamento FROM configuracoes_loja WHERE usuario_id = 1').get();
    } catch (_) {}

    res.json({
      slug: tenant.vitrine_slug,
      nome_loja: config?.nome_loja || tenant.nome_loja,
      bio: tenant.vitrine_bio || '',
      whatsapp: tenant.vitrine_whatsapp || config?.telefone || '',
      logo_url: config?.logo_url || null,
      endereco: config?.endereco || '',
      telefone: config?.telefone || '',
      horario_funcionamento: config?.horario_funcionamento || '',
      redes_sociais: (() => {
        try { return JSON.parse(config?.redes_sociais || '{}'); } catch { return {}; }
      })()
    });
  } catch (e) {
    console.error('Erro na vitrine:', e);
    res.status(500).json({ error: 'Erro ao carregar vitrine' });
  }
});

/**
 * GET /api/vitrine/:slug/aparelhos
 * Lista aparelhos com na_vitrine=1 (público)
 */
router.get('/:slug/aparelhos', (req, res) => {
  try {
    const { slug } = req.params;
    const { busca, marca, condicao, ordem } = req.query;

    const tenant = masterDb.prepare(`
      SELECT id, db_path FROM tenants WHERE vitrine_slug = ? AND vitrine_ativo = 1
    `).get(slug);
    if (!tenant) return res.status(404).json({ error: 'Vitrine não encontrada' });

    const db = openTenantDb(tenant.id, tenant.db_path);

    let sql = `
      SELECT id, marca, modelo, cor, ram, armazenamento, imei, 
             condicao, saude_bateria, preco_venda, imagem_url, obs_condicoes
      FROM aparelhos 
      WHERE na_vitrine = 1
    `;
    const params = [];

    if (busca) { sql += ` AND (modelo LIKE ? OR marca LIKE ?)`; params.push(`%${busca}%`, `%${busca}%`); }
    if (marca) { sql += ` AND marca = ?`; params.push(marca); }
    if (condicao) { sql += ` AND condicao = ?`; params.push(condicao); }

    const ordens = {
      'menor_preco': 'ORDER BY preco_venda ASC',
      'maior_preco': 'ORDER BY preco_venda DESC',
      'recentes': 'ORDER BY id DESC'
    };
    sql += ` ${ordens[ordem] || 'ORDER BY id DESC'}`;

    const items = db.prepare(sql).all(...params);

    // Buscar marcas disponíveis para filtro
    const marcas = db.prepare(`SELECT DISTINCT marca FROM aparelhos WHERE na_vitrine = 1 AND marca IS NOT NULL ORDER BY marca`).all().map(r => r.marca);

    res.json({ items, marcas });
  } catch (e) {
    console.error('Erro ao buscar aparelhos vitrine:', e);
    res.status(500).json({ error: 'Erro ao carregar aparelhos' });
  }
});

/**
 * GET /api/vitrine/:slug/produtos
 * Lista produtos (estoque) com na_vitrine=1 (público)
 */
router.get('/:slug/produtos', (req, res) => {
  try {
    const { slug } = req.params;
    const { busca, categoria, ordem } = req.query;

    const tenant = masterDb.prepare(`
      SELECT id, db_path FROM tenants WHERE vitrine_slug = ? AND vitrine_ativo = 1
    `).get(slug);
    if (!tenant) return res.status(404).json({ error: 'Vitrine não encontrada' });

    const db = openTenantDb(tenant.id, tenant.db_path);

    let sql = `
      SELECT e.id, e.produto, e.descricao, e.marca, e.cor, e.armazenamento,
             e.preco_venda, e.imagem_url, e.quantidade, e.tipo, e.categoria_id,
             c.nome as categoria_nome
      FROM estoque e
      LEFT JOIN categorias c ON e.categoria_id = c.id
      WHERE e.na_vitrine = 1 AND e.quantidade > 0
    `;
    const params = [];

    if (busca) {
      sql += ` AND (e.produto LIKE ? OR e.descricao LIKE ? OR e.marca LIKE ?)`;
      params.push(`%${busca}%`, `%${busca}%`, `%${busca}%`);
    }
    // Filtrar por categoria_id (mais confiável que nome)
    if (categoria) {
      const catId = parseInt(categoria);
      if (!isNaN(catId)) {
        sql += ` AND e.categoria_id = ?`;
        params.push(catId);
      }
    }

    const ordens = {
      'menor_preco': 'ORDER BY e.preco_venda ASC',
      'maior_preco': 'ORDER BY e.preco_venda DESC',
      'recentes':    'ORDER BY e.id DESC'
    };
    sql += ` ${ordens[ordem] || 'ORDER BY e.id DESC'}`;

    const items = db.prepare(sql).all(...params);

    // Retornar TODAS as categorias da loja para o filtro
    const categorias = db.prepare(`
      SELECT id, nome FROM categorias
      WHERE nome IS NOT NULL
      ORDER BY nome
    `).all();

    res.json({ items, categorias });
  } catch (e) {
    console.error('Erro ao buscar produtos vitrine:', e);
    res.status(500).json({ error: 'Erro ao carregar produtos' });
  }
});

export default router;
