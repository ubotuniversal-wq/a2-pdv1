import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import { checkTrialStatus } from '../middleware/checkTrialStatus.js';

const router = express.Router();

router.get('/', authenticateToken, (req, res) => {
  try {
    const uid = req.user.ownerId;
    res.json(req.tenantDb.prepare('SELECT * FROM categorias WHERE usuario_id = ? ORDER BY nome').all(uid));
  } catch (e) {
    res.status(500).json({ error: 'Erro ao listar categorias' });
  }
});

router.post('/', authenticateToken, checkTrialStatus, (req, res) => {
  try {
    const uid = req.user.ownerId;
    const { nome, descricao, categoria_pai_id } = req.body;
    if (!nome) return res.status(400).json({ error: 'Nome é obrigatório' });
    const result = req.tenantDb.prepare('INSERT INTO categorias (usuario_id, nome, descricao, categoria_pai_id) VALUES (?, ?, ?, ?)')
      .run(uid, nome, descricao || null, categoria_pai_id || null);
    res.status(201).json({ message: 'Categoria criada', categoriaId: result.lastInsertRowid });
  } catch (e) {
    res.status(500).json({ error: 'Erro ao criar categoria' });
  }
});

router.put('/:id', authenticateToken, checkTrialStatus, (req, res) => {
  try {
    const uid = req.user.ownerId;
    const { nome, descricao, categoria_pai_id } = req.body;
    const c = req.tenantDb.prepare('SELECT id FROM categorias WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!c) return res.status(404).json({ error: 'Categoria não encontrada' });
    req.tenantDb.prepare('UPDATE categorias SET nome = ?, descricao = ?, categoria_pai_id = ? WHERE id = ? AND usuario_id = ?')
      .run(nome, descricao || null, categoria_pai_id || null, req.params.id, uid);
    res.json({ message: 'Categoria atualizada' });
  } catch (e) {
    res.status(500).json({ error: 'Erro ao atualizar categoria' });
  }
});

router.delete('/:id', authenticateToken, checkTrialStatus, (req, res) => {
  try {
    const uid = req.user.ownerId;
    const c = req.tenantDb.prepare('SELECT id FROM categorias WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!c) return res.status(404).json({ error: 'Categoria não encontrada' });
    req.tenantDb.prepare('DELETE FROM categorias WHERE id = ? AND usuario_id = ?').run(req.params.id, uid);
    res.json({ message: 'Categoria removida' });
  } catch (e) {
    res.status(500).json({ error: 'Erro ao remover categoria' });
  }
});

export default router;
