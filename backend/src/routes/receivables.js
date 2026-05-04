import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import { checkTrialStatus } from '../middleware/checkTrialStatus.js';

const router = express.Router();

router.get('/', authenticateToken, (req, res) => {
  try {
    const db = req.tenantDb;
    const uid = req.user.ownerId;
    const { status, data_inicio, data_fim, cliente_id } = req.query;

    let q = `SELECT cr.*, c.nome as cliente_nome, c.telefone as cliente_telefone
             FROM contas_receber cr LEFT JOIN clientes c ON cr.cliente_id = c.id
             WHERE cr.usuario_id = ?`;
    const p = [uid];

    if (status)      { q += ' AND cr.status = ?';                        p.push(status); }
    if (cliente_id)  { q += ' AND cr.cliente_id = ?';                    p.push(cliente_id); }
    if (data_inicio) { q += ' AND DATE(cr.data_vencimento) >= ?';        p.push(data_inicio); }
    if (data_fim)    { q += ' AND DATE(cr.data_vencimento) <= ?';        p.push(data_fim); }

    q += ' ORDER BY cr.data_vencimento ASC, cr.created_at DESC';
    res.json(db.prepare(q).all(...p));
  } catch (e) {
    console.error('Erro ao listar contas a receber:', e);
    res.status(500).json({ error: 'Erro ao listar contas a receber' });
  }
});

router.post('/', authenticateToken, checkTrialStatus, (req, res) => {
  try {
    const db = req.tenantDb;
    const uid = req.user.ownerId;
    const { cliente_id, descricao, valor, data_vencimento, forma_pagamento, categoria, observacoes, origem } = req.body;

    if (!descricao || !valor) {
      return res.status(400).json({ error: 'Descrição e valor são obrigatórios' });
    }

    const result = db.prepare(`
      INSERT INTO contas_receber (usuario_id, cliente_id, descricao, valor, data_vencimento, forma_pagamento, categoria, observacoes, origem)
      VALUES (?,?,?,?,?,?,?,?,?)
    `).run(uid, cliente_id || null, descricao, valor, data_vencimento || null,
         forma_pagamento || null, categoria || 'Receita', observacoes || null, origem || 'Manual');

    res.status(201).json({ id: result.lastInsertRowid, message: 'Conta a receber criada' });
  } catch (e) {
    console.error('Erro ao criar conta a receber:', e);
    res.status(500).json({ error: 'Erro ao criar conta a receber' });
  }
});

router.put('/:id', authenticateToken, checkTrialStatus, (req, res) => {
  try {
    const db = req.tenantDb;
    const uid = req.user.ownerId;
    const conta = db.prepare('SELECT id FROM contas_receber WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!conta) return res.status(404).json({ error: 'Conta não encontrada' });

    const fields = ['descricao','valor','data_vencimento','forma_pagamento','categoria','observacoes','status'];
    const updates = []; const vals = [];
    fields.forEach(f => { if (req.body[f] !== undefined) { updates.push(`${f} = ?`); vals.push(req.body[f]); }});
    if (updates.length === 0) return res.status(400).json({ error: 'Nenhum campo para atualizar' });

    updates.push('updated_at = CURRENT_TIMESTAMP');
    vals.push(req.params.id, uid);
    db.prepare(`UPDATE contas_receber SET ${updates.join(', ')} WHERE id = ? AND usuario_id = ?`).run(...vals);
    res.json({ message: 'Conta atualizada' });
  } catch (e) {
    console.error('Erro ao atualizar conta a receber:', e);
    res.status(500).json({ error: 'Erro ao atualizar conta a receber' });
  }
});

router.put('/:id/receive', authenticateToken, checkTrialStatus, (req, res) => {
  try {
    const db = req.tenantDb;
    const uid = req.user.ownerId;
    const { data_recebimento, forma_pagamento } = req.body;
    const conta = db.prepare('SELECT id FROM contas_receber WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!conta) return res.status(404).json({ error: 'Conta não encontrada' });

    db.prepare(`
      UPDATE contas_receber SET status = 'recebido', data_recebimento = ?,
        forma_pagamento = COALESCE(?, forma_pagamento), updated_at = CURRENT_TIMESTAMP
      WHERE id = ? AND usuario_id = ?
    `).run(data_recebimento || new Date().toISOString().split('T')[0], forma_pagamento || null, req.params.id, uid);

    res.json({ message: 'Conta marcada como recebida' });
  } catch (e) {
    console.error('Erro ao receber conta:', e);
    res.status(500).json({ error: 'Erro ao marcar como recebida' });
  }
});

router.delete('/:id', authenticateToken, checkTrialStatus, (req, res) => {
  try {
    const db = req.tenantDb;
    const uid = req.user.ownerId;
    const conta = db.prepare('SELECT id FROM contas_receber WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!conta) return res.status(404).json({ error: 'Conta não encontrada' });
    db.prepare('DELETE FROM contas_receber WHERE id = ? AND usuario_id = ?').run(req.params.id, uid);
    res.json({ message: 'Conta excluída' });
  } catch (e) {
    console.error('Erro ao excluir conta a receber:', e);
    res.status(500).json({ error: 'Erro ao excluir conta a receber' });
  }
});

export default router;
