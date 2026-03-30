import express from 'express';
import { openTenantDb } from '../config/tenantManager.js';
import masterDb from '../config/masterDatabase.js';


const router = express.Router();

// ── GET /api/garantia-publica/:token — Consulta pública (sem login) ──
router.get('/:token', async (req, res) => {
  try {
    const { token } = req.params;
    if (!token || token.length < 10) {
      return res.status(400).json({ error: 'Token inválido' });
    }

    // Buscar em todos os tenant DBs o token do QR Code
    // O token tem formato: {userId}-{osId}-{timestamp}-{random}
    // O userId é o prefixo antes do primeiro hífen
    const parts = token.split('-');
    const userId = parts[0];

    if (!userId || isNaN(parseInt(userId))) {
      return res.status(404).json({ error: 'Garantia não encontrada' });
    }

    // Tentar carregar o DB do tenant pelo userId
    let db;
    try {
      db = openTenantDb(parseInt(userId));
    } catch {
      return res.status(404).json({ error: 'Garantia não encontrada' });
    }

    // Garantir que as tabelas existem
    try {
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
      `);
    } catch {}

    const g = db.prepare(`
      SELECT g.*, c.nome as cliente_nome, c.cpf as cliente_cpf,
             os.numero_os, os.equipamento, os.modelo, os.marca, os.imei, os.imei2,
             os.cor, os.numero_serie, os.servico_realizado, os.laudo_tecnico,
             f.nome as tecnico_nome
      FROM garantias g
      LEFT JOIN clientes c ON g.cliente_id = c.id
      LEFT JOIN ordens_servico os ON g.ordem_servico_id = os.id
      LEFT JOIN funcionarios f ON os.funcionario_id = f.id
      WHERE g.qr_token = ?
    `).get(token);

    if (!g) return res.status(404).json({ error: 'Garantia não encontrada ou token inválido' });

    // Atualizar status se vencida
    const hoje = new Date().toISOString().split('T')[0];
    if (g.status === 'ativa' && g.data_fim && g.data_fim < hoje) {
      db.prepare(`UPDATE garantias SET status = 'expirada' WHERE qr_token = ?`).run(token);
      g.status = 'expirada';
    }

    // Buscar configurações e nome da loja
    let loja = {};
    try {
      const config = db.prepare('SELECT nome_loja, telefone, endereco, logo_url, email_contato FROM configuracoes_loja WHERE usuario_id = ?').get(g.usuario_id);
      if (config) loja = config;
    } catch {}

    // Calcular dias restantes
    const diasRestantes = g.data_fim
      ? Math.max(0, Math.ceil((new Date(g.data_fim) - new Date()) / 86400000))
      : 0;

    // Retornar dados públicos (sem dados sensíveis demais)
    res.json({
      numero_garantia: g.numero_garantia,
      status: g.status,
      tipo: g.tipo,
      descricao: g.descricao,
      data_inicio: g.data_inicio,
      data_fim: g.data_fim,
      dias_garantia: g.dias_garantia,
      dias_restantes: diasRestantes,
      // Cliente (parcial para privacidade)
      cliente_nome: g.cliente_nome ? g.cliente_nome.split(' ')[0] + ' ' + (g.cliente_nome.split(' ').slice(1).map(n => n[0] + '.').join(' ') || '') : null,
      // Equipamento
      equipamento: [g.marca, g.modelo || g.equipamento].filter(Boolean).join(' ') || null,
      imei_parcial: g.imei ? '*'.repeat(Math.max(0, g.imei.length - 4)) + g.imei.slice(-4) : null,
      // Serviço
      numero_os: g.numero_os,
      laudo_tecnico: g.laudo_tecnico,
      // Assinatura
      assinado: !!g.assinatura_data,
      assinatura_timestamp: g.assinatura_timestamp,
      // Loja
      loja: {
        nome: loja.nome_loja || 'Assistência Técnica',
        telefone: loja.telefone,
        endereco: loja.endereco,
        logo_url: loja.logo_url,
        email: loja.email_contato,
      }
    });
  } catch (e) {
    console.error('Erro garantia pública:', e);
    res.status(500).json({ error: 'Erro ao consultar garantia' });
  }
});

// ── POST /api/garantia-publica/:token/assinar — Registrar assinatura digital ──
router.post('/:token/assinar', async (req, res) => {
  try {
    const { token } = req.params;
    const { assinatura_data, ip } = req.body;

    if (!assinatura_data) {
      return res.status(400).json({ error: 'Dados da assinatura são obrigatórios' });
    }

    const parts = token.split('-');
    const userId = parts[0];

    let db;
    try {
      db = openTenantDb(parseInt(userId));
    } catch {
      return res.status(404).json({ error: 'Garantia não encontrada' });
    }

    const g = db.prepare('SELECT id, status FROM garantias WHERE qr_token = ?').get(token);
    if (!g) return res.status(404).json({ error: 'Garantia não encontrada' });
    if (g.status === 'expirada') return res.status(400).json({ error: 'Garantia expirada — não pode ser assinada' });

    const clientIp = req.headers['x-forwarded-for'] || req.connection.remoteAddress || 'unknown';
    const timestamp = new Date().toISOString();

    db.prepare(`
      UPDATE garantias SET
        assinatura_data = ?,
        assinatura_ip = ?,
        assinatura_timestamp = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE qr_token = ?
    `).run(assinatura_data, clientIp, timestamp, token);

    res.json({ message: 'Assinatura registrada com sucesso!', timestamp });
  } catch (e) {
    console.error('Erro ao registrar assinatura:', e);
    res.status(500).json({ error: 'Erro ao registrar assinatura' });
  }
});

export default router;
