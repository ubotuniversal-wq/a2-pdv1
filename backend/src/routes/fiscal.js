import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import { checkTrialStatus } from '../middleware/checkTrialStatus.js';

const router = express.Router();

// ── Migração automática ───────────────────────────────────────────────
function runMigrations(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS documentos_fiscais (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER NOT NULL,
      tipo TEXT NOT NULL DEFAULT 'NFC-e',
      numero TEXT,
      serie TEXT DEFAULT '1',
      status TEXT DEFAULT 'pendente' CHECK(status IN ('pendente','autorizada','cancelada','rejeitada')),
      ambiente TEXT DEFAULT '2',
      cliente_id INTEGER,
      cliente_nome TEXT,
      cliente_cpf TEXT,
      ordem_servico_id INTEGER,
      venda_id INTEGER,
      valor_total REAL DEFAULT 0,
      itens TEXT,
      chave_acesso TEXT,
      empresa_nome TEXT,
      empresa_cnpj TEXT,
      empresa_ie TEXT,
      empresa_endereco TEXT,
      data_emissao TEXT,
      observacoes TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);
}

// Middleware de migração
router.use((req, res, next) => {
  if (req.tenantDb) {
    try { runMigrations(req.tenantDb); } catch (e) {
      console.warn('Migration fiscal warn:', e.message);
    }
  }
  next();
});

// ── GET /fiscal — Listar documentos fiscais ───────────────────────────
router.get('/', authenticateToken, (req, res) => {
  try {
    const uid = req.user.ownerId;
    const { tipo, status, data_inicio, data_fim, search, page = 1, limit = 30 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    let q = `SELECT * FROM documentos_fiscais WHERE usuario_id = ?`;
    const p = [uid];

    if (tipo && tipo !== 'todos') { q += ' AND tipo = ?'; p.push(tipo); }
    if (status && status !== 'todos') { q += ' AND status = ?'; p.push(status); }
    if (data_inicio) { q += ' AND data_emissao >= ?'; p.push(data_inicio); }
    if (data_fim) { q += ' AND data_emissao <= ?'; p.push(data_fim); }
    if (search) {
      q += ' AND (numero LIKE ? OR cliente_nome LIKE ? OR chave_acesso LIKE ?)';
      const s = `%${search}%`; p.push(s, s, s);
    }
    q += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    p.push(parseInt(limit), offset);

    const docs = req.tenantDb.prepare(q).all(...p);

    // Totais
    const totais = req.tenantDb.prepare(`
      SELECT
        COUNT(*) as total,
        SUM(CASE WHEN status = 'autorizada' THEN valor_total ELSE 0 END) as total_autorizado,
        SUM(CASE WHEN status = 'pendente' THEN 1 ELSE 0 END) as pendentes,
        SUM(CASE WHEN status = 'cancelada' THEN 1 ELSE 0 END) as cancelados
      FROM documentos_fiscais WHERE usuario_id = ?
    `).get(uid);

    res.json({ documentos: docs, totais });
  } catch (e) {
    console.error('Erro listar fiscal:', e);
    res.status(500).json({ error: 'Erro ao listar documentos fiscais' });
  }
});

// ── GET /fiscal/relatorio — Relatório por período ─────────────────────
router.get('/relatorio', authenticateToken, (req, res) => {
  try {
    const uid = req.user.ownerId;
    const { periodo = 'mes' } = req.query;

    let dateFilter = '';
    if (periodo === 'dia') dateFilter = `AND date(data_emissao) = date('now')`;
    else if (periodo === 'semana') dateFilter = `AND data_emissao >= date('now', '-7 days')`;
    else if (periodo === 'mes') dateFilter = `AND data_emissao >= date('now', 'start of month')`;
    else if (periodo === 'ano') dateFilter = `AND data_emissao >= date('now', 'start of year')`;

    const porTipo = req.tenantDb.prepare(`
      SELECT tipo,
        COUNT(*) as quantidade,
        SUM(valor_total) as total,
        SUM(CASE WHEN status = 'autorizada' THEN 1 ELSE 0 END) as autorizadas,
        SUM(CASE WHEN status = 'cancelada' THEN 1 ELSE 0 END) as canceladas
      FROM documentos_fiscais
      WHERE usuario_id = ? ${dateFilter}
      GROUP BY tipo
    `).all(uid);

    const porDia = req.tenantDb.prepare(`
      SELECT date(data_emissao) as data,
        COUNT(*) as quantidade,
        SUM(valor_total) as total
      FROM documentos_fiscais
      WHERE usuario_id = ? ${dateFilter} AND status = 'autorizada'
      GROUP BY date(data_emissao)
      ORDER BY data ASC
      LIMIT 31
    `).all(uid);

    res.json({ porTipo, porDia });
  } catch (e) {
    console.error('Erro relatório fiscal:', e);
    res.status(500).json({ error: 'Erro ao gerar relatório fiscal' });
  }
});

// ── POST /fiscal — Criar documento fiscal ────────────────────────────
router.post('/', authenticateToken, checkTrialStatus, (req, res) => {
  try {
    const uid = req.user.ownerId;
    const {
      tipo = 'NFC-e', cliente_id, cliente_nome, cliente_cpf,
      ordem_servico_id, venda_id, valor_total, itens, observacoes, ambiente = '2'
    } = req.body;

    // Obter configurações da loja
    let settings = {};
    try {
      settings = req.tenantDb.prepare('SELECT * FROM configuracoes WHERE usuario_id = ?').get(uid) || {};
    } catch {}

    // Número sequencial
    const lastDoc = req.tenantDb.prepare(
      'SELECT numero FROM documentos_fiscais WHERE usuario_id = ? AND tipo = ? AND serie = ? ORDER BY CAST(numero AS INTEGER) DESC LIMIT 1'
    ).get(uid, tipo, '1');
    const numero = String((parseInt(lastDoc?.numero || '0') + 1)).padStart(6, '0');

    // Chave de acesso simulada (44 dígitos = formato NF-e real)
    const now = new Date();
    const uf = settings.uf || '35';
    const aamm = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
    const cnpj = (settings.cnpj || '00000000000000').replace(/\D/g, '').padEnd(14, '0');
    const cNF = String(Math.floor(Math.random() * 99999999)).padStart(8, '0');
    const chave = `${uf}${aamm}${cnpj}55001${numero.padStart(9, '0')}${cNF}`;

    const result = req.tenantDb.prepare(`
      INSERT INTO documentos_fiscais (
        usuario_id, tipo, numero, serie, status, ambiente,
        cliente_id, cliente_nome, cliente_cpf,
        ordem_servico_id, venda_id, valor_total, itens,
        chave_acesso, empresa_nome, empresa_cnpj, empresa_ie,
        data_emissao, observacoes
      ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,date('now'),?)
    `).run(
      uid, tipo, numero, '1',
      ambiente === '1' ? 'autorizada' : 'pendente', // Em produção seria 'autorizada' após SEFAZ
      ambiente,
      cliente_id || null, cliente_nome || 'Consumidor Final', cliente_cpf || null,
      ordem_servico_id || null, venda_id || null,
      valor_total || 0, itens ? JSON.stringify(itens) : null,
      chave, settings.nome_loja || '', settings.cnpj || '',
      settings.ie || '', observacoes || null
    );

    res.status(201).json({
      message: 'Documento fiscal criado!',
      id: result.lastInsertRowid,
      numero,
      chave_acesso: chave,
      status: ambiente === '1' ? 'autorizada' : 'pendente'
    });
  } catch (e) {
    console.error('Erro criar fiscal:', e);
    res.status(500).json({ error: 'Erro ao criar documento fiscal' });
  }
});

// ── POST /fiscal/from-os/:id — Gerar NF a partir de OS ───────────────
router.post('/from-os/:id', authenticateToken, checkTrialStatus, (req, res) => {
  try {
    const uid = req.user.ownerId;
    const { tipo = 'NFS-e', ambiente = '2' } = req.body;

    const os = req.tenantDb.prepare(`
      SELECT os.*, c.nome as cli_nome, c.cpf as cli_cpf, c.id as cli_id
      FROM ordens_servico os
      LEFT JOIN clientes c ON os.cliente_id = c.id
      WHERE os.id = ? AND os.usuario_id = ?
    `).get(req.params.id, uid);

    if (!os) return res.status(404).json({ error: 'OS não encontrada' });

    let settings = {};
    try { settings = req.tenantDb.prepare('SELECT * FROM configuracoes WHERE usuario_id = ?').get(uid) || {}; } catch {}

    const lastDoc = req.tenantDb.prepare(
      'SELECT numero FROM documentos_fiscais WHERE usuario_id = ? AND tipo = ? ORDER BY CAST(numero AS INTEGER) DESC LIMIT 1'
    ).get(uid, tipo);
    const numero = String((parseInt(lastDoc?.numero || '0') + 1)).padStart(6, '0');

    const now = new Date();
    const cnpj = (settings.cnpj || '00000000000000').replace(/\D/g, '').padEnd(14, '0');
    const aamm = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
    const cNF = String(Math.floor(Math.random() * 99999999)).padStart(8, '0');
    const chave = `35${aamm}${cnpj}55001${numero.padStart(9, '0')}${cNF}`;

    // Montar itens da OS
    const servicos = req.tenantDb.prepare('SELECT * FROM os_servicos WHERE os_id = ?').all(os.id);
    const pecas = req.tenantDb.prepare('SELECT * FROM os_pecas WHERE os_id = ?').all(os.id);
    const itens = [
      ...servicos.map(s => ({ descricao: s.nome || 'Serviço', qtd: s.quantidade || 1, valor: s.preco * (s.quantidade || 1) })),
      ...pecas.map(p => ({ descricao: p.nome || 'Peça', qtd: p.quantidade || 1, valor: p.preco * (p.quantidade || 1) }))
    ];

    const result = req.tenantDb.prepare(`
      INSERT INTO documentos_fiscais (
        usuario_id, tipo, numero, serie, status, ambiente,
        cliente_id, cliente_nome, cliente_cpf, ordem_servico_id,
        valor_total, itens, chave_acesso,
        empresa_nome, empresa_cnpj, empresa_ie, data_emissao
      ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,date('now'))
    `).run(
      uid, tipo, numero, '1',
      ambiente === '1' ? 'autorizada' : 'pendente', ambiente,
      os.cli_id || null, os.cli_nome || 'Consumidor Final', os.cli_cpf || null,
      os.id, os.valor_total || 0, JSON.stringify(itens), chave,
      settings.nome_loja || '', settings.cnpj || '', settings.ie || ''
    );

    res.status(201).json({
      message: `${tipo} criada para OS #${os.numero_os}!`,
      id: result.lastInsertRowid,
      numero,
      chave_acesso: chave,
    });
  } catch (e) {
    console.error('Erro from-os fiscal:', e);
    res.status(500).json({ error: 'Erro ao gerar documento fiscal da OS' });
  }
});

// ── PUT /fiscal/:id/cancelar ──────────────────────────────────────────
router.put('/:id/cancelar', authenticateToken, (req, res) => {
  try {
    const uid = req.user.ownerId;
    const doc = req.tenantDb.prepare('SELECT id, status FROM documentos_fiscais WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!doc) return res.status(404).json({ error: 'Documento não encontrado' });
    if (doc.status === 'cancelada') return res.status(400).json({ error: 'Já cancelado' });

    req.tenantDb.prepare(`UPDATE documentos_fiscais SET status = 'cancelada', updated_at = CURRENT_TIMESTAMP WHERE id = ?`).run(req.params.id);
    res.json({ message: 'Documento cancelado.' });
  } catch (e) {
    res.status(500).json({ error: 'Erro ao cancelar documento' });
  }
});

// ── GET /fiscal/exportar-csv — Exportar CSV ───────────────────────────
router.get('/exportar-csv', authenticateToken, (req, res) => {
  try {
    const uid = req.user.ownerId;
    const { data_inicio, data_fim } = req.query;
    let q = `SELECT * FROM documentos_fiscais WHERE usuario_id = ?`;
    const p = [uid];
    if (data_inicio) { q += ' AND data_emissao >= ?'; p.push(data_inicio); }
    if (data_fim) { q += ' AND data_emissao <= ?'; p.push(data_fim); }
    q += ' ORDER BY data_emissao DESC';

    const docs = req.tenantDb.prepare(q).all(...p);

    const header = 'Número,Tipo,Status,Cliente,Valor Total,Chave de Acesso,Data Emissão';
    const rows = docs.map(d =>
      `${d.numero},${d.tipo},${d.status},"${d.cliente_nome || ''}",${d.valor_total},"${d.chave_acesso || ''}",${d.data_emissao}`
    );
    const csv = [header, ...rows].join('\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="fiscal-${Date.now()}.csv"`);
    res.send('\uFEFF' + csv); // BOM para Excel
  } catch (e) {
    res.status(500).json({ error: 'Erro ao exportar CSV' });
  }
});

export default router;
