import express from 'express';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// ── Helpers de período ────────────────────────────────────────────
function getDateRange(period) {
  const now = new Date();
  const hoje = now.toISOString().split('T')[0];
  let inicio, fim;

  if (period === 'daily') {
    inicio = hoje;
    fim = hoje;
  } else if (period === 'weekly') {
    const d = new Date(now);
    d.setDate(d.getDate() - 6);
    inicio = d.toISOString().split('T')[0];
    fim = hoje;
  } else {
    // monthly (padrão)
    const m = (now.getMonth() + 1).toString().padStart(2, '0');
    const a = now.getFullYear().toString();
    const ultimoDia = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    inicio = `${a}-${m}-01`;
    fim   = `${a}-${m}-${String(ultimoDia).padStart(2, '0')}`;
  }

  // Período anterior (mesmo intervalo, antes do atual)
  const dias = Math.ceil((new Date(fim) - new Date(inicio)) / 86400000) + 1;
  const dAnt = new Date(inicio);
  dAnt.setDate(dAnt.getDate() - dias);
  const dAntFim = new Date(inicio);
  dAntFim.setDate(dAntFim.getDate() - 1);

  return {
    inicio,
    fim,
    inicioAnterior: dAnt.toISOString().split('T')[0],
    fimAnterior:    dAntFim.toISOString().split('T')[0],
    hoje,
  };
}

// ── /analytics/sales ──────────────────────────────────────────────
router.get('/sales', authenticateToken, (req, res) => {
  try {
    const db  = req.tenantDb;
    const uid = req.user.ownerId;
    const { period = 'monthly' } = req.query;
    const { inicio, fim, inicioAnterior, fimAnterior } = getDateRange(period);

    const resumo = db.prepare(`
      SELECT
        COUNT(*) as total_vendas,
        COALESCE(SUM(valor_total), 0) as receita_total,
        COALESCE(AVG(valor_total), 0) as ticket_medio
      FROM vendas
      WHERE usuario_id = ?
        AND DATE(data_venda) BETWEEN ? AND ?
        AND status NOT IN ('cancelada','cancelado')
    `).get(uid, inicio, fim);

    const resumo_anterior = db.prepare(`
      SELECT
        COUNT(*) as total_vendas,
        COALESCE(SUM(valor_total), 0) as receita_total
      FROM vendas
      WHERE usuario_id = ?
        AND DATE(data_venda) BETWEEN ? AND ?
        AND status NOT IN ('cancelada','cancelado')
    `).get(uid, inicioAnterior, fimAnterior);

    const porDia = db.prepare(`
      SELECT
        DATE(data_venda) as data,
        COUNT(*) as quantidade,
        COALESCE(SUM(valor_total), 0) as total
      FROM vendas
      WHERE usuario_id = ?
        AND DATE(data_venda) BETWEEN ? AND ?
        AND status NOT IN ('cancelada','cancelado')
      GROUP BY DATE(data_venda)
      ORDER BY data ASC
    `).all(uid, inicio, fim);

    const recentes = db.prepare(`
      SELECT id, valor_total, data_venda, status, forma_pagamento
      FROM vendas
      WHERE usuario_id = ?
      ORDER BY data_venda DESC
      LIMIT 5
    `).all(uid);

    res.json({ resumo, resumo_anterior, porDia, recentes });
  } catch (e) {
    console.error('Erro em /analytics/sales:', e);
    res.status(500).json({ error: 'Erro ao gerar analytics de vendas', detail: e.message });
  }
});

// ── /analytics/stock ──────────────────────────────────────────────
// Schema real: id, usuario_id, produto, descricao, categoria_id,
//              quantidade, preco_unitario, preco_venda, codigo_barras,
//              imagem_url, imei, cor, armazenamento, tipo, estoque_minimo,
//              marca, compatibilidade, updated_at, na_vitrine
router.get('/stock', authenticateToken, (req, res) => {
  try {
    const db  = req.tenantDb;
    const uid = req.user.ownerId;

    const estatisticas = db.prepare(`
      SELECT
        COUNT(*)                                    as total_produtos,
        COALESCE(SUM(quantidade), 0)                as total_itens,
        COALESCE(SUM(quantidade * preco_unitario), 0) as valor_total_estoque,
        COALESCE(SUM(quantidade * preco_venda), 0)  as valor_venda_estoque,
        COUNT(CASE WHEN quantidade <= estoque_minimo AND estoque_minimo > 0 AND quantidade > 0 THEN 1 END) as produtos_baixo_estoque,
        COUNT(CASE WHEN quantidade = 0 THEN 1 END)  as produtos_sem_estoque
      FROM estoque
      WHERE usuario_id = ?
    `).get(uid);

    // Produtos com estoque baixo — usa coluna 'produto' como nome
    const estoque_baixo = db.prepare(`
      SELECT produto as produto, quantidade, estoque_minimo, tipo as categoria
      FROM estoque
      WHERE usuario_id = ?
        AND estoque_minimo > 0
        AND quantidade <= estoque_minimo
      ORDER BY quantidade ASC
      LIMIT 10
    `).all(uid);

    // Top por valor em estoque
    const top_valor = db.prepare(`
      SELECT produto as produto, quantidade, preco_venda,
             (quantidade * preco_venda) as valor_total
      FROM estoque
      WHERE usuario_id = ? AND quantidade > 0
      ORDER BY valor_total DESC
      LIMIT 5
    `).all(uid);

    // Por tipo (equivalente a categoria)
    const porCategoria = db.prepare(`
      SELECT
        COALESCE(tipo, 'Sem categoria') as categoria,
        COUNT(*) as total,
        COALESCE(SUM(quantidade), 0) as quantidade
      FROM estoque
      WHERE usuario_id = ?
      GROUP BY tipo
      ORDER BY quantidade DESC
      LIMIT 6
    `).all(uid);

    res.json({ estatisticas, estoque_baixo, top_valor, porCategoria });
  } catch (e) {
    console.error('Erro em /analytics/stock:', e);
    res.status(500).json({ error: 'Erro ao gerar analytics de estoque', detail: e.message });
  }
});

// ── /analytics/financial ──────────────────────────────────────────
router.get('/financial', authenticateToken, (req, res) => {
  try {
    const db  = req.tenantDb;
    const uid = req.user.ownerId;
    const { period = 'monthly' } = req.query;
    const { inicio, fim, hoje } = getDateRange(period);

    const d7 = new Date();
    d7.setDate(d7.getDate() - 6);
    const inicioSemana = d7.toISOString().split('T')[0];

    // Receita do dia
    const vendas_dia = db.prepare(`
      SELECT COALESCE(SUM(valor_total), 0) as total, COUNT(*) as qtd
      FROM vendas
      WHERE usuario_id = ? AND DATE(data_venda) = ?
        AND status NOT IN ('cancelada','cancelado')
    `).get(uid, hoje);

    // Receita da semana
    const vendas_semana = db.prepare(`
      SELECT COALESCE(SUM(valor_total), 0) as total, COUNT(*) as qtd
      FROM vendas
      WHERE usuario_id = ? AND DATE(data_venda) BETWEEN ? AND ?
        AND status NOT IN ('cancelada','cancelado')
    `).get(uid, inicioSemana, hoje);

    // Despenas do dia (contas_pagar) — tratado com try/catch por segurança
    let despesa_dia = 0, despesa_semana = 0;
    try {
      // contas_pagar: id,usuario_id,fornecedor_id,descricao,valor,data_vencimento,data_pagamento,status,...
      despesa_dia = db.prepare(`
        SELECT COALESCE(SUM(valor), 0) as total
        FROM contas_pagar
        WHERE usuario_id = ? AND DATE(data_pagamento) = ? AND status = 'pago'
      `).get(uid, hoje)?.total || 0;

      despesa_semana = db.prepare(`
        SELECT COALESCE(SUM(valor), 0) as total
        FROM contas_pagar
        WHERE usuario_id = ? AND DATE(data_pagamento) BETWEEN ? AND ? AND status = 'pago'
      `).get(uid, inicioSemana, hoje)?.total || 0;
    } catch (_) {}

    // Contagens
    const total_clientes = db.prepare('SELECT COUNT(*) as total FROM clientes WHERE usuario_id = ?').get(uid)?.total || 0;

    let total_ordens = 0, total_servicos = 0, total_garantias = 0;
    try { total_ordens = db.prepare('SELECT COUNT(*) as total FROM ordens_servico WHERE usuario_id = ?').get(uid)?.total || 0; } catch (_) {}
    try { total_servicos = db.prepare("SELECT COUNT(*) as total FROM ordens_servico WHERE usuario_id = ? AND status IN ('concluido','entregue')").get(uid)?.total || 0; } catch (_) {}
    try { total_garantias = db.prepare('SELECT COUNT(*) as total FROM garantias WHERE usuario_id = ?').get(uid)?.total || 0; } catch (_) {}

    // Receita do período selecionado
    const receita_periodo = db.prepare(`
      SELECT COALESCE(SUM(valor_total), 0) as total
      FROM vendas
      WHERE usuario_id = ? AND DATE(data_venda) BETWEEN ? AND ?
        AND status NOT IN ('cancelada','cancelado')
    `).get(uid, inicio, fim)?.total || 0;

    let despesa_periodo = 0;
    try {
      despesa_periodo = db.prepare(`
        SELECT COALESCE(SUM(valor), 0) as total
        FROM contas_pagar
        WHERE usuario_id = ? AND DATE(data_pagamento) BETWEEN ? AND ? AND status = 'pago'
      `).get(uid, inicio, fim)?.total || 0;
    } catch (_) {}

    const receita_dia     = vendas_dia.total;
    const lucro_dia       = receita_dia - despesa_dia;
    const lucro_semana    = vendas_semana.total - despesa_semana;
    const ticket_medio_dia    = vendas_dia.qtd > 0 ? receita_dia / vendas_dia.qtd : 0;
    const ticket_medio_semana = vendas_semana.qtd > 0 ? vendas_semana.total / vendas_semana.qtd : 0;

    res.json({
      receita_dia,
      despesa_dia,
      lucro_dia,
      lucro_semana,
      ticket_medio_dia,
      ticket_medio_semana,
      receita_periodo,
      despesa_periodo,
      lucro_periodo: receita_periodo - despesa_periodo,
      total_clientes,
      total_ordens,
      total_servicos,
      total_garantias,
      variacao_receita: null,
    });
  } catch (e) {
    console.error('Erro em /analytics/financial:', e);
    res.status(500).json({ error: 'Erro ao gerar analytics financeiro', detail: e.message });
  }
});

// ── /analytics/dashboard (legado) ────────────────────────────────
router.get('/dashboard', authenticateToken, (req, res) => {
  try {
    const db  = req.tenantDb;
    const uid = req.user.ownerId;
    const hoje = new Date().toISOString().split('T')[0];
    const m = (new Date().getMonth() + 1).toString().padStart(2, '0');
    const a = new Date().getFullYear().toString();
    const iniciomes = `${a}-${m}-01`;
    const ultimoDia = new Date(parseInt(a), parseInt(m), 0).getDate();
    const fimmes = `${a}-${m}-${String(ultimoDia).padStart(2, '0')}`;

    const vendasHoje = db.prepare("SELECT COUNT(*) as qtd, COALESCE(SUM(valor_total),0) as total FROM vendas WHERE usuario_id = ? AND DATE(data_venda) = ? AND status NOT IN ('cancelada','cancelado')").get(uid, hoje);
    const vendasMes  = db.prepare("SELECT COUNT(*) as qtd, COALESCE(SUM(valor_total),0) as total FROM vendas WHERE usuario_id = ? AND DATE(data_venda) BETWEEN ? AND ? AND status NOT IN ('cancelada','cancelado')").get(uid, iniciomes, fimmes);
    const totalClientes = db.prepare('SELECT COUNT(*) as qtd FROM clientes WHERE usuario_id = ?').get(uid);

    let osAbertas = { qtd: 0 }, aPagar = { total: 0 }, aReceber = { total: 0 };
    try { osAbertas = db.prepare("SELECT COUNT(*) as qtd FROM ordens_servico WHERE usuario_id = ? AND status IN ('aguardando','em_analise','aprovado','em_andamento')").get(uid); } catch (_) {}
    try { aPagar = db.prepare("SELECT COALESCE(SUM(valor),0) as total FROM contas_pagar WHERE usuario_id = ? AND status = 'pendente'").get(uid); } catch (_) {}
    try { aReceber = db.prepare("SELECT COALESCE(SUM(valor),0) as total FROM contas_receber WHERE usuario_id = ? AND status = 'pendente'").get(uid); } catch (_) {}

    res.json({
      vendas_hoje: { qtd: vendasHoje.qtd, total: vendasHoje.total },
      vendas_mes:  { qtd: vendasMes.qtd,  total: vendasMes.total },
      os_abertas:  osAbertas.qtd,
      total_clientes: totalClientes.qtd,
      a_receber: aReceber.total,
      a_pagar:   aPagar.total,
    });
  } catch (e) {
    console.error('Erro no analytics/dashboard:', e);
    res.status(500).json({ error: 'Erro ao gerar analytics' });
  }
});

// ── /analytics/sales-chart ────────────────────────────────────────
router.get('/sales-chart', authenticateToken, (req, res) => {
  try {
    const db  = req.tenantDb;
    const uid = req.user.ownerId;
    const { periodo = '30' } = req.query;
    const daysBack = parseInt(periodo);
    const d = new Date();
    d.setDate(d.getDate() - daysBack);
    const inicio = d.toISOString().split('T')[0];
    const hoje   = new Date().toISOString().split('T')[0];

    const dados = db.prepare(`
      SELECT DATE(data_venda) as data, COUNT(*) as qtd, COALESCE(SUM(valor_total),0) as total
      FROM vendas
      WHERE usuario_id = ? AND DATE(data_venda) BETWEEN ? AND ?
        AND status NOT IN ('cancelada','cancelado')
      GROUP BY DATE(data_venda)
      ORDER BY data
    `).all(uid, inicio, hoje);

    res.json(dados);
  } catch (e) {
    res.status(500).json({ error: 'Erro ao gerar gráfico de vendas' });
  }
});

// ── /analytics/top-products ───────────────────────────────────────
router.get('/top-products', authenticateToken, (req, res) => {
  try {
    const db  = req.tenantDb;
    const uid = req.user.ownerId;
    const vendas = db.prepare("SELECT produtos FROM vendas WHERE usuario_id = ? AND status NOT IN ('cancelada','cancelado') ORDER BY data_venda DESC LIMIT 200").all(uid);

    const produtosCount = {};
    vendas.forEach(v => {
      try {
        const prods = JSON.parse(v.produtos || '[]');
        prods.forEach(p => {
          const key = p.nome || p.produto || 'Desconhecido';
          produtosCount[key] = (produtosCount[key] || 0) + (p.quantidade || 1);
        });
      } catch (_) {}
    });

    const top = Object.entries(produtosCount)
      .map(([nome, qtd]) => ({ nome, qtd }))
      .sort((a, b) => b.qtd - a.qtd)
      .slice(0, 10);

    res.json(top);
  } catch (e) {
    res.status(500).json({ error: 'Erro ao calcular top produtos' });
  }
});

export default router;
