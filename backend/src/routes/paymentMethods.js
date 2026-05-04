import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import { checkTrialStatus } from '../middleware/checkTrialStatus.js';

const router = express.Router();

router.get('/', authenticateToken, (req, res) => {
  try {
    const uid = req.user.ownerId;
    const { ativo } = req.query;
    let q = 'SELECT * FROM formas_pagamento WHERE usuario_id = ?';
    const p = [uid];
    if (ativo !== undefined) { q += ' AND ativo = ?'; p.push(ativo === '1' || ativo === 'true' ? 1 : 0); }
    q += ' ORDER BY nome';
    res.json(req.tenantDb.prepare(q).all(...p));
  } catch (e) { res.status(500).json({ error: 'Erro ao listar formas de pagamento' }); }
});

router.post('/', authenticateToken, checkTrialStatus, (req, res) => {
  try {
    const uid = req.user.ownerId;
    const { nome, tipo } = req.body;
    if (!nome || !tipo) return res.status(400).json({ error: 'Nome e tipo são obrigatórios' });
    const validTipos = ['dinheiro','pix','debito','credito','boleto','transferencia','outros'];
    if (!validTipos.includes(tipo)) return res.status(400).json({ error: 'Tipo inválido' });
    const result = req.tenantDb.prepare('INSERT INTO formas_pagamento (usuario_id, nome, tipo) VALUES (?, ?, ?)').run(uid, nome, tipo);
    res.status(201).json({ message: 'Forma de pagamento criada', id: result.lastInsertRowid });
  } catch (e) { res.status(500).json({ error: 'Erro ao criar forma de pagamento' }); }
});

router.put('/:id', authenticateToken, checkTrialStatus, (req, res) => {
  try {
    const uid = req.user.ownerId;
    const fp = req.tenantDb.prepare('SELECT id FROM formas_pagamento WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!fp) return res.status(404).json({ error: 'Forma de pagamento não encontrada' });
    const { nome, tipo, ativo } = req.body;
    const updates = []; const vals = [];
    if (nome)  { updates.push('nome = ?');  vals.push(nome); }
    if (tipo)  { updates.push('tipo = ?');  vals.push(tipo); }
    if (ativo !== undefined) { updates.push('ativo = ?'); vals.push(ativo ? 1 : 0); }
    if (updates.length === 0) return res.status(400).json({ error: 'Nenhum campo para atualizar' });
    vals.push(req.params.id, uid);
    req.tenantDb.prepare(`UPDATE formas_pagamento SET ${updates.join(', ')} WHERE id = ? AND usuario_id = ?`).run(...vals);
    res.json({ message: 'Forma de pagamento atualizada' });
  } catch (e) { res.status(500).json({ error: 'Erro ao atualizar forma de pagamento' }); }
});

router.delete('/:id', authenticateToken, (req, res) => {
  try {
    const uid = req.user.ownerId;
    const fp = req.tenantDb.prepare('SELECT id FROM formas_pagamento WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!fp) return res.status(404).json({ error: 'Forma de pagamento não encontrada' });
    req.tenantDb.prepare('DELETE FROM formas_pagamento WHERE id = ? AND usuario_id = ?').run(req.params.id, uid);
    res.json({ message: 'Forma de pagamento removida' });
  } catch (e) { res.status(500).json({ error: 'Erro ao remover forma de pagamento' }); }
});

export default router;
