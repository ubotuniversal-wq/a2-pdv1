import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import { checkTrialStatus } from '../middleware/checkTrialStatus.js';
import { checkRole, requireManagerPassword } from '../middleware/checkRole.js';

const router = express.Router();

// Migração segura de colunas novas (roda apenas uma vez por banco)
const migrarColunasOS = (db) => {
  const novas = [
    { col: 'taxa_analise',    def: 'REAL DEFAULT 0' },
    { col: 'taxa_ciente',     def: 'INTEGER DEFAULT 0' },
    { col: 'tags',            def: "TEXT DEFAULT '[]'" },
    { col: 'checklist_estados', def: "TEXT DEFAULT '{}'" },
    { col: 'desconto',        def: 'TEXT DEFAULT NULL' },
    // Senha do dispositivo (v2)
    { col: 'senha_dispositivo', def: 'TEXT DEFAULT NULL' },
    { col: 'senha_padrao_grade',def: 'TEXT DEFAULT NULL' },
    { col: 'senha_conta_online',def: 'TEXT DEFAULT NULL' },
  ];
  const cols = db.prepare("PRAGMA table_info(ordens_servico)").all().map(c => c.name);
  novas.forEach(({ col, def }) => {
    if (!cols.includes(col)) {
      try { db.prepare(`ALTER TABLE ordens_servico ADD COLUMN ${col} ${def}`).run(); } catch {}
    }
  });
};

router.get('/', authenticateToken, (req, res) => {
  try {
    const db = req.tenantDb;
    migrarColunasOS(db); // garante colunas novas
    const uid = req.user.ownerId;
    const { status, prioridade, search, page = 1, limit = 30 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    let q = `SELECT os.*, c.nome as cliente_nome, c.telefone as cliente_telefone,
             f.nome as funcionario_nome FROM ordens_servico os
             LEFT JOIN clientes c ON os.cliente_id = c.id
             LEFT JOIN funcionarios f ON os.funcionario_id = f.id
             WHERE os.usuario_id = ?`;
    const p = [uid];

    if (status)    { q += ' AND os.status = ?';    p.push(status); }
    if (prioridade){ q += ' AND os.prioridade = ?'; p.push(prioridade); }
    if (search)    { q += ' AND (os.equipamento LIKE ? OR os.numero_os LIKE ? OR c.nome LIKE ?)'; const s = `%${search}%`; p.push(s, s, s); }

    q += ` ORDER BY CASE os.prioridade WHEN 'urgente' THEN 1 WHEN 'alta' THEN 2 WHEN 'normal' THEN 3 ELSE 4 END, os.created_at DESC LIMIT ? OFFSET ?`;
    p.push(parseInt(limit), offset);

    res.json(db.prepare(q).all(...p));
  } catch (e) {
    console.error('Erro ao listar OS:', e);
    res.status(500).json({ error: 'Erro ao listar ordens de serviço' });
  }
});

router.get('/:id', authenticateToken, (req, res) => {
  try {
    const db = req.tenantDb;
    const uid = req.user.ownerId;
    const os = db.prepare(`
      SELECT os.*, c.nome as cliente_nome, c.email as cliente_email, c.telefone as cliente_telefone,
             f.nome as funcionario_nome FROM ordens_servico os
             LEFT JOIN clientes c ON os.cliente_id = c.id
             LEFT JOIN funcionarios f ON os.funcionario_id = f.id
             WHERE os.id = ? AND os.usuario_id = ?
    `).get(req.params.id, uid);

    if (!os) return res.status(404).json({ error: 'Ordem de serviço não encontrada' });

    // Buscar serviços e peças
    const servicos = db.prepare('SELECT * FROM os_servicos WHERE ordem_servico_id = ?').all(os.id);
    const pecas = db.prepare('SELECT * FROM os_pecas WHERE ordem_servico_id = ?').all(os.id);

    res.json({ ...os, servicos, pecas });
  } catch (e) {
    console.error('Erro ao buscar OS:', e);
    res.status(500).json({ error: 'Erro ao buscar ordem de serviço' });
  }
});

router.post('/', authenticateToken, checkTrialStatus, (req, res) => {
  try {
    const db = req.tenantDb;
    const uid = req.user.ownerId;
    const {
      cliente_id, funcionario_id, numero_os, equipamento, marca, modelo,
      numero_serie, cor, imei, imei2, acessorios, defeito_relatado, laudo_tecnico,
      servico_realizado, pecas_utilizadas, valor_pecas, valor_servico, valor_total,
      forma_pagamento_id, status, prioridade, categoria, checklist, anotacoes_checkin,
      anotacoes_internas, validade_orcamento, tipo, garantia_dias, data_previsao, observacoes,
      servicos, pecas, taxa_analise, taxa_ciente, tags, checklist_estados,
      senha_dispositivo, senha_padrao_grade, senha_conta_online
    } = req.body;

    if (!equipamento || !defeito_relatado) {
      // Derivar equipamento de marca+modelo quando o frontend nao envia o campo diretamente
      if (!equipamento && (marca || modelo)) {
        req.body.equipamento = [marca, modelo].filter(Boolean).join(' ').trim() || 'Não informado';
      } else if (!equipamento) {
        req.body.equipamento = 'Não informado';
      }
      // defeito_relatado nao e mais obrigatorio
      if (!req.body.defeito_relatado) req.body.defeito_relatado = '';
    }
    // Reatribuir após possível correção acima
    const equipamentoFinal = req.body.equipamento || equipamento || [marca, modelo].filter(Boolean).join(' ') || 'Não informado';
    const defeitoFinal = req.body.defeito_relatado || defeito_relatado || '';

    // Gerar número OS sequencial (1, 2, 3...) se não informado
    let generatedNumOS = numero_os;
    if (!generatedNumOS) {
      // Busca o último número sequencial usado por este usuário
      const lastOS = db.prepare(`
        SELECT numero_os FROM ordens_servico
        WHERE usuario_id = ?
        ORDER BY id DESC LIMIT 1
      `).get(uid);
      let nextNum = 1;
      if (lastOS?.numero_os) {
        // Extrai apenas os dígitos do final (suporta "OS-0001" ou "5" ou "OS-1774...")
        const match = String(lastOS.numero_os).match(/(\d+)$/);
        if (match) {
          const last = parseInt(match[1], 10);
          // Se for timestamp antigo (> 10 dígitos), começa do count total
          nextNum = last > 9999999 ? (db.prepare('SELECT COUNT(*) as c FROM ordens_servico WHERE usuario_id = ?').get(uid)?.c || 0) + 1 : last + 1;
        }
      }
      generatedNumOS = String(nextNum).padStart(4, '0');
    }

    const transaction = db.transaction(() => {
      const result = db.prepare(`
        INSERT INTO ordens_servico (
          usuario_id, cliente_id, funcionario_id, numero_os, equipamento, marca, modelo,
          numero_serie, cor, imei, imei2, acessorios, defeito_relatado, laudo_tecnico,
          servico_realizado, pecas_utilizadas, valor_pecas, valor_servico, valor_total,
          forma_pagamento_id, status, prioridade, categoria, checklist, anotacoes_checkin,
          anotacoes_internas, validade_orcamento, tipo, garantia_dias, data_previsao, observacoes,
          taxa_analise, taxa_ciente, tags, checklist_estados,
          senha_dispositivo, senha_padrao_grade, senha_conta_online
        ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
      `).run(
        uid, cliente_id||null, funcionario_id||null, generatedNumOS, equipamentoFinal, marca||null,
        modelo||null, numero_serie||null, cor||null, imei||null, imei2||null, acessorios||null,
        defeitoFinal, laudo_tecnico||null, servico_realizado||null, pecas_utilizadas||null,
        valor_pecas||0, valor_servico||0, valor_total||0, forma_pagamento_id||null,
        status||'aguardando', prioridade||'normal', categoria||null,
        checklist ? JSON.stringify(checklist) : null, anotacoes_checkin||null,
        anotacoes_internas||null, validade_orcamento||null, tipo||'os',
        garantia_dias||0, data_previsao||null, observacoes||null,
        taxa_analise||0, taxa_ciente ? 1 : 0,
        tags ? (typeof tags === 'string' ? tags : JSON.stringify(tags)) : '[]',
        checklist_estados ? (typeof checklist_estados === 'string' ? checklist_estados : JSON.stringify(checklist_estados)) : '{}',
        senha_dispositivo||null, senha_padrao_grade||null, senha_conta_online||null
      );

      const osId = result.lastInsertRowid;

      // Inserir serviços
      if (servicos && Array.isArray(servicos)) {
        const insertServico = db.prepare('INSERT INTO os_servicos (ordem_servico_id, nome, preco, quantidade) VALUES (?,?,?,?)');
        servicos.forEach(s => insertServico.run(osId, s.nome, s.preco||0, s.quantidade||1));
      }

      // Inserir peças
      if (pecas && Array.isArray(pecas)) {
        const insertPeca = db.prepare('INSERT INTO os_pecas (ordem_servico_id, produto_id, nome, preco, quantidade) VALUES (?,?,?,?,?)');
        pecas.forEach(p => insertPeca.run(osId, p.produto_id||null, p.nome, p.preco||0, p.quantidade||1));
      }

      return osId;
    });

    const osId = transaction();
    res.status(201).json({ message: 'Ordem de serviço criada com sucesso', osId, numero_os: generatedNumOS });
  } catch (e) {
    console.error('Erro ao criar OS:', e);
    res.status(500).json({ error: 'Erro ao criar ordem de serviço: ' + e.message });
  }
});

router.put('/:id', authenticateToken, checkTrialStatus, async (req, res) => {
  try {
    const db = req.tenantDb;
    migrarColunasOS(db); // garante colunas antes de update
    const uid = req.user.ownerId;
    const os = db.prepare('SELECT id FROM ordens_servico WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!os) return res.status(404).json({ error: 'Ordem de serviço não encontrada' });

    // Apenas dono e gerente podem cancelar uma OS
    if (req.body.status === 'cancelada') {
      if (req.user.isEmployee && req.user.funcao !== 'gerente') {
        const { manager_password } = req.body;
        let pwdValid = false;
        if (manager_password) {
          const bcrypt = (await import('bcryptjs')).default;
          const masterDb = (await import('../config/masterDatabase.js')).default;
          const tenant = masterDb.prepare('SELECT senha FROM tenants WHERE id = ?').get(req.user.tenantId);
          if (tenant && await bcrypt.compare(manager_password, tenant.senha)) pwdValid = true;
          if (!pwdValid && req.tenantDb) {
            const managers = req.tenantDb.prepare("SELECT id, senha FROM funcionarios WHERE funcao = 'gerente' AND ativo = 1").all();
            for (const m of managers) {
              if (m.senha && await bcrypt.compare(manager_password, m.senha)) { pwdValid = true; break; }
            }
          }
        }
        if (!pwdValid) {
          return res.status(403).json({ error: 'Acesso negado. Requer senha de aprovação de gerente.', requires_manager_password: true });
        }
      }
    }
    const fields = ['cliente_id','funcionario_id','equipamento','marca','modelo','numero_serie','cor','imei','imei2',
                    'acessorios','defeito_relatado','laudo_tecnico','servico_realizado','pecas_utilizadas','valor_pecas',
                    'valor_servico','valor_total','valor_pago','desconto','forma_pagamento_id','status','prioridade',
                    'categoria','checklist','anotacoes_checkin','anotacoes_internas','validade_orcamento','tipo',
                    'garantia_dias','garantia_data','motivo_cancelamento','data_previsao','data_conclusao',
                    'data_entrega','observacoes','taxa_analise','taxa_ciente','tags','checklist_estados',
                    'senha_dispositivo','senha_padrao_grade','senha_conta_online'];
    const updates = []; const vals = [];
    fields.forEach(f => { if (req.body[f] !== undefined) { updates.push(`${f} = ?`); vals.push(req.body[f]); }});

    if (updates.length > 0) {
      updates.push('updated_at = CURRENT_TIMESTAMP');
      vals.push(req.params.id);
      db.prepare(`UPDATE ordens_servico SET ${updates.join(', ')} WHERE id = ?`).run(...vals);
    }

    res.json({ message: 'Ordem de serviço atualizada com sucesso' });
  } catch (e) {
    console.error('Erro ao atualizar OS:', e);
    res.status(500).json({ error: 'Erro ao atualizar ordem de serviço' });
  }
});

// ── Atualizar apenas o STATUS da OS ────────────────────────────
router.put('/:id/status', authenticateToken, checkTrialStatus, async (req, res) => {
  try {
    const db  = req.tenantDb;
    const uid = req.user.ownerId;
    const { status, motivo } = req.body;

const VALID_STATUS = ['aguardando','em_analise','aprovado','aguardando_peca','em_andamento','concluido','entregue','cancelado'];
    if (!VALID_STATUS.includes(status)) {
      return res.status(400).json({ error: `Status inválido: ${status}` });
    }

    // Cancelar OS exige senha de autorização SEMPRE (dono e gerente incluídos)
    if (status === 'cancelado') {
      const { manager_password } = req.body;
      let pwdValid = false;
      if (manager_password) {
        const bcrypt = (await import('bcryptjs')).default;
        const masterDb = (await import('../config/masterDatabase.js')).default;
        const tenant = masterDb.prepare('SELECT senha FROM tenants WHERE id = ?').get(req.user.tenantId);
        if (tenant && await bcrypt.compare(manager_password, tenant.senha)) pwdValid = true;
        if (!pwdValid && req.tenantDb) {
          const managers = req.tenantDb.prepare("SELECT id, senha FROM funcionarios WHERE funcao = 'gerente' AND ativo = 1").all();
          for (const m of managers) {
            if (m.senha && await bcrypt.compare(manager_password, m.senha)) { pwdValid = true; break; }
          }
        }
      }
      if (!pwdValid) {
        return res.status(403).json({ error: 'Cancelamento requer senha de autorização do proprietário ou gerente.', requires_manager_password: true });
      }
    }

    const os = db.prepare('SELECT id FROM ordens_servico WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!os) return res.status(404).json({ error: 'Ordem de serviço não encontrada' });

    const updates = ['status = ?', 'updated_at = CURRENT_TIMESTAMP'];
    const vals    = [status];

    if (status === 'cancelado' && motivo) {
      updates.push('motivo_cancelamento = ?');
      vals.push(motivo);
    }
    if (status === 'concluido') {
      updates.push('data_conclusao = CURRENT_TIMESTAMP');
    }
    if (status === 'entregue') {
      updates.push('data_entrega = CURRENT_TIMESTAMP');
    }

    vals.push(req.params.id);
    db.prepare(`UPDATE ordens_servico SET ${updates.join(', ')} WHERE id = ?`).run(...vals);

    res.json({ message: 'Status atualizado com sucesso', status });
  } catch (e) {
    console.error('Erro ao atualizar status:', e);
    res.status(500).json({ error: 'Erro ao atualizar status da OS' });
  }
});

// ── PEÇAS ──────────────────────────────────────────────────────────────
// Adicionar peça a uma OS (baixa estoque automaticamente)
router.post('/:id/pecas', authenticateToken, checkTrialStatus, (req, res) => {
  try {
    const db  = req.tenantDb;
    const uid = req.user.ownerId;
    const os  = db.prepare('SELECT id FROM ordens_servico WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!os) return res.status(404).json({ error: 'OS não encontrada' });

    const { item_id, nome, preco, quantidade } = req.body;
    if (!nome) return res.status(400).json({ error: 'Nome da peça é obrigatório' });

    const qtd = parseInt(quantidade) || 1;
    const pr  = parseFloat(preco)    || 0;

    // Baixa estoque se item_id informado
    if (item_id) {
      const item = db.prepare('SELECT id, quantidade FROM estoque WHERE id = ? AND usuario_id = ?').get(item_id, uid);
      if (item) {
        const novaQtd = (item.quantidade || 0) - qtd;
        db.prepare('UPDATE estoque SET quantidade = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(novaQtd, item_id);
      }
    }

    const result = db.prepare(
      'INSERT INTO os_pecas (ordem_servico_id, produto_id, nome, preco, quantidade) VALUES (?,?,?,?,?)'
    ).run(os.id, item_id || null, nome, pr, qtd);

    res.status(201).json({ id: result.lastInsertRowid, item_id: item_id || null, nome, preco: pr, quantidade: qtd });
  } catch (e) {
    console.error('Erro ao adicionar peça:', e);
    res.status(500).json({ error: 'Erro ao adicionar peça: ' + e.message });
  }
});

// Atualizar peça de uma OS
router.put('/:id/pecas/:pecaId', authenticateToken, (req, res) => {
  try {
    const db  = req.tenantDb;
    const uid = req.user.ownerId;
    const os  = db.prepare('SELECT id FROM ordens_servico WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!os) return res.status(404).json({ error: 'OS não encontrada' });

    const { preco, quantidade } = req.body;
    db.prepare('UPDATE os_pecas SET preco = ?, quantidade = ? WHERE id = ? AND ordem_servico_id = ?')
      .run(parseFloat(preco) || 0, parseInt(quantidade) || 1, req.params.pecaId, os.id);

    res.json({ message: 'Peça atualizada' });
  } catch (e) {
    console.error('Erro ao atualizar peça:', e);
    res.status(500).json({ error: 'Erro ao atualizar peça' });
  }
});

// Remover peça de uma OS (devolve ao estoque)
router.delete('/:id/pecas/:pecaId', authenticateToken, (req, res) => {
  try {
    const db  = req.tenantDb;
    const uid = req.user.ownerId;
    const os  = db.prepare('SELECT id FROM ordens_servico WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!os) return res.status(404).json({ error: 'OS não encontrada' });

    const peca = db.prepare('SELECT * FROM os_pecas WHERE id = ? AND ordem_servico_id = ?').get(req.params.pecaId, os.id);
    if (!peca) return res.status(404).json({ error: 'Peça não encontrada' });

    // Devolve ao estoque se tinha produto_id
    if (peca.produto_id) {
      const item = db.prepare('SELECT id, quantidade FROM estoque WHERE id = ? AND usuario_id = ?').get(peca.produto_id, uid);
      if (item) {
        db.prepare('UPDATE estoque SET quantidade = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
          .run((item.quantidade || 0) + (peca.quantidade || 1), peca.produto_id);
      }
    }

    db.prepare('DELETE FROM os_pecas WHERE id = ?').run(req.params.pecaId);
    res.json({ message: 'Peça removida' });
  } catch (e) {
    console.error('Erro ao remover peça:', e);
    res.status(500).json({ error: 'Erro ao remover peça' });
  }
});

// ── SERVIÇOS ───────────────────────────────────────────────────────────
// Adicionar serviço a uma OS
router.post('/:id/servicos', authenticateToken, checkTrialStatus, (req, res) => {
  try {
    const db  = req.tenantDb;
    const uid = req.user.ownerId;
    const os  = db.prepare('SELECT id FROM ordens_servico WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!os) return res.status(404).json({ error: 'OS não encontrada' });

    const { nome, preco, quantidade } = req.body;
    if (!nome) return res.status(400).json({ error: 'Nome do serviço é obrigatório' });

    const result = db.prepare(
      'INSERT INTO os_servicos (ordem_servico_id, nome, preco, quantidade) VALUES (?,?,?,?)'
    ).run(os.id, nome, parseFloat(preco) || 0, parseInt(quantidade) || 1);

    res.status(201).json({ id: result.lastInsertRowid, nome, preco: parseFloat(preco) || 0, quantidade: parseInt(quantidade) || 1 });
  } catch (e) {
    console.error('Erro ao adicionar serviço:', e);
    res.status(500).json({ error: 'Erro ao adicionar serviço: ' + e.message });
  }
});

// Atualizar serviço de uma OS
router.put('/:id/servicos/:svcId', authenticateToken, (req, res) => {
  try {
    const db  = req.tenantDb;
    const uid = req.user.ownerId;
    const os  = db.prepare('SELECT id FROM ordens_servico WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!os) return res.status(404).json({ error: 'OS não encontrada' });

    const { nome, preco, quantidade } = req.body;
    db.prepare('UPDATE os_servicos SET nome = ?, preco = ?, quantidade = ? WHERE id = ? AND ordem_servico_id = ?')
      .run(nome, parseFloat(preco) || 0, parseInt(quantidade) || 1, req.params.svcId, os.id);

    res.json({ message: 'Serviço atualizado' });
  } catch (e) {
    console.error('Erro ao atualizar serviço:', e);
    res.status(500).json({ error: 'Erro ao atualizar serviço' });
  }
});

// Remover serviço de uma OS
router.delete('/:id/servicos/:svcId', authenticateToken, (req, res) => {
  try {
    const db  = req.tenantDb;
    const uid = req.user.ownerId;
    const os  = db.prepare('SELECT id FROM ordens_servico WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!os) return res.status(404).json({ error: 'OS não encontrada' });

    db.prepare('DELETE FROM os_servicos WHERE id = ? AND ordem_servico_id = ?').run(req.params.svcId, os.id);
    res.json({ message: 'Serviço removido' });
  } catch (e) {
    console.error('Erro ao remover serviço:', e);
    res.status(500).json({ error: 'Erro ao remover serviço' });
  }
});

// ── Faturar OS — gera venda e conta a receber ─────────────────────────
router.post('/:id/faturar', authenticateToken, checkTrialStatus, (req, res) => {
  try {
    const db  = req.tenantDb;
    const uid = req.user.ownerId;
    const { forma_pagamento } = req.body;

    const os = db.prepare(`
      SELECT os.*, c.nome as cliente_nome FROM ordens_servico os
      LEFT JOIN clientes c ON os.cliente_id = c.id
      WHERE os.id = ? AND os.usuario_id = ?
    `).get(req.params.id, uid);
    if (!os) return res.status(404).json({ error: 'OS não encontrada' });

    const servicos = db.prepare('SELECT * FROM os_servicos WHERE ordem_servico_id = ?').all(os.id);
    const pecas    = db.prepare('SELECT * FROM os_pecas WHERE ordem_servico_id = ?').all(os.id);

    // Calcular total (replica lógica do front: subtotal - desconto)
    const totalServicos = servicos.reduce((a, s) => a + (parseFloat(s.preco) * parseInt(s.quantidade || 1)), 0);
    const totalPecas    = pecas.reduce((a, p) => a + (parseFloat(p.preco) * parseInt(p.quantidade || 1)), 0);
    const subtotal      = totalServicos + totalPecas;

    let valorDesconto = 0;
    if (os.desconto) {
      try {
        const d = typeof os.desconto === 'string' ? JSON.parse(os.desconto) : os.desconto;
        valorDesconto = d.tipo === 'percent' ? (subtotal * parseFloat(d.valor || 0)) / 100 : parseFloat(d.valor || 0);
      } catch {}
    }
    const valorTotal = Math.max(0, subtotal - valorDesconto);

    // Monta lista de produtos para o campo produtos da venda
    const produtosVenda = [
      ...servicos.map(s => ({ produto_id: null, nome: s.nome, quantidade: s.quantidade || 1, preco_unitario: s.preco })),
      ...pecas.map(p    => ({ produto_id: p.produto_id || null, nome: p.nome, quantidade: p.quantidade || 1, preco_unitario: p.preco })),
    ];

    const faturarTransaction = db.transaction(() => {
      // 1. Criar venda
      const vendaResult = db.prepare(`
        INSERT INTO vendas (usuario_id, cliente_id, valor_total, produtos, desconto,
          forma_pagamento, status, observacoes)
        VALUES (?, ?, ?, ?, ?, ?, 'concluida', ?)
      `).run(
        uid, os.cliente_id || null, valorTotal, JSON.stringify(produtosVenda),
        valorDesconto, forma_pagamento || null,
        `OS #${os.numero_os}`
      );
      const vendaId = vendaResult.lastInsertRowid;

      // 2. Criar conta a receber
      const clienteNome = os.cliente_nome || 'Consumidor Final';
      db.prepare(`
        INSERT INTO contas_receber (usuario_id, cliente_id, descricao, valor, data_vencimento,
          data_recebimento, status, forma_pagamento, categoria, origem, venda_id)
        VALUES (?, ?, ?, ?, date('now'), date('now'), 'recebido', ?, 'Serviço OS', 'OS #'||?, ?)
      `).run(uid, os.cliente_id || null, `OS ${os.numero_os} — ${clienteNome}`,
             valorTotal, forma_pagamento || null, os.numero_os, vendaId);

      // 3. Atualizar OS com venda_id e status entregue
      db.prepare(`UPDATE ordens_servico SET valor_pago = ?, valor_total = ?, status = 'entregue', updated_at = CURRENT_TIMESTAMP WHERE id = ?`)
        .run(valorTotal, valorTotal, os.id);

      return vendaId;
    });

    const vendaId = faturarTransaction();
    res.json({ message: 'OS faturada com sucesso', venda_id: vendaId, valor_total: valorTotal });
  } catch (e) {
    console.error('Erro ao faturar OS:', e);
    res.status(500).json({ error: 'Erro ao faturar OS: ' + e.message });
  }
});

// ── Deletar OS inteira ─────────────────────────────────────────────────
router.delete('/:id', authenticateToken, checkRole(['gerente']), requireManagerPassword, (req, res) => {
  try {
    const db  = req.tenantDb;
    const uid = req.user.ownerId;
    const os  = db.prepare('SELECT id FROM ordens_servico WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!os) return res.status(404).json({ error: 'Ordem de serviço não encontrada' });
    db.prepare('DELETE FROM os_pecas WHERE ordem_servico_id = ?').run(os.id);
    db.prepare('DELETE FROM os_servicos WHERE ordem_servico_id = ?').run(os.id);
    db.prepare('DELETE FROM ordens_servico WHERE id = ?').run(os.id);
    res.json({ message: 'Ordem de serviço removida' });
  } catch (e) {
    res.status(500).json({ error: 'Erro ao remover ordem de serviço' });
  }
});

export default router;
