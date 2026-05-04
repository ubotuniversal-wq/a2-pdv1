import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import { checkTrialStatus } from '../middleware/checkTrialStatus.js';

const router = express.Router();

router.get('/', authenticateToken, (req, res) => {
  try {
    const uid = req.user.ownerId;
    const { ativo } = req.query;
    let q = 'SELECT * FROM maquininhas WHERE usuario_id = ?';
    const p = [uid];
    if (ativo !== undefined) { q += ' AND ativo = ?'; p.push(ativo === '1' || ativo === 'true' ? 1 : 0); }
    q += ' ORDER BY nome';
    res.json(req.tenantDb.prepare(q).all(...p));
  } catch (e) { res.status(500).json({ error: 'Erro ao listar maquininhas' }); }
});

router.post('/', authenticateToken, checkTrialStatus, (req, res) => {
  try {
    const uid = req.user.ownerId;
    const { nome, taxa_debito, taxa_credito_vista, taxa_credito_2x, taxa_credito_3x,
            taxa_credito_4x, taxa_credito_5x, taxa_credito_6x, taxa_credito_7x,
            taxa_credito_8x, taxa_credito_9x, taxa_credito_10x, taxa_credito_11x, taxa_credito_12x } = req.body;
    if (!nome) return res.status(400).json({ error: 'Nome é obrigatório' });
    const result = req.tenantDb.prepare(`
      INSERT INTO maquininhas (usuario_id, nome, taxa_debito, taxa_credito_vista,
        taxa_credito_2x, taxa_credito_3x, taxa_credito_4x, taxa_credito_5x, taxa_credito_6x,
        taxa_credito_7x, taxa_credito_8x, taxa_credito_9x, taxa_credito_10x, taxa_credito_11x, taxa_credito_12x)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    `).run(uid, nome, taxa_debito||0, taxa_credito_vista||0, taxa_credito_2x||0, taxa_credito_3x||0,
          taxa_credito_4x||0, taxa_credito_5x||0, taxa_credito_6x||0, taxa_credito_7x||0,
          taxa_credito_8x||0, taxa_credito_9x||0, taxa_credito_10x||0, taxa_credito_11x||0, taxa_credito_12x||0);
    res.status(201).json({ message: 'Maquininha cadastrada', maquininhaId: result.lastInsertRowid });
  } catch (e) { res.status(500).json({ error: 'Erro ao cadastrar maquininha' }); }
});

router.put('/:id', authenticateToken, checkTrialStatus, (req, res) => {
  try {
    const uid = req.user.ownerId;
    const m = req.tenantDb.prepare('SELECT id FROM maquininhas WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!m) return res.status(404).json({ error: 'Maquininha não encontrada' });
    const fields = ['nome','taxa_debito','taxa_credito_vista','taxa_credito_2x','taxa_credito_3x',
                    'taxa_credito_4x','taxa_credito_5x','taxa_credito_6x','taxa_credito_7x',
                    'taxa_credito_8x','taxa_credito_9x','taxa_credito_10x','taxa_credito_11x','taxa_credito_12x','ativo'];
    const updates = []; const vals = [];
    fields.forEach(f => { if (req.body[f] !== undefined) { updates.push(`${f} = ?`); vals.push(req.body[f]); }});
    if (updates.length === 0) return res.status(400).json({ error: 'Nenhum campo para atualizar' });
    vals.push(req.params.id, uid);
    req.tenantDb.prepare(`UPDATE maquininhas SET ${updates.join(', ')} WHERE id = ? AND usuario_id = ?`).run(...vals);
    res.json({ message: 'Maquininha atualizada' });
  } catch (e) { res.status(500).json({ error: 'Erro ao atualizar maquininha' }); }
});

router.delete('/:id', authenticateToken, (req, res) => {
  try {
    const uid = req.user.ownerId;
    const m = req.tenantDb.prepare('SELECT id FROM maquininhas WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!m) return res.status(404).json({ error: 'Maquininha não encontrada' });
    req.tenantDb.prepare('DELETE FROM maquininhas WHERE id = ? AND usuario_id = ?').run(req.params.id, uid);
    res.json({ message: 'Maquininha removida' });
  } catch (e) { res.status(500).json({ error: 'Erro ao remover maquininha' }); }
});

export default router;
