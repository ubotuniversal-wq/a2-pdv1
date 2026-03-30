import express from 'express';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

router.get('/', authenticateToken, (req, res) => {
  try {
    res.json(req.tenantDb.prepare('SELECT * FROM categorias ORDER BY nome').all());
  } catch (e) {
    res.status(500).json({ error: 'Erro ao listar categorias' });
  }
});

router.post('/', authenticateToken, (req, res) => {
  try {
    const { nome, descricao, categoria_pai_id } = req.body;
    if (!nome) return res.status(400).json({ error: 'Nome é obrigatório' });
    const result = req.tenantDb.prepare('INSERT INTO categorias (nome, descricao, categoria_pai_id) VALUES (?, ?, ?)')
      .run(nome, descricao || null, categoria_pai_id || null);
    res.status(201).json({ message: 'Categoria criada', categoriaId: result.lastInsertRowid });
  } catch (e) {
    res.status(500).json({ error: 'Erro ao criar categoria' });
  }
});

router.put('/:id', authenticateToken, (req, res) => {
  try {
    const { nome, descricao, categoria_pai_id } = req.body;
    const c = req.tenantDb.prepare('SELECT id FROM categorias WHERE id = ?').get(req.params.id);
    if (!c) return res.status(404).json({ error: 'Categoria não encontrada' });
    req.tenantDb.prepare('UPDATE categorias SET nome = ?, descricao = ?, categoria_pai_id = ? WHERE id = ?')
      .run(nome, descricao || null, categoria_pai_id || null, req.params.id);
    res.json({ message: 'Categoria atualizada' });
  } catch (e) {
    res.status(500).json({ error: 'Erro ao atualizar categoria' });
  }
});

router.delete('/:id', authenticateToken, (req, res) => {
  try {
    const c = req.tenantDb.prepare('SELECT id FROM categorias WHERE id = ?').get(req.params.id);
    if (!c) return res.status(404).json({ error: 'Categoria não encontrada' });
    req.tenantDb.prepare('DELETE FROM categorias WHERE id = ?').run(req.params.id);
    res.json({ message: 'Categoria removida' });
  } catch (e) {
    res.status(500).json({ error: 'Erro ao remover categoria' });
  }
});

export default router;
