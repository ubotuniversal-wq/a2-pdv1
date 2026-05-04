import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import { checkTrialStatus } from '../middleware/checkTrialStatus.js';

const router = express.Router();

router.get('/', authenticateToken, (req, res) => {
  try {
    const db = req.tenantDb;
    const uid = req.user.ownerId;
    const { status, data_inicio, data_fim } = req.query;

    let q = `SELECT cp.*, f.nome as fornecedor_nome FROM contas_pagar cp
             LEFT JOIN fornecedores f ON cp.fornecedor_id = f.id WHERE cp.usuario_id = ?`;
    const p = [uid];

    if (status)      { q += ' AND cp.status = ?';              p.push(status); }
    if (data_inicio) { q += ' AND cp.data_vencimento >= ?';    p.push(data_inicio); }
    if (data_fim)    { q += ' AND cp.data_vencimento <= ?';    p.push(data_fim); }

    q += ' ORDER BY cp.data_vencimento ASC';
    res.json(db.prepare(q).all(...p));
  } catch (e) {
    console.error('Erro ao listar contas a pagar:', e);
    res.status(500).json({ error: 'Erro ao listar contas a pagar' });
  }
});

router.post('/', authenticateToken, checkTrialStatus, (req, res) => {
  try {
    const db = req.tenantDb;
    const uid = req.user.ownerId;
    const { fornecedor_id, descricao, valor, data_vencimento, categoria, forma_pagamento, observacoes } = req.body;

    if (!descricao || !valor || !data_vencimento) {
      return res.status(400).json({ error: 'Descrição, valor e data de vencimento são obrigatórios' });
    }

    const result = db.prepare(`
      INSERT INTO contas_pagar (usuario_id, fornecedor_id, descricao, valor, data_vencimento, categoria, forma_pagamento, observacoes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(uid, fornecedor_id || null, descricao, valor, data_vencimento, categoria || null, forma_pagamento || null, observacoes || null);

    res.status(201).json({ message: 'Conta a pagar criada com sucesso', contaId: result.lastInsertRowid });
  } catch (e) {
    console.error('Erro ao criar conta a pagar:', e);
    res.status(500).json({ error: 'Erro ao criar conta a pagar' });
  }
});

router.put('/:id', authenticateToken, checkTrialStatus, (req, res) => {
  try {
    const db = req.tenantDb;
    const uid = req.user.ownerId;
    const conta = db.prepare('SELECT id FROM contas_pagar WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!conta) return res.status(404).json({ error: 'Conta não encontrada' });

    const fields = ['fornecedor_id','descricao','valor','data_vencimento','status','categoria','forma_pagamento','observacoes'];
    const updates = []; const vals = [];
    fields.forEach(f => { if (req.body[f] !== undefined) { updates.push(`${f} = ?`); vals.push(req.body[f]); }});
    if (updates.length === 0) return res.status(400).json({ error: 'Nenhum campo para atualizar' });

    updates.push('updated_at = CURRENT_TIMESTAMP');
    vals.push(req.params.id, uid);
    db.prepare(`UPDATE contas_pagar SET ${updates.join(', ')} WHERE id = ? AND usuario_id = ?`).run(...vals);
    res.json({ message: 'Conta atualizada com sucesso' });
  } catch (e) {
    res.status(500).json({ error: 'Erro ao atualizar conta' });
  }
});

router.put('/:id/pay', authenticateToken, checkTrialStatus, (req, res) => {
  try {
    const db = req.tenantDb;
    const uid = req.user.ownerId;
    const { data_pagamento } = req.body;
    const conta = db.prepare('SELECT id FROM contas_pagar WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!conta) return res.status(404).json({ error: 'Conta não encontrada' });

    db.prepare("UPDATE contas_pagar SET status = 'pago', data_pagamento = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND usuario_id = ?")
      .run(data_pagamento || new Date().toISOString().split('T')[0], req.params.id, uid);

    res.json({ message: 'Conta marcada como paga' });
  } catch (e) {
    res.status(500).json({ error: 'Erro ao marcar conta como paga' });
  }
});

router.delete('/:id', authenticateToken, checkTrialStatus, (req, res) => {
  try {
    const db = req.tenantDb;
    const uid = req.user.ownerId;
    const conta = db.prepare('SELECT id FROM contas_pagar WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!conta) return res.status(404).json({ error: 'Conta não encontrada' });
    db.prepare('DELETE FROM contas_pagar WHERE id = ? AND usuario_id = ?').run(req.params.id, uid);
    res.json({ message: 'Conta deletada com sucesso' });
  } catch (e) {
    res.status(500).json({ error: 'Erro ao deletar conta' });
  }
});

export default router;
