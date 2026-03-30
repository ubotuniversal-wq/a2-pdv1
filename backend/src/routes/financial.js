import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import { checkTrialStatus } from '../middleware/checkTrialStatus.js';

const router = express.Router();

// ── GET /summary ─────────────────────────────────────────────────
router.get('/summary', authenticateToken, (req, res) => {
  try {
    const db = req.tenantDb;
    const uid = req.user.ownerId;
    const { mes, ano } = req.query;
    const m = mes || (new Date().getMonth() + 1).toString().padStart(2, '0');
    const a = ano || new Date().getFullYear().toString();
    const inicio = `${a}-${m}-01`;
    // Calcular último dia real do mês (corrige o bug dos 31 dias fixos)
    const ultimoDia = new Date(parseInt(a), parseInt(m), 0).getDate();
    const fim = `${a}-${m}-${String(ultimoDia).padStart(2, '0')}`;

    const entradas = db.prepare(`
      SELECT COALESCE(SUM(valor_total),0) as total FROM vendas
      WHERE usuario_id = ? AND status NOT IN ('cancelada','cancelado')
        AND DATE(data_venda) BETWEEN ? AND ?
    `).get(uid, inicio, fim);

    const entradasOS = db.prepare(`
      SELECT COALESCE(SUM(valor_total),0) as total FROM ordens_servico
      WHERE usuario_id = ? AND status IN ('concluido','entregue') AND venda_id IS NOT NULL
        AND DATE(data_entrada) BETWEEN ? AND ?
    `).get(uid, inicio, fim);

    const saidas = db.prepare(`
      SELECT COALESCE(SUM(valor),0) as total FROM contas_pagar
      WHERE usuario_id = ? AND status = 'pago'
        AND DATE(data_pagamento) BETWEEN ? AND ?
    `).get(uid, inicio, fim);

    const aReceber = db.prepare(`
      SELECT COALESCE(SUM(valor),0) as total, COUNT(*) as qtd
      FROM contas_receber WHERE usuario_id = ? AND status = 'pendente'
    `).get(uid);

    const aPagar = db.prepare(`
      SELECT COALESCE(SUM(valor),0) as total, COUNT(*) as qtd
      FROM contas_pagar WHERE usuario_id = ? AND status = 'pendente'
    `).get(uid);

    const hoje = new Date().toISOString().split('T')[0];
    const vencidosReceber = db.prepare(`
      SELECT COALESCE(SUM(valor),0) as total, COUNT(*) as qtd
      FROM contas_receber WHERE usuario_id = ? AND status = 'pendente'
        AND data_vencimento IS NOT NULL AND data_vencimento < ?
    `).get(uid, hoje);

    const vencidosPagar = db.prepare(`
      SELECT COALESCE(SUM(valor),0) as total, COUNT(*) as qtd
      FROM contas_pagar WHERE usuario_id = ? AND status = 'pendente' AND data_vencimento < ?
    `).get(uid, hoje);

    const totalEntradas = (entradas.total || 0) + (entradasOS.total || 0);
    const totalSaidas = saidas.total || 0;

    res.json({
      mes: m, ano: a,
      entradas: totalEntradas,
      saidas: totalSaidas,
      saldo: totalEntradas - totalSaidas,
      a_receber: { total: aReceber.total, qtd: aReceber.qtd },
      a_pagar: { total: aPagar.total, qtd: aPagar.qtd },
      vencidos: {
        total: (vencidosReceber.total || 0) + (vencidosPagar.total || 0),
        qtd: (vencidosReceber.qtd || 0) + (vencidosPagar.qtd || 0)
      }
    });
  } catch (e) {
    console.error('Erro ao buscar resumo financeiro:', e);
    res.status(500).json({ error: 'Erro ao gerar resumo financeiro' });
  }
});

// ── GET /cash-flow ────────────────────────────────────────────────
router.get('/cash-flow', authenticateToken, (req, res) => {
  try {
    const db = req.tenantDb;
    const uid = req.user.ownerId;
    const { mes, ano } = req.query;
    const m = mes || (new Date().getMonth() + 1).toString().padStart(2, '0');
    const a = ano || new Date().getFullYear().toString();
    const inicio = `${a}-${m}-01`;
    const ultimoDia = new Date(parseInt(a), parseInt(m), 0).getDate();
    const fim = `${a}-${m}-${String(ultimoDia).padStart(2, '0')}`;

    const vendas = db.prepare(`
      SELECT DATE(data_venda) as data, 'entrada' as tipo,
             'Venda #' || id as descricao, valor_total as valor,
             forma_pagamento, 'venda' as origem
      FROM vendas WHERE usuario_id = ? AND status NOT IN ('cancelada','cancelado')
        AND DATE(data_venda) BETWEEN ? AND ?
    `).all(uid, inicio, fim);

    const despesas = db.prepare(`
      SELECT DATE(data_pagamento) as data, 'saida' as tipo,
             descricao, valor, forma_pagamento, 'conta_pagar' as origem
      FROM contas_pagar WHERE usuario_id = ? AND status = 'pago'
        AND DATE(data_pagamento) BETWEEN ? AND ?
    `).all(uid, inicio, fim);

    const movimentos = [...vendas, ...despesas].sort((a, b) => a.data > b.data ? 1 : -1);
    let saldo = 0;
    const fluxo = movimentos.map(m => {
      saldo += m.tipo === 'entrada' ? m.valor : -m.valor;
      return { ...m, saldo_acumulado: saldo };
    });

    res.json({ mes: m, ano: a, fluxo, saldo_final: saldo });
  } catch (e) {
    console.error('Erro no fluxo de caixa:', e);
    res.status(500).json({ error: 'Erro ao gerar fluxo de caixa' });
  }
});

// ── GET /chart ────────────────────────────────────────────────────
router.get('/chart', authenticateToken, (req, res) => {
  try {
    const db = req.tenantDb;
    const uid = req.user.ownerId;
    const meses = [];

    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const m = (d.getMonth() + 1).toString().padStart(2, '0');
      const a = d.getFullYear().toString();
      const inicio = `${a}-${m}-01`;
      const ultimoDia = new Date(parseInt(a), parseInt(m), 0).getDate();
      const fim = `${a}-${m}-${String(ultimoDia).padStart(2, '0')}`;

      const receita = db.prepare(`
        SELECT COALESCE(SUM(valor_total),0) as total FROM vendas
        WHERE usuario_id = ? AND status NOT IN ('cancelada','cancelado')
          AND DATE(data_venda) BETWEEN ? AND ?
      `).get(uid, inicio, fim);

      const despesa = db.prepare(`
        SELECT COALESCE(SUM(valor),0) as total FROM contas_pagar
        WHERE usuario_id = ? AND status = 'pago'
          AND DATE(data_pagamento) BETWEEN ? AND ?
      `).get(uid, inicio, fim);

      meses.push({
        mes: `${m}/${a}`,
        label: d.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' }),
        receita: receita.total,
        despesa: despesa.total,
        lucro: receita.total - despesa.total
      });
    }
    res.json(meses);
  } catch (e) {
    res.status(500).json({ error: 'Erro ao gerar dados do gráfico' });
  }
});

// ── GET /closing-history ──────────────────────────────────────────
router.get('/closing-history', authenticateToken, (req, res) => {
  try {
    const db = req.tenantDb;
    const uid = req.user.ownerId;
    res.json(db.prepare('SELECT * FROM fechamentos_caixa WHERE usuario_id = ? ORDER BY data DESC LIMIT 30').all(uid));
  } catch (e) {
    res.status(500).json({ error: 'Erro ao buscar histórico' });
  }
});

// ── POST /closing ─────────────────────────────────────────────────
router.post('/closing', authenticateToken, checkTrialStatus, (req, res) => {
  try {
    const db = req.tenantDb;
    const uid = req.user.ownerId;
    const {
      data, saldo_abertura, saldo_fechamento, saldo_esperado,
      diferenca, total_vendas, qtd_vendas,
      total_dinheiro, total_pix, total_cartao, total_outros,
      observacoes, status
    } = req.body;

    if (!data) return res.status(400).json({ error: 'Data é obrigatória' });

    const result = db.prepare(`
      INSERT INTO fechamentos_caixa (
        usuario_id, data, saldo_abertura, saldo_fechamento, saldo_esperado,
        diferenca, total_vendas, qtd_vendas, total_dinheiro, total_pix,
        total_cartao, total_outros, observacoes, status
      ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    `).run(
      uid, data, saldo_abertura || 0, saldo_fechamento || 0, saldo_esperado || 0,
      diferenca || 0, total_vendas || 0, qtd_vendas || 0,
      total_dinheiro || 0, total_pix || 0, total_cartao || 0, total_outros || 0,
      observacoes || null, status || 'ok'
    );

    res.status(201).json({ id: result.lastInsertRowid, message: 'Fechamento salvo' });
  } catch (e) {
    console.error('Erro ao salvar fechamento:', e);
    res.status(500).json({ error: 'Erro ao salvar fechamento de caixa' });
  }
});

export default router;
