import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import { checkTrialStatus } from '../middleware/checkTrialStatus.js';

const router = express.Router();

// Garantir que a tabela existe
const ensureTable = (db) => {
  db.prepare(`
    CREATE TABLE IF NOT EXISTS catalogo_servicos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER NOT NULL,
      nome TEXT NOT NULL,
      descricao TEXT,
      preco REAL DEFAULT 0,
      categoria TEXT,
      tempo_estimado TEXT,
      ativo INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    )
  `).run();
};

// GET /services — listar todos
router.get('/', authenticateToken, (req, res) => {
  try {
    const db  = req.tenantDb;
    const uid = req.user.ownerId;
    ensureTable(db);
    const { search, categoria } = req.query;
    let q = 'SELECT * FROM catalogo_servicos WHERE usuario_id = ? AND ativo = 1';
    const p = [uid];
    if (search)    { q += ' AND nome LIKE ?';      p.push(`%${search}%`); }
    if (categoria) { q += ' AND categoria = ?';    p.push(categoria); }
    q += ' ORDER BY nome ASC';
    res.json(db.prepare(q).all(...p));
  } catch (e) {
    console.error('Erro ao listar serviços:', e);
    res.status(500).json({ error: 'Erro ao listar serviços' });
  }
});

// GET /services/:id — buscar um
router.get('/:id', authenticateToken, (req, res) => {
  try {
    const db  = req.tenantDb;
    const uid = req.user.ownerId;
    ensureTable(db);
    const svc = db.prepare('SELECT * FROM catalogo_servicos WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!svc) return res.status(404).json({ error: 'Serviço não encontrado' });
    res.json(svc);
  } catch (e) {
    res.status(500).json({ error: 'Erro ao buscar serviço' });
  }
});

// POST /services — criar
router.post('/', authenticateToken, checkTrialStatus, (req, res) => {
  try {
    const db  = req.tenantDb;
    const uid = req.user.ownerId;
    ensureTable(db);
    const { nome, descricao, preco, categoria, tempo_estimado } = req.body;
    if (!nome) return res.status(400).json({ error: 'Nome é obrigatório' });
    const result = db.prepare(`
      INSERT INTO catalogo_servicos (usuario_id, nome, descricao, preco, categoria, tempo_estimado)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(uid, nome, descricao || null, parseFloat(preco) || 0, categoria || null, tempo_estimado || null);
    res.status(201).json({ id: result.lastInsertRowid, nome, descricao, preco: parseFloat(preco) || 0, categoria, tempo_estimado });
  } catch (e) {
    console.error('Erro ao criar serviço:', e);
    res.status(500).json({ error: 'Erro ao criar serviço' });
  }
});

// PUT /services/:id — atualizar
router.put('/:id', authenticateToken, checkTrialStatus, (req, res) => {
  try {
    const db  = req.tenantDb;
    const uid = req.user.ownerId;
    ensureTable(db);
    const svc = db.prepare('SELECT id FROM catalogo_servicos WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!svc) return res.status(404).json({ error: 'Serviço não encontrado' });
    const { nome, descricao, preco, categoria, tempo_estimado, ativo } = req.body;
    db.prepare(`
      UPDATE catalogo_servicos
      SET nome = ?, descricao = ?, preco = ?, categoria = ?, tempo_estimado = ?, ativo = ?, updated_at = datetime('now')
      WHERE id = ? AND usuario_id = ?
    `).run(nome, descricao || null, parseFloat(preco) || 0, categoria || null, tempo_estimado || null, ativo !== undefined ? ativo : 1, req.params.id, uid);
    res.json({ message: 'Serviço atualizado com sucesso' });
  } catch (e) {
    console.error('Erro ao atualizar serviço:', e);
    res.status(500).json({ error: 'Erro ao atualizar serviço' });
  }
});

// DELETE /services/:id — excluir (soft delete)
router.delete('/:id', authenticateToken, (req, res) => {
  try {
    const db  = req.tenantDb;
    const uid = req.user.ownerId;
    ensureTable(db);
    const svc = db.prepare('SELECT id FROM catalogo_servicos WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!svc) return res.status(404).json({ error: 'Serviço não encontrado' });
    db.prepare("UPDATE catalogo_servicos SET ativo = 0, updated_at = datetime('now') WHERE id = ? AND usuario_id = ?").run(req.params.id, uid);
    res.json({ message: 'Serviço removido' });
  } catch (e) {
    res.status(500).json({ error: 'Erro ao remover serviço' });
  }
});

export default router;
