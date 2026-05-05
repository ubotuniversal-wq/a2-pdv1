import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import { checkTrialStatus } from '../middleware/checkTrialStatus.js';

const router = express.Router();

// ── Migração automática das tabelas de garantia ──────────────────────
function runMigrations(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS garantias (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER NOT NULL,
      ordem_servico_id INTEGER,
      venda_id INTEGER,
      cliente_id INTEGER,
      numero_garantia TEXT,
      tipo TEXT DEFAULT 'servico',
      descricao TEXT,
      dias_garantia INTEGER DEFAULT 90,
      data_inicio TEXT,
      data_fim TEXT,
      status TEXT DEFAULT 'ativa',
      qr_token TEXT UNIQUE,
      assinatura_data TEXT,
      assinatura_ip TEXT,
      assinatura_timestamp TEXT,
      observacoes TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS config_garantia (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER NOT NULL UNIQUE,
      dias_mao_obra INTEGER DEFAULT 90,
      dias_pecas INTEGER DEFAULT 180,
      dias_produtos INTEGER DEFAULT 30,
      clausulas TEXT DEFAULT 'A garantia cobre defeitos de fabricação e erros de instalação. Não cobre danos causados por mau uso, líquidos, quedas ou oxidação.',
      exclusoes TEXT DEFAULT 'Danos físicos, danos por líquidos, mau uso, modificações não autorizadas, desgaste natural.',
      template_texto TEXT,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Adiciona colunas novas se não existirem (migration incrementa)
  try { db.exec(`ALTER TABLE garantias ADD COLUMN numero_garantia TEXT`); } catch {}
  try { db.exec(`ALTER TABLE garantias ADD COLUMN qr_token TEXT`); } catch {}
  try { db.exec(`ALTER TABLE garantias ADD COLUMN assinatura_data TEXT`); } catch {}
  try { db.exec(`ALTER TABLE garantias ADD COLUMN assinatura_ip TEXT`); } catch {}
  try { db.exec(`ALTER TABLE garantias ADD COLUMN assinatura_timestamp TEXT`); } catch {}
  try { db.exec(`ALTER TABLE garantias ADD COLUMN texto_termo TEXT`); } catch {}

  // Tabela de histórico de eventos da garantia
  db.exec(`
    CREATE TABLE IF NOT EXISTS garantia_historico (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      garantia_id INTEGER NOT NULL,
      usuario_id INTEGER NOT NULL,
      acao TEXT NOT NULL,
      descricao TEXT,
      ip TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // ── Tabela de templates de termos (modelos reutilizáveis) ──────────
  db.exec(`
    CREATE TABLE IF NOT EXISTS warranty_templates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER NOT NULL,
      ref_termo TEXT NOT NULL,
      tipo TEXT DEFAULT 'geral',
      tag TEXT,
      texto TEXT NOT NULL,
      tempo_garantia INTEGER,
      ativo INTEGER DEFAULT 1,
      origem TEXT DEFAULT 'manual',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // ── Seed automático dos 7 templates padrão (Inforos) se tabela vazia ──
  try {
    const count = db.prepare('SELECT COUNT(*) as n FROM warranty_templates').get();
    if (count.n === 0) {
      // No banco do tenant, o dono sempre tem id=1 (ver auth.js: ownerId = 1)
      const uid = 1;
      const defaultTemplates = [
        { ref_termo: 'Termo Entrada', tipo: 'entrada', tag: null, tempo_garantia: '60 dias', texto: 'O cliente declara que entrega o equipamento para avaliação e possível reparo.\n\n1. Para retirar o equipamento, é necessário apresentar este cupom.\n2. A aceitação do serviço não garante reparo.\n3. Aparelhos não retirados em 90 dias serão vendidos para quitar o valor do serviço realizado.' },
        { ref_termo: 'Termo Saída', tipo: 'saida', tag: null, tempo_garantia: '10 dias', texto: 'O cliente confirma que testou e recebeu o equipamento em perfeito funcionamento.\n\n1. A garantia cobre apenas o serviço executado e peças trocadas.\n2. Não cobre novas avarias, mau uso, quedas, umidade ou oxidação.\n3. Caso o equipamento retorne com problemas diferentes dos relatados na OS, será feito novo orçamento.\n4. GARANTIA DE 90 DIAS.' },
        { ref_termo: 'Termos Iphone', tipo: 'especifico', tag: 'iphone', tempo_garantia: null, texto: '1. Vedação contra água pode ser comprometida após o reparo.\n2. A assistência não realiza desbloqueio de iCloud.\n3. O uso de peças não originais pode gerar alertas no sistema.\n4. Equipamentos com tela trincada podem piorar durante a desmontagem, sem responsabilidade da assistência.' },
        { ref_termo: 'Termo Macbook', tipo: 'especifico', tag: 'macbook', tempo_garantia: null, texto: '1. Reset do sistema pode ser necessário, podendo exigir reinstalação do macOS.\n2. Reparos em placa-mãe têm risco de insucesso, e valores pagos por tentativas não são reembolsáveis.\n3. Equipamentos com bateria estufada podem apresentar novos problemas após o serviço.' },
        { ref_termo: 'Termo Notebook', tipo: 'especifico', tag: 'notebook', tempo_garantia: null, texto: '1. Abertura do equipamento pode revelar novos defeitos ocultos, exigindo orçamento adicional.\n2. Backup é de responsabilidade do cliente; a assistência não se responsabiliza por perda de arquivos ou dados armazenados.\n3. Em reparos de placa-mãe, há risco de falha irreversível, sem garantia de sucesso.' },
        { ref_termo: 'Garantia 90 dias', tipo: 'geral', tag: null, tempo_garantia: '90 dias', texto: 'A assistência técnica oferece garantia de 90 (noventa) dias para o serviço realizado e para as peças substituídas, conforme o Código de Defesa do Consumidor – CDC, Art. 26, inciso II.\n\nA garantia cobre:\n1. Defeitos relacionados ao serviço prestado.\n2. Peças substituídas que apresentem falhas de fabricação dentro do período de garantia.\n\nA Garantia não cobre:\n1. Novos defeitos ou problemas não relacionados ao serviço realizado.\n2. Danos causados por quedas, impactos, pressão, umidade, oxidação, infiltração de líquidos ou mau uso.\n3. Tentativa de reparo por terceiros.\n\nImportante: A garantia é válida apenas mediante apresentação deste comprovante.' },
        { ref_termo: 'Termo de Venda', tipo: 'venda', tag: null, tempo_garantia: null, texto: '1. A compra é definitiva, sem possibilidade de devolução após uso.\n2. A garantia cobre somente defeitos de fabricação, não incluindo mau uso, quedas, oxidação ou tentativas de reparo por terceiros.\n3. Peças de reposição podem ser originais ou compatíveis, conforme informado no orçamento.' },
        { ref_termo: 'Termo de Garantia Padrão', tipo: 'geral', tag: null, tempo_garantia: '90 dias', texto: '<center><b>TERMO DE GARANTIA</b></center>\nO cliente declara que recebeu o equipamento, testou e conferiu o funcionamento, estando ciente dos serviços executados e/ou peças substituídas descritos nesta O.S.\n\n<b>O QUE A GARANTIA COBRE</b>\n✔ Garantia de 90 (noventa) dias sobre os serviços executados e/ou peças substituídas, contados da data de retirada do equipamento.\nFundamento legal: Art. 26, inciso II, e Art. 20 do Código de Defesa do Consumidor (Lei nº 8.078/1990), que estabelece garantia mínima de 90 dias para serviços e bens duráveis.\n\n<b>O QUE A GARANTIA NÃO COBRE</b>\n✘ Danos causados por mau uso, quedas, impactos físicos, exposição à umidade, oxidação ou infiltração de líquidos.\n✘ Defeitos ou falhas não relacionados ao serviço descrito nesta O.S.\n✘ Danos causados por descargas elétricas, sobrecargas de tensão ou acessórios inadequados.\n✘ Intervenção por terceiros após a retirada do equipamento desta assistência.\n✘ Desgaste natural de componentes por uso.\nFundamento legal: Art. 14, §3º do CDC — o fornecedor se exime de responsabilidade quando comprovado culpa exclusiva do consumidor ou de terceiro.\n\n<center><b>DECLARAÇÃO DE RECEBIMENTO</b></center>\nDeclaro que recebi o aparelho descrito nesta OS em perfeito estado de funcionamento, que o serviço foi explicado e que estou ciente dos termos de garantia acima.\n\nValor total pago: R$ __________\nForma de pagamento: ___________\n\nData de retirada: ____/____/________\n\nAssinatura do cliente: ___________________________' }
      ];
      const ins = db.prepare(`INSERT INTO warranty_templates (usuario_id, ref_termo, tipo, tag, texto, tempo_garantia, ativo, origem) VALUES (?, ?, ?, ?, ?, ?, 1, 'inforos')`);
      for (const t of defaultTemplates) ins.run(uid, t.ref_termo, t.tipo, t.tag, t.texto, t.tempo_garantia);
      console.log('✅ 8 warranty templates padrão inseridos automaticamente.');
    }
  } catch (e) { console.warn('Seed templates warn:', e.message); }
}

// Helper: registrar evento no histórico
function logEvento(db, garantia_id, usuario_id, acao, descricao, ip) {
  try {
    db.prepare(`
      INSERT INTO garantia_historico (garantia_id, usuario_id, acao, descricao, ip)
      VALUES (?, ?, ?, ?, ?)
    `).run(garantia_id, usuario_id, acao, descricao || null, ip || null);
  } catch (e) { console.warn('logEvento warn:', e.message); }
}


// Middleware de migração automática (só roda quando tenantDb já foi injetado)
router.use((req, res, next) => {
  if (req.tenantDb) {
    try { runMigrations(req.tenantDb); } catch (e) {
      console.warn('Migration garantias warn:', e.message);
    }
  }
  next();
});

// ── GET /warranties/config — Configurações de prazo/template ────────
router.get('/config', authenticateToken, (req, res) => {
  try {
    const uid = req.user.ownerId;
    let config = req.tenantDb.prepare('SELECT * FROM config_garantia WHERE usuario_id = ?').get(uid);
    if (!config) {
      req.tenantDb.prepare('INSERT OR IGNORE INTO config_garantia (usuario_id) VALUES (?)').run(uid);
      config = req.tenantDb.prepare('SELECT * FROM config_garantia WHERE usuario_id = ?').get(uid);
    }
    res.json(config);
  } catch (e) {
    console.error('Erro config garantia:', e);
    res.status(500).json({ error: 'Erro ao buscar configurações de garantia' });
  }
});

// ── PUT /warranties/config — Atualizar configurações ────────────────
router.put('/config', authenticateToken, (req, res) => {
  try {
    const uid = req.user.ownerId;
    const { dias_mao_obra, dias_pecas, dias_produtos, clausulas, exclusoes, template_texto } = req.body;
    req.tenantDb.prepare('INSERT OR IGNORE INTO config_garantia (usuario_id) VALUES (?)').run(uid);
    req.tenantDb.prepare(`
      UPDATE config_garantia SET
        dias_mao_obra = COALESCE(?, dias_mao_obra),
        dias_pecas = COALESCE(?, dias_pecas),
        dias_produtos = COALESCE(?, dias_produtos),
        clausulas = COALESCE(?, clausulas),
        exclusoes = COALESCE(?, exclusoes),
        template_texto = COALESCE(?, template_texto),
        updated_at = CURRENT_TIMESTAMP
      WHERE usuario_id = ?
    `).run(
      dias_mao_obra ?? null, dias_pecas ?? null, dias_produtos ?? null,
      clausulas ?? null, exclusoes ?? null, template_texto ?? null, uid
    );
    res.json({ message: 'Configurações de garantia atualizadas!' });
  } catch (e) {
    console.error('Erro update config garantia:', e);
    res.status(500).json({ error: 'Erro ao atualizar configurações' });
  }
});

// ── GET /warranties — Listar garantias da loja ──────────────────────
router.get('/', authenticateToken, (req, res) => {
  try {
    const uid = req.user.ownerId;
    const { status, search, page = 1, limit = 30 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    let q = `SELECT g.*, c.nome as cliente_nome, c.telefone as cliente_telefone,
             os.numero_os, os.equipamento, os.modelo
             FROM garantias g
             LEFT JOIN clientes c ON g.cliente_id = c.id
             LEFT JOIN ordens_servico os ON g.ordem_servico_id = os.id
             WHERE g.usuario_id = ?`;
    const p = [uid];

    if (status) { q += ' AND g.status = ?'; p.push(status); }
    if (search) { q += ' AND (c.nome LIKE ? OR g.numero_garantia LIKE ? OR os.equipamento LIKE ?)'; const s = `%${search}%`; p.push(s, s, s); }
    q += ' ORDER BY g.data_fim ASC LIMIT ? OFFSET ?';
    p.push(parseInt(limit), offset);

    const garantias = req.tenantDb.prepare(q).all(...p);

    // Atualizar status de garantias vencidas automaticamente
    const hoje = new Date().toISOString().split('T')[0];
    req.tenantDb.prepare(`UPDATE garantias SET status = 'expirada' WHERE usuario_id = ? AND data_fim < ? AND status = 'ativa'`).run(uid, hoje);

    res.json(garantias);
  } catch (e) {
    console.error('Erro ao listar garantias:', e);
    res.status(500).json({ error: 'Erro ao listar garantias' });
  }
});

// ── POST /warranties — Criar garantia ───────────────────────────────
router.post('/', authenticateToken, checkTrialStatus, (req, res) => {
  try {
    const uid = req.user.ownerId;
    const {
      ordem_servico_id, venda_id, cliente_id, tipo, descricao,
      dias_garantia, data_inicio, data_fim, observacoes
    } = req.body;

    if (!tipo || !descricao || !data_inicio || !data_fim) {
      return res.status(400).json({ error: 'Tipo, descrição, data início e data fim são obrigatórios' });
    }

    // Gerar número de garantia único
    const numeroGarantia = `GAR-${Date.now()}`;
    // Gerar token único para QR Code
    const qrToken = `${uid}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    const result = req.tenantDb.prepare(`
      INSERT INTO garantias (usuario_id, ordem_servico_id, venda_id, cliente_id, numero_garantia,
        tipo, descricao, dias_garantia, data_inicio, data_fim, observacoes, qr_token)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
    `).run(uid, ordem_servico_id || null, venda_id || null, cliente_id || null, numeroGarantia,
           tipo, descricao, dias_garantia || 90, data_inicio, data_fim, observacoes || null, qrToken);

    // Log de criação
    logEvento(req.tenantDb, result.lastInsertRowid, uid, 'criacao',
      `Garantia criada manualmente — ${tipo} — ${dias_garantia || 90} dias`,
      req.ip);

    res.status(201).json({
      message: 'Garantia registrada com sucesso!',
      garantiaId: result.lastInsertRowid,
      numero_garantia: numeroGarantia,
      qr_token: qrToken
    });

  } catch (e) {
    console.error('Erro ao criar garantia:', e);
    res.status(500).json({ error: 'Erro ao registrar garantia' });
  }
});

// ── POST /warranties/from-os/:osId — Gerar garantia a partir de OS ──
// IMPORTANTE: Rota estática /from-os DEVE vir antes de /:id
router.post('/from-os/:osId', authenticateToken, checkTrialStatus, (req, res) => {
  try {
    const uid = req.user.ownerId;
    const db = req.tenantDb;

    const os = db.prepare(`
      SELECT os.*, c.id as c_id, c.nome as cliente_nome
      FROM ordens_servico os
      LEFT JOIN clientes c ON os.cliente_id = c.id
      WHERE os.id = ? AND os.usuario_id = ?
    `).get(req.params.osId, uid);

    if (!os) return res.status(404).json({ error: 'OS não encontrada' });

    // Buscar configurações padrão
    let config = db.prepare('SELECT * FROM config_garantia WHERE usuario_id = ?').get(uid);
    if (!config) {
      db.prepare('INSERT OR IGNORE INTO config_garantia (usuario_id) VALUES (?)').run(uid);
      config = db.prepare('SELECT * FROM config_garantia WHERE usuario_id = ?').get(uid);
    }

    const diasGarantia = req.body.dias_garantia || config.dias_mao_obra || 90;
    const dataInicio = new Date().toISOString().split('T')[0];
    const dataFim = new Date(Date.now() + diasGarantia * 86400000).toISOString().split('T')[0];

    const numeroGarantia = `GAR-${os.numero_os || os.id}-${Date.now()}`;
    const qrToken = `${uid}-${os.id}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    const descricao = os.servico_realizado || os.defeito_relatado || 'Serviço técnico realizado';
    const texto_termo = req.body.texto_termo || null;

    const result = db.prepare(`
      INSERT INTO garantias (usuario_id, ordem_servico_id, cliente_id, numero_garantia,
        tipo, descricao, dias_garantia, data_inicio, data_fim, qr_token, texto_termo)
      VALUES (?,?,?,?,?,?,?,?,?,?,?)
    `).run(uid, os.id, os.c_id || null, numeroGarantia, 'servico', descricao, diasGarantia, dataInicio, dataFim, qrToken, texto_termo);

    res.status(201).json({
      message: 'Garantia gerada com sucesso!',
      garantiaId: result.lastInsertRowid,
      numero_garantia: numeroGarantia,
      qr_token: qrToken,
      data_inicio: dataInicio,
      data_fim: dataFim,
      dias_garantia: diasGarantia
    });
  } catch (e) {
    console.error('Erro ao gerar garantia da OS:', e);
    res.status(500).json({ error: 'Erro ao gerar garantia: ' + e.message });
  }
});

// ── GET /warranties/:id/termo-html — Gerar HTML do Termo PDF ─────────
router.get('/:id/termo-html', authenticateToken, (req, res) => {
  try {
    const uid = req.user.ownerId;
    const db = req.tenantDb;

    const g = db.prepare(`
      SELECT g.*, c.nome as cliente_nome, c.telefone as cliente_telefone,
             c.email as cliente_email, c.cpf as cliente_cpf, c.endereco as cliente_endereco,
             os.numero_os, os.equipamento, os.modelo, os.marca, os.imei, os.imei2,
             os.cor, os.numero_serie, os.servico_realizado, os.laudo_tecnico,
             os.acessorios, os.valor_total, os.valor_servico, os.valor_pecas,
             f.nome as tecnico_nome
      FROM garantias g
      LEFT JOIN clientes c ON g.cliente_id = c.id
      LEFT JOIN ordens_servico os ON g.ordem_servico_id = os.id
      LEFT JOIN funcionarios f ON os.funcionario_id = f.id
      WHERE g.id = ? AND g.usuario_id = ?
    `).get(req.params.id, uid);

    if (!g) return res.status(404).json({ error: 'Garantia não encontrada' });

    let servicos = [];
    let pecas = [];
    if (g.ordem_servico_id) {
      servicos = db.prepare('SELECT * FROM os_servicos WHERE ordem_servico_id = ?').all(g.ordem_servico_id);
      pecas = db.prepare('SELECT * FROM os_pecas WHERE ordem_servico_id = ?').all(g.ordem_servico_id);
    }

    const config = db.prepare('SELECT * FROM configuracoes_loja WHERE usuario_id = ?').get(uid) || {};
    const configGar = db.prepare('SELECT * FROM config_garantia WHERE usuario_id = ?').get(uid) || {
      clausulas: 'A garantia cobre defeitos de fabricação e erros de instalação.',
      exclusoes: 'Não cobre danos por mau uso, líquidos ou quedas.'
    };

    const formatDate = (d) => {
      if (!d) return '—';
      const [y, m, dd] = d.split('-');
      return `${dd}/${m}/${y}`;
    };

    const diasRestantes = g.data_fim
      ? Math.max(0, Math.ceil((new Date(g.data_fim) - new Date()) / 86400000))
      : 0;

    const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8"/>
<title>Termo de Garantia — ${g.numero_garantia}</title>
<style>
  @page { size: A4; margin: 12mm; }
  * { box-sizing: border-box; margin: 0; padding: 0; font-family: Arial, Helvetica, sans-serif; }
  body { background: #fff; color: #1a1a1a; font-size: 10pt; line-height: 1.5; }
  .page { width: 100%; padding: 0; }

  /* CABEÇALHO */
  .header { display: flex; align-items: center; justify-content: space-between; border-bottom: 3px solid #1d4ed8; padding-bottom: 8mm; margin-bottom: 6mm; }
  .logo-area { display: flex; align-items: center; gap: 4mm; }
  .logo { width: 55px; height: 55px; object-fit: contain; border-radius: 8px; }
  .logo-placeholder { width: 55px; height: 55px; background: #1d4ed8; border-radius: 8px; display: flex; align-items: center; justify-content: center; color: #fff; font-size: 22px; font-weight: 900; }
  .store-name { font-size: 16pt; font-weight: 900; color: #1d4ed8; }
  .store-contact { font-size: 8pt; color: #555; margin-top: 2px; }
  .doc-info { text-align: right; }
  .doc-title { font-size: 14pt; font-weight: 900; color: #1d4ed8; text-transform: uppercase; letter-spacing: 1px; }
  .doc-number { font-size: 9pt; color: #555; margin-top: 2px; }
  .badge-status { display: inline-block; padding: 2px 10px; border-radius: 20px; font-size: 8pt; font-weight: 700; margin-top: 4px; background: ${g.status === 'ativa' ? '#dcfce7' : '#fee2e2'}; color: ${g.status === 'ativa' ? '#16a34a' : '#dc2626'}; }

  /* SEÇÕES */
  .section { margin-bottom: 5mm; }
  .section-title { font-size: 9pt; font-weight: 900; text-transform: uppercase; letter-spacing: 0.8px; color: #1d4ed8; border-bottom: 1.5px solid #dbeafe; padding-bottom: 1mm; margin-bottom: 3mm; }
  .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 3mm; }
  .grid-3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 3mm; }
  .field { }
  .field-label { font-size: 7pt; text-transform: uppercase; color: #888; letter-spacing: 0.5px; }
  .field-value { font-size: 9.5pt; font-weight: 600; color: #1a1a1a; border-bottom: 1px solid #e5e7eb; padding-bottom: 1mm; min-height: 6mm; }

  /* PRAZO DE GARANTIA — DESTAQUE */
  .prazo-box { background: linear-gradient(135deg, #1d4ed8, #2563eb); color: #fff; border-radius: 8px; padding: 4mm 6mm; margin-bottom: 5mm; display: flex; align-items: center; justify-content: space-between; }
  .prazo-label { font-size: 9pt; opacity: 0.85; }
  .prazo-valor { font-size: 14pt; font-weight: 900; }
  .prazo-dias { font-size: 9pt; opacity: 0.85; margin-top: 2px; }
  .prazo-right { text-align: right; }
  .prazo-d { font-size: 11pt; font-weight: 900; }

  /* CLÁUSULAS */
  .clausulas-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 3mm 4mm; font-size: 8.5pt; color: #374151; line-height: 1.6; }
  .exclusoes-box { background: #fff7ed; border: 1px solid #fed7aa; border-radius: 6px; padding: 3mm 4mm; font-size: 8.5pt; color: #92400e; line-height: 1.6; margin-top: 2mm; }

  /* ASSINATURAS */
  .assinaturas { display: flex; gap: 10mm; margin-top: 8mm; }
  .assin-box { flex: 1; }
  .assin-line { border-top: 1.5px solid #374151; margin-top: 15mm; padding-top: 1.5mm; }
  .assin-label { font-size: 8pt; color: #555; text-align: center; }

  /* QR / RODAPÉ */
  .footer { margin-top: 6mm; border-top: 1px solid #e5e7eb; padding-top: 3mm; display: flex; justify-content: space-between; align-items: flex-end; }
  .footer-text { font-size: 7pt; color: #9ca3af; }
  .qr-placeholder { width: 22mm; height: 22mm; border: 2px solid #ddd; border-radius: 4px; display: flex; align-items: center; justify-content: center; font-size: 6pt; color: #aaa; text-align: center; }
</style>
</head>
<body>
<div class="page">

  <!-- CABEÇALHO -->
  <div class="header">
    <div class="logo-area">
      ${config.logo_url ? `<img src="${config.logo_url}" class="logo" alt="Logo"/>` : `<div class="logo-placeholder">${(config.nome_loja || 'A2')[0]}</div>`}
      <div>
        <div class="store-name">${config.nome_loja || 'Minha Loja'}</div>
        <div class="store-contact">${config.telefone || ''} ${config.email_contato ? '| ' + config.email_contato : ''}</div>
        <div class="store-contact">${config.endereco || ''}</div>
      </div>
    </div>
    <div class="doc-info">
      <div class="doc-title">Recibo e Garantia</div>
      <div class="doc-number">${g.numero_garantia}</div>
      ${g.numero_os ? `<div class="doc-number">OS: ${g.numero_os}</div>` : ''}
      <div><span class="badge-status">${g.status?.toUpperCase() || 'ATIVA'}</span></div>
    </div>
  </div>

  <!-- PRAZO DE GARANTIA — DESTAQUE -->
  <div class="prazo-box">
    <div>
      <div class="prazo-label">Período de Garantia</div>
      <div class="prazo-valor">${formatDate(g.data_inicio)} até ${formatDate(g.data_fim)}</div>
      <div class="prazo-dias">${g.dias_garantia || 90} dias de garantia</div>
    </div>
    <div class="prazo-right">
      <div class="prazo-label">Dias restantes</div>
      <div class="prazo-d">${diasRestantes} dias</div>
    </div>
  </div>

  <!-- DADOS DO CLIENTE -->
  <div class="section">
    <div class="section-title">Dados do Cliente</div>
    <div class="grid-3">
      <div class="field"><div class="field-label">Nome</div><div class="field-value">${g.cliente_nome || '—'}</div></div>
      <div class="field"><div class="field-label">CPF</div><div class="field-value">${g.cliente_cpf || '—'}</div></div>
      <div class="field"><div class="field-label">Telefone</div><div class="field-value">${g.cliente_telefone || '—'}</div></div>
    </div>
  </div>

  <!-- DADOS DO EQUIPAMENTO -->
  ${g.equipamento || g.modelo ? `
  <div class="section">
    <div class="section-title">Equipamento</div>
    <div class="grid-3">
      <div class="field"><div class="field-label">Equipamento</div><div class="field-value">${g.marca || ''} ${g.modelo || g.equipamento || '—'}</div></div>
      <div class="field"><div class="field-label">IMEI / Serial</div><div class="field-value">${g.imei || g.numero_serie || '—'}</div></div>
      <div class="field"><div class="field-label">Cor</div><div class="field-value">${g.cor || '—'}</div></div>
    </div>
  </div>` : ''}

  <!-- SERVIÇO REALIZADO E PEÇAS -->
  <div class="section">
    <div class="section-title">Serviços Executados e Peças Substituídas</div>
    ${servicos.length > 0 || pecas.length > 0 ? `
    <table style="width:100%; border-collapse:collapse; font-size:8.5pt; margin-top:2mm; border: 1px solid #e5e7eb;">
      <thead>
        <tr style="background:#f3f4f6; text-align:left;">
          <th style="padding: 2mm; border: 1px solid #e5e7eb;">Item / Serviço</th>
          <th style="padding: 2mm; border: 1px solid #e5e7eb; width: 15%; text-align:center;">Qtd</th>
          <th style="padding: 2mm; border: 1px solid #e5e7eb; width: 25%; text-align:right;">Subtotal</th>
        </tr>
      </thead>
      <tbody>
        ${servicos.map(s => `<tr><td style="padding:2mm; border: 1px solid #e5e7eb;">${s.nome}</td><td style="padding:2mm; border: 1px solid #e5e7eb; text-align:center;">${s.quantidade}</td><td style="padding:2mm; border: 1px solid #e5e7eb; text-align:right;">R$ ${Number(s.preco * s.quantidade).toFixed(2).replace('.',',')}</td></tr>`).join('')}
        ${pecas.map(p => `<tr><td style="padding:2mm; border: 1px solid #e5e7eb;">${p.nome}</td><td style="padding:2mm; border: 1px solid #e5e7eb; text-align:center;">${p.quantidade}</td><td style="padding:2mm; border: 1px solid #e5e7eb; text-align:right;">R$ ${Number(p.preco * p.quantidade).toFixed(2).replace('.',',')}</td></tr>`).join('')}
      </tbody>
      <tfoot>
        <tr style="font-weight:bold; background:#f8fafc;">
          <td colspan="2" style="padding:2mm; border: 1px solid #e5e7eb; text-align:right;">TOTAL PAGO:</td>
          <td style="padding:2mm; border: 1px solid #e5e7eb; text-align:right; color:#1d4ed8;">R$ ${Number(g.valor_total).toFixed(2).replace('.',',')}</td>
        </tr>
      </tfoot>
    </table>
    ` : `
    <div class="clausulas-box" style="background:#f0fdf4; border-color:#86efac; margin-top: 2mm;">
      ${g.descricao || g.servico_realizado || '—'}
    </div>
    `}
    ${g.laudo_tecnico ? `<div style="margin-top:2mm;font-size:8pt;color:#555;"><b>Laudo técnico:</b> ${g.laudo_tecnico}</div>` : ''}
  </div>

  <!-- CLÁUSULAS DE GARANTIA -->
  <div class="section">
    <div class="section-title">Termos e Condições da Garantia</div>
    <div class="clausulas-box">
      ${g.texto_termo ? g.texto_termo.replace(/\\n/g, '<br/>') : configGar.clausulas || 'A garantia cobre defeitos de fabricação e erros de instalação.'}
    </div>
    ${!g.texto_termo ? `<div class="exclusoes-box">⚠️ <b>Exclusões:</b> ${configGar.exclusoes || 'Não cobre danos por mau uso, líquidos ou quedas.'}</div>` : ''}
  </div>

  <!-- ASSINATURAS -->
  <div class="assinaturas">
    <div class="assin-box">
      ${g.assinatura_data ? `<div style="font-size:8pt;color:#16a34a;margin-bottom:2mm;">✅ Assinado digitalmente em ${formatDate(g.assinatura_timestamp?.split('T')[0])}</div>` : ''}
      <div class="assin-line"></div>
      <div class="assin-label"><b>${g.cliente_nome || 'Cliente'}</b><br/>Assinatura do Cliente</div>
    </div>
    <div class="assin-box">
      <div class="assin-line"></div>
      <div class="assin-label"><b>${g.tecnico_nome || config.nome_loja || 'Técnico'}</b><br/>Técnico / Responsável</div>
    </div>
  </div>

  <!-- RODAPÉ -->
  <div class="footer">
    <div>
      <div class="footer-text">Emitido em ${formatDate(new Date().toISOString().split('T')[0])} | ${config.nome_loja || ''} | ${config.telefone || ''}</div>
      <div class="footer-text">Este termo tem validade legal. Guarde-o pelo período da garantia.</div>
      ${g.qr_token ? `<div class="footer-text" style="margin-top:1mm;">QR Code: Escaneie para verificar a garantia online</div>` : ''}
    </div>
    ${g.qr_token ? `<div class="qr-placeholder">QR Code<br/>Validação<br/>Online</div>` : ''}
  </div>

</div>
</body>
</html>`;

    res.send(html);
  } catch (e) {
    console.error('Erro ao gerar termo:', e);
    res.status(500).json({ error: 'Erro ao gerar termo de garantia' });
  }
});

// ── PUT /warranties/:id — Atualizar garantia ────────────────────────
router.put('/:id', authenticateToken, checkTrialStatus, (req, res) => {
  try {
    const uid = req.user.ownerId;
    const g = req.tenantDb.prepare('SELECT id FROM garantias WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!g) return res.status(404).json({ error: 'Garantia não encontrada' });

    const fields = ['tipo', 'descricao', 'dias_garantia', 'data_inicio', 'data_fim', 'status',
                    'observacoes', 'assinatura_data', 'assinatura_ip', 'assinatura_timestamp'];
    const updates = []; const vals = [];
    fields.forEach(f => { if (req.body[f] !== undefined) { updates.push(`${f} = ?`); vals.push(req.body[f]); } });
    if (updates.length === 0) return res.status(400).json({ error: 'Nenhum campo para atualizar' });
    updates.push('updated_at = CURRENT_TIMESTAMP');
    vals.push(req.params.id, uid);
    req.tenantDb.prepare(`UPDATE garantias SET ${updates.join(', ')} WHERE id = ? AND usuario_id = ?`).run(...vals);
    res.json({ message: 'Garantia atualizada' });
  } catch (e) {
    res.status(500).json({ error: 'Erro ao atualizar garantia' });
  }
});

// ── DELETE /warranties/:id — Remover garantia ───────────────────────
router.delete('/:id', authenticateToken, (req, res) => {
  try {
    const uid = req.user.ownerId;
    const g = req.tenantDb.prepare('SELECT id FROM garantias WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!g) return res.status(404).json({ error: 'Garantia não encontrada' });
    req.tenantDb.prepare('DELETE FROM garantias WHERE id = ? AND usuario_id = ?').run(req.params.id, uid);
    res.json({ message: 'Garantia removida' });
  } catch (e) {
    res.status(500).json({ error: 'Erro ao remover garantia' });
  }
});

// ── GET /warranties/:id/historico — Histórico de eventos ────────────
router.get('/:id/historico', authenticateToken, (req, res) => {
  try {
    const uid = req.user.ownerId;
    const g = req.tenantDb.prepare('SELECT id FROM garantias WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!g) return res.status(404).json({ error: 'Garantia não encontrada' });

    const historico = req.tenantDb.prepare(`
      SELECT * FROM garantia_historico
      WHERE garantia_id = ?
      ORDER BY created_at DESC
      LIMIT 50
    `).all(req.params.id);

    res.json(historico);
  } catch (e) {
    console.error('Erro historico garantia:', e);
    res.status(500).json({ error: 'Erro ao buscar histórico' });
  }
});

// ── POST /warranties/:id/acionar — Acionar garantia ─────────────────
router.post('/:id/acionar', authenticateToken, checkTrialStatus, (req, res) => {
  try {
    const uid = req.user.ownerId;
    const { motivo } = req.body;
    const g = req.tenantDb.prepare('SELECT id, status, numero_garantia FROM garantias WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!g) return res.status(404).json({ error: 'Garantia não encontrada' });
    if (g.status === 'acionada') return res.status(400).json({ error: 'Garantia já acionada' });
    if (g.status === 'cancelada') return res.status(400).json({ error: 'Garantia cancelada não pode ser acionada' });
    if (g.status === 'expirada') return res.status(400).json({ error: 'Garantia expirada não pode ser acionada' });

    req.tenantDb.prepare(`UPDATE garantias SET status = 'acionada', updated_at = CURRENT_TIMESTAMP WHERE id = ? AND usuario_id = ?`).run(req.params.id, uid);
    logEvento(req.tenantDb, req.params.id, uid, 'acionamento',
      `Garantia acionada${motivo ? ': ' + motivo : ''}`, req.ip);

    res.json({ message: 'Garantia acionada com sucesso!' });
  } catch (e) {
    console.error('Erro acionar garantia:', e);
    res.status(500).json({ error: 'Erro ao acionar garantia' });
  }
});

// ── POST /warranties/:id/cancelar — Cancelar garantia ───────────────
router.post('/:id/cancelar', authenticateToken, checkTrialStatus, (req, res) => {
  try {
    const uid = req.user.ownerId;
    const { motivo } = req.body;
    const g = req.tenantDb.prepare('SELECT id, status FROM garantias WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!g) return res.status(404).json({ error: 'Garantia não encontrada' });
    if (g.status === 'cancelada') return res.status(400).json({ error: 'Garantia já cancelada' });

    req.tenantDb.prepare(`UPDATE garantias SET status = 'cancelada', updated_at = CURRENT_TIMESTAMP WHERE id = ? AND usuario_id = ?`).run(req.params.id, uid);
    logEvento(req.tenantDb, req.params.id, uid, 'cancelamento',
      `Garantia cancelada${motivo ? ': ' + motivo : ''}`, req.ip);

    res.json({ message: 'Garantia cancelada.' });
  } catch (e) {
    console.error('Erro cancelar garantia:', e);
    res.status(500).json({ error: 'Erro ao cancelar garantia' });
  }
});


// ══════════════════════════════════════════════════════════════════════
// ── TEMPLATES DE TERMOS ─────────────────────────────────────────────
// IMPORTANTE: Todas as rotas /templates/* DEVEM vir ANTES de /:id
// para evitar que o Express interprete "templates" como um ID.
// ══════════════════════════════════════════════════════════════════════

// POST /warranties/templates/importar — Importar lote de templates
// IMPORTANTE: /templates/importar ANTES de /templates/:id
// Apenas adiciona — NUNCA apaga ou sobrescreve dados existentes
router.post('/templates/importar', authenticateToken, checkTrialStatus, (req, res) => {
  try {
    const uid = req.user.ownerId;
    const { termos } = req.body; // array de termos do JSON standby

    if (!Array.isArray(termos) || termos.length === 0) {
      return res.status(400).json({ error: 'Envie um array "termos" com os templates' });
    }

    const inserir = req.tenantDb.prepare(`
      INSERT INTO warranty_templates (usuario_id, ref_termo, tipo, tag, texto, tempo_garantia, ativo, origem)
      VALUES (?, ?, ?, ?, ?, ?, 1, 'importado')
    `);

    const importarTodos = req.tenantDb.transaction((lista) => {
      const resultados = [];
      for (const termo of lista) {
        if (!termo.ref_termo || !termo.texto) continue; // pula inválidos
        const r = inserir.run(
          uid,
          termo.ref_termo,
          termo.tipo || 'geral',
          termo.tag || null,
          termo.texto,
          termo.tempo_garantia || null
        );
        resultados.push({ ref_termo: termo.ref_termo, id: r.lastInsertRowid });
      }
      return resultados;
    });

    const importados = importarTodos(termos);

    res.status(201).json({
      message: `${importados.length} template(s) importado(s) com sucesso!`,
      importados
    });

  } catch (e) {
    console.error('Erro ao importar templates:', e);
    res.status(500).json({ error: 'Erro ao importar templates: ' + e.message });
  }
});

// GET /warranties/templates — Listar todos os templates da loja
router.get('/templates', authenticateToken, (req, res) => {
  try {
    const uid = req.user.ownerId;
    const { tipo, ativo = '1' } = req.query;
    let q = 'SELECT * FROM warranty_templates WHERE usuario_id = ?';
    const p = [uid];
    if (tipo) { q += ' AND tipo = ?'; p.push(tipo); }
    if (ativo !== 'todos') { q += ' AND ativo = ?'; p.push(ativo === '1' ? 1 : 0); }
    q += ' ORDER BY created_at ASC';
    const templates = req.tenantDb.prepare(q).all(...p);
    res.json(templates);
  } catch (e) {
    console.error('Erro ao listar templates:', e);
    res.status(500).json({ error: 'Erro ao listar templates de termos' });
  }
});

// POST /warranties/templates — Criar novo template manualmente
router.post('/templates', authenticateToken, checkTrialStatus, (req, res) => {
  try {
    const uid = req.user.ownerId;
    const { ref_termo, tipo, tag, texto, tempo_garantia } = req.body;
    if (!ref_termo || !texto) {
      return res.status(400).json({ error: 'ref_termo e texto são obrigatórios' });
    }
    const result = req.tenantDb.prepare(`
      INSERT INTO warranty_templates (usuario_id, ref_termo, tipo, tag, texto, tempo_garantia, origem)
      VALUES (?, ?, ?, ?, ?, ?, 'manual')
    `).run(uid, ref_termo, tipo || 'geral', tag || null, texto, tempo_garantia || null);
    res.status(201).json({ message: 'Template criado!', id: result.lastInsertRowid });
  } catch (e) {
    console.error('Erro ao criar template:', e);
    res.status(500).json({ error: 'Erro ao criar template' });
  }
});

// GET /warranties/templates/:id — Buscar template específico
router.get('/templates/:id', authenticateToken, (req, res) => {
  try {
    const uid = req.user.ownerId;
    const t = req.tenantDb.prepare('SELECT * FROM warranty_templates WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!t) return res.status(404).json({ error: 'Template não encontrado' });
    res.json(t);
  } catch (e) {
    res.status(500).json({ error: 'Erro ao buscar template' });
  }
});

// PUT /warranties/templates/:id — Atualizar template
router.put('/templates/:id', authenticateToken, checkTrialStatus, (req, res) => {
  try {
    const uid = req.user.ownerId;
    const t = req.tenantDb.prepare('SELECT id FROM warranty_templates WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!t) return res.status(404).json({ error: 'Template não encontrado' });
    const { ref_termo, tipo, tag, texto, tempo_garantia, ativo } = req.body;
    req.tenantDb.prepare(`
      UPDATE warranty_templates SET
        ref_termo = COALESCE(?, ref_termo),
        tipo = COALESCE(?, tipo),
        tag = COALESCE(?, tag),
        texto = COALESCE(?, texto),
        tempo_garantia = COALESCE(?, tempo_garantia),
        ativo = COALESCE(?, ativo),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ? AND usuario_id = ?
    `).run(
      ref_termo ?? null, tipo ?? null, tag ?? null, texto ?? null,
      tempo_garantia ?? null, ativo ?? null,
      req.params.id, uid
    );
    res.json({ message: 'Template atualizado!' });
  } catch (e) {
    console.error('Erro ao atualizar template:', e);
    res.status(500).json({ error: 'Erro ao atualizar template' });
  }
});

// DELETE /warranties/templates/:id — Remover template
router.delete('/templates/:id', authenticateToken, (req, res) => {
  try {
    const uid = req.user.ownerId;
    const t = req.tenantDb.prepare('SELECT id FROM warranty_templates WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!t) return res.status(404).json({ error: 'Template não encontrado' });
    req.tenantDb.prepare('DELETE FROM warranty_templates WHERE id = ? AND usuario_id = ?').run(req.params.id, uid);
    res.json({ message: 'Template removido!' });
  } catch (e) {
    res.status(500).json({ error: 'Erro ao remover template' });
  }
});

// ── GET /warranties/:id — Detalhes de uma garantia ──────────────────
// IMPORTANTE: Esta rota dinâmica /:id vem DEPOIS de todas as rotas estáticas
router.get('/:id', authenticateToken, (req, res) => {
  try {
    const uid = req.user.ownerId;
    const g = req.tenantDb.prepare(`
      SELECT g.*, c.nome as cliente_nome, c.telefone as cliente_telefone, c.email as cliente_email,
             c.cpf as cliente_cpf,
             os.numero_os, os.equipamento, os.modelo, os.marca, os.imei, os.imei2,
             os.cor, os.numero_serie, os.servico_realizado, os.laudo_tecnico,
             os.acessorios, os.pecas_utilizadas, os.valor_total,
             f.nome as tecnico_nome
      FROM garantias g
      LEFT JOIN clientes c ON g.cliente_id = c.id
      LEFT JOIN ordens_servico os ON g.ordem_servico_id = os.id
      LEFT JOIN funcionarios f ON os.funcionario_id = f.id
      WHERE g.id = ? AND g.usuario_id = ?
    `).get(req.params.id, uid);

    if (!g) return res.status(404).json({ error: 'Garantia não encontrada' });
    res.json(g);
  } catch (e) {
    res.status(500).json({ error: 'Erro ao buscar garantia' });
  }
});

export default router;

