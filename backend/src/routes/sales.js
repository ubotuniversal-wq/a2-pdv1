import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import { checkTrialStatus } from '../middleware/checkTrialStatus.js';
import { checkRole, limiteDescontoPorFuncao, requireManagerPassword } from '../middleware/checkRole.js';
import { generateReceipt } from '../utils/pdfGenerator.js';

const router = express.Router();

// ── POST / — Criar venda ──────────────────────────────────────────
router.post('/', authenticateToken, checkTrialStatus, (req, res) => {
  const { cliente_id, produtos, valor_total, forma_pagamento, desconto,
          forma_pagamento_id, maquininha_id, parcelas, taxa_aplicada,
          valor_liquido, funcionario_id, observacoes } = req.body;

  const uid = req.user.ownerId;
  const db = req.tenantDb;

  if (!produtos || !valor_total) {
    return res.status(400).json({ error: 'Produtos e valor total são obrigatórios' });
  }

  // Validar limite de desconto por função
  const limiteDesc = limiteDescontoPorFuncao(req.user.funcao, req.user.isEmployee);
  if (limiteDesc !== null && desconto && parseFloat(desconto) > limiteDesc) {
    return res.status(403).json({
      error: `Desconto máximo permitido para sua função é ${limiteDesc}%`,
      limite: limiteDesc
    });
  }

  const transaction = db.transaction(() => {
    let produtosArray;
    try { produtosArray = typeof produtos === 'string' ? JSON.parse(produtos) : produtos; }
    catch { throw new Error('Formato de produtos inválido'); }

    if (cliente_id) {
      const cliente = db.prepare('SELECT id FROM clientes WHERE id = ? AND usuario_id = ?').get(cliente_id, uid);
      if (!cliente) throw new Error('Cliente não encontrado');
    }

    for (const item of produtosArray) {
      if (!item.produto_id) continue;
      const prod = db.prepare('SELECT quantidade, usuario_id FROM estoque WHERE id = ?').get(item.produto_id);
      if (!prod) throw new Error(`Produto ${item.produto_id} não encontrado`);
      if (prod.usuario_id !== uid) throw new Error(`Produto ${item.produto_id} não pertence a esta loja`);
      if (prod.quantidade < item.quantidade) throw new Error(`Quantidade insuficiente do produto ${item.produto_id}`);
      db.prepare('UPDATE estoque SET quantidade = quantidade - ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
        .run(item.quantidade, item.produto_id);
    }

    const result = db.prepare(`
      INSERT INTO vendas (usuario_id, cliente_id, valor_total, produtos, desconto,
        forma_pagamento, forma_pagamento_id, maquininha_id, parcelas, taxa_aplicada,
        valor_liquido, funcionario_id, observacoes, status)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,'concluida')
    `).run(uid, cliente_id || null, valor_total, JSON.stringify(produtosArray),
         desconto || 0, forma_pagamento || null, forma_pagamento_id || null,
         maquininha_id || null, parcelas || 1, taxa_aplicada || 0,
         valor_liquido || null, funcionario_id || null, observacoes || null);

    const vendaId = result.lastInsertRowid;

    // Criar conta a receber DENTRO da transação (corrige bug anterior)
    const clienteNome = cliente_id
      ? (db.prepare('SELECT nome FROM clientes WHERE id = ?').get(cliente_id)?.nome || 'Consumidor Final')
      : 'Consumidor Final';

    db.prepare(`
      INSERT INTO contas_receber (usuario_id, cliente_id, descricao, valor, data_vencimento,
        data_recebimento, status, forma_pagamento, categoria, origem, venda_id)
      VALUES (?,?,?,?,date('now'),date('now'),'recebido',?,'Venda Produto','Venda #'||?,?)
    `).run(uid, cliente_id || null, `Venda - ${clienteNome}`, valor_total,
         forma_pagamento || null, vendaId, vendaId);

    return vendaId;
  });

  try {
    const vendaId = transaction();
    res.status(201).json({ message: 'Venda registrada com sucesso', vendaId });
  } catch (error) {
    console.error('Erro ao criar venda:', error);
    res.status(500).json({ error: error.message || 'Erro ao registrar venda' });
  }
});

// ── GET / — Listar vendas ─────────────────────────────────────────
router.get('/', authenticateToken, (req, res) => {
  try {
    const db = req.tenantDb;
    const uid = req.user.ownerId;
    const { data_inicio, data_fim, status, page = 1, limit = 50 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    let q = `SELECT v.*, c.nome as cliente_nome FROM vendas v
             LEFT JOIN clientes c ON v.cliente_id = c.id WHERE v.usuario_id = ?`;
    const p = [uid];

    if (data_inicio) { q += ' AND DATE(v.data_venda) >= ?'; p.push(data_inicio); }
    if (data_fim)    { q += ' AND DATE(v.data_venda) <= ?'; p.push(data_fim); }
    if (status)      { q += ' AND v.status = ?';            p.push(status); }

    q += ` ORDER BY v.data_venda DESC LIMIT ? OFFSET ?`;
    p.push(parseInt(limit), offset);

    const vendas = db.prepare(q).all(...p).map(v => ({
      ...v,
      produtos: (() => { try { return JSON.parse(v.produtos || '[]'); } catch { return []; } })()
    }));

    res.json(vendas);
  } catch (e) {
    console.error('Erro ao listar vendas:', e);
    res.status(500).json({ error: 'Erro ao listar vendas' });
  }
});

// ── GET /receipt/:id — PDF ────────────────────────────────────────
router.get('/receipt/:id', authenticateToken, async (req, res) => {
  try {
    const db = req.tenantDb;
    const uid = req.user.ownerId;
    const venda = db.prepare('SELECT id FROM vendas WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!venda) return res.status(404).json({ error: 'Venda não encontrada' });

    const pdfBuffer = await generateReceipt(req.params.id, db);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=recibo-${req.params.id}.pdf`);
    res.send(pdfBuffer);
  } catch (e) {
    console.error('Erro ao gerar recibo:', e);
    res.status(500).json({ error: 'Erro ao gerar recibo' });
  }
});

// ── GET /:id ──────────────────────────────────────────────────────
router.get('/:id', authenticateToken, (req, res) => {
  try {
    const db = req.tenantDb;
    const uid = req.user.ownerId;
    const venda = db.prepare(`
      SELECT v.*, c.nome as cliente_nome FROM vendas v
      LEFT JOIN clientes c ON v.cliente_id = c.id
      WHERE v.id = ? AND v.usuario_id = ?
    `).get(req.params.id, uid);

    if (!venda) return res.status(404).json({ error: 'Venda não encontrada' });

    try { venda.produtos = JSON.parse(venda.produtos || '[]'); }
    catch { venda.produtos = []; }

    res.json(venda);
  } catch (e) {
    console.error('Erro ao buscar venda:', e);
    res.status(500).json({ error: 'Erro ao buscar venda' });
  }
});

// ── PUT /:id — Atualizar venda ────────────────────────────────────
router.put('/:id', authenticateToken, checkRole(['gerente']), (req, res) => {
  try {
    const db = req.tenantDb;
    const uid = req.user.ownerId;
    const venda = db.prepare('SELECT id FROM vendas WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!venda) return res.status(404).json({ error: 'Venda não encontrada' });

    const { cliente_id, produtos, valor_total, status } = req.body;
    const updates = []; const vals = [];

    if (cliente_id !== undefined) { updates.push('cliente_id = ?'); vals.push(cliente_id); }
    if (produtos) { updates.push('produtos = ?'); vals.push(JSON.stringify(produtos)); }
    if (valor_total) { updates.push('valor_total = ?'); vals.push(valor_total); }
    if (status) { updates.push('status = ?'); vals.push(status); }

    if (updates.length === 0) return res.status(400).json({ error: 'Nenhum campo para atualizar' });

    updates.push('updated_at = CURRENT_TIMESTAMP');
    vals.push(req.params.id);
    db.prepare(`UPDATE vendas SET ${updates.join(', ')} WHERE id = ?`).run(...vals);
    res.json({ message: 'Venda atualizada com sucesso' });
  } catch (e) {
    console.error('Erro ao atualizar venda:', e);
    res.status(500).json({ error: 'Erro ao atualizar venda' });
  }
});

// ── DELETE /:id ───────────────────────────────────────────────────
router.delete('/:id', authenticateToken, checkRole(['gerente']), requireManagerPassword, (req, res) => {
  try {
    const db = req.tenantDb;
    const uid = req.user.ownerId;

    const venda = db.prepare('SELECT id, produtos FROM vendas WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!venda) return res.status(404).json({ error: 'Venda não encontrada' });

    const deleteTransaction = db.transaction(() => {
      // 1. Restaurar estoque de cada produto da venda
      let produtosArray = [];
      try { produtosArray = typeof venda.produtos === 'string' ? JSON.parse(venda.produtos) : (venda.produtos || []); }
      catch { produtosArray = []; }

      for (const item of produtosArray) {
        if (!item.produto_id || !item.quantidade) continue;
        // Verifica se o produto ainda existe no estoque e pertence ao tenant
        const prod = db.prepare('SELECT id FROM estoque WHERE id = ? AND usuario_id = ?').get(item.produto_id, uid);
        if (prod) {
          db.prepare('UPDATE estoque SET quantidade = quantidade + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
            .run(item.quantidade, item.produto_id);
        }
      }

      // 2. Remover conta a receber associada (se existir)
      db.prepare('DELETE FROM contas_receber WHERE venda_id = ?').run(req.params.id);

      // 3. Deletar a venda
      db.prepare('DELETE FROM vendas WHERE id = ?').run(req.params.id);
    });

    deleteTransaction();
    res.json({ message: 'Venda deletada e estoque restaurado com sucesso' });
  } catch (e) {
    console.error('Erro ao deletar venda:', e);
    res.status(500).json({ error: 'Erro ao deletar venda' });
  }
});



export default router;
