import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import { checkTrialStatus } from '../middleware/checkTrialStatus.js';
import { checkRole } from '../middleware/checkRole.js';

const router = express.Router();

// Migração segura da tabela tarefas
const migrarTabelaTarefas = (db) => {
  db.prepare(`
    CREATE TABLE IF NOT EXISTS tarefas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER NOT NULL,
      titulo TEXT NOT NULL,
      descricao TEXT,
      atribuido_a INTEGER,
      os_id INTEGER,
      status TEXT DEFAULT 'pendente',
      prioridade TEXT DEFAULT 'normal',
      data_vencimento TEXT,
      criado_por INTEGER,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `).run();
};

// GET / — listar tarefas
router.get('/', authenticateToken, (req, res) => {
  try {
    const db = req.tenantDb;
    migrarTabelaTarefas(db);
    const uid = req.user.ownerId;
    const { status, atribuido_a, os_id } = req.query;

    let q = `
      SELECT t.*,
             f.nome  AS atribuido_nome,
             os.numero_os,
             os.modelo    AS os_modelo
      FROM tarefas t
      LEFT JOIN funcionarios  f  ON t.atribuido_a = f.id
      LEFT JOIN ordens_servico os ON t.os_id      = os.id
      WHERE t.usuario_id = ?
    `;
    const p = [uid];

    if (status)      { q += ' AND t.status = ?';      p.push(status); }
    if (atribuido_a) { q += ' AND t.atribuido_a = ?'; p.push(atribuido_a); }
    if (os_id)       { q += ' AND t.os_id = ?';       p.push(os_id); }

    q += ' ORDER BY CASE t.prioridade WHEN \'urgente\' THEN 1 WHEN \'alta\' THEN 2 WHEN \'normal\' THEN 3 ELSE 4 END, t.created_at DESC';

    res.json(db.prepare(q).all(...p));
  } catch (e) {
    console.error('Erro ao listar tarefas:', e);
    res.status(500).json({ error: 'Erro ao listar tarefas' });
  }
});

// GET /:id — buscar tarefa
router.get('/:id', authenticateToken, (req, res) => {
  try {
    const db = req.tenantDb;
    const uid = req.user.ownerId;
    const t = db.prepare(`
      SELECT t.*, f.nome AS atribuido_nome, os.numero_os, os.modelo AS os_modelo
      FROM tarefas t
      LEFT JOIN funcionarios f ON t.atribuido_a = f.id
      LEFT JOIN ordens_servico os ON t.os_id = os.id
      WHERE t.id = ? AND t.usuario_id = ?
    `).get(req.params.id, uid);
    if (!t) return res.status(404).json({ error: 'Tarefa não encontrada' });
    res.json(t);
  } catch (e) {
    res.status(500).json({ error: 'Erro ao buscar tarefa' });
  }
});

// POST / — criar tarefa
router.post('/', authenticateToken, checkTrialStatus, (req, res) => {
  try {
    const db = req.tenantDb;
    migrarTabelaTarefas(db);
    const uid = req.user.ownerId;
    const { titulo, descricao, atribuido_a, os_id, status, prioridade, data_vencimento } = req.body;
    if (!titulo) return res.status(400).json({ error: 'Título é obrigatório' });
    const r = db.prepare(`
      INSERT INTO tarefas (usuario_id, titulo, descricao, atribuido_a, os_id, status, prioridade, data_vencimento, criado_por)
      VALUES (?,?,?,?,?,?,?,?,?)
    `).run(uid, titulo, descricao||null, atribuido_a||null, os_id||null, status||'pendente', prioridade||'normal', data_vencimento||null, uid);
    res.status(201).json({ id: r.lastInsertRowid, message: 'Tarefa criada com sucesso' });
  } catch (e) {
    console.error('Erro ao criar tarefa:', e);
    res.status(500).json({ error: 'Erro ao criar tarefa: ' + e.message });
  }
});

// PUT /:id — editar tarefa
router.put('/:id', authenticateToken, (req, res) => {
  try {
    const db = req.tenantDb;
    const uid = req.user.ownerId;
    const { titulo, descricao, atribuido_a, os_id, status, prioridade, data_vencimento } = req.body;
    const t = db.prepare('SELECT id FROM tarefas WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!t) return res.status(404).json({ error: 'Tarefa não encontrada' });
    db.prepare(`
      UPDATE tarefas SET titulo=?, descricao=?, atribuido_a=?, os_id=?, status=?, prioridade=?, data_vencimento=?, updated_at=CURRENT_TIMESTAMP
      WHERE id = ? AND usuario_id = ?
    `).run(titulo, descricao||null, atribuido_a||null, os_id||null, status||'pendente', prioridade||'normal', data_vencimento||null, req.params.id, uid);
    res.json({ message: 'Tarefa atualizada' });
  } catch (e) {
    res.status(500).json({ error: 'Erro ao atualizar tarefa' });
  }
});

// PATCH /:id/status — atualizar status rápido (drag Kanban)
router.patch('/:id/status', authenticateToken, (req, res) => {
  try {
    const db = req.tenantDb;
    const uid = req.user.ownerId;
    const { status } = req.body;
    const t = db.prepare('SELECT id FROM tarefas WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!t) return res.status(404).json({ error: 'Tarefa não encontrada' });
    db.prepare('UPDATE tarefas SET status=?, updated_at=CURRENT_TIMESTAMP WHERE id=? AND usuario_id=?')
      .run(status, req.params.id, uid);
    res.json({ message: 'Status atualizado' });
  } catch (e) {
    res.status(500).json({ error: 'Erro ao atualizar status' });
  }
});

// DELETE /:id — excluir tarefa
router.delete('/:id', authenticateToken, (req, res) => {
  try {
    const db = req.tenantDb;
    const uid = req.user.ownerId;
    const t = db.prepare('SELECT id FROM tarefas WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!t) return res.status(404).json({ error: 'Tarefa não encontrada' });
    db.prepare('DELETE FROM tarefas WHERE id = ? AND usuario_id = ?').run(req.params.id, uid);
    res.json({ message: 'Tarefa removida' });
  } catch (e) {
    res.status(500).json({ error: 'Erro ao remover tarefa' });
  }
});

export default router;
