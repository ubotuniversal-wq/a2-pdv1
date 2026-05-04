import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import { checkTrialStatus } from '../middleware/checkTrialStatus.js';

const router = express.Router();

// Listar clientes
router.get('/', authenticateToken, (req, res) => {
  try {
    const db = req.tenantDb;
    const uid = req.user.ownerId;
    const { search, page = 1, limit = 50 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    let q = 'SELECT * FROM clientes WHERE usuario_id = ?';
    const p = [uid];

    if (search) {
      q += ' AND (nome LIKE ? OR email LIKE ? OR telefone LIKE ? OR cpf LIKE ?)';
      const s = `%${search}%`;
      p.push(s, s, s, s);
    }

    const total = db.prepare(q.replace('SELECT *', 'SELECT COUNT(*) as cnt')).get(...p)?.cnt || 0;
    q += ` ORDER BY nome ASC LIMIT ? OFFSET ?`;
    p.push(parseInt(limit), offset);

    res.json({ clientes: db.prepare(q).all(...p), total, page: parseInt(page), limit: parseInt(limit) });
  } catch (e) {
    console.error('Erro ao listar clientes:', e);
    res.status(500).json({ error: 'Erro ao listar clientes' });
  }
});

// Buscar cliente específico
router.get('/:id', authenticateToken, (req, res) => {
  try {
    const db = req.tenantDb;
    const uid = req.user.ownerId;
    const cliente = db.prepare('SELECT * FROM clientes WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!cliente) return res.status(404).json({ error: 'Cliente não encontrado' });
    res.json(cliente);
  } catch (e) {
    console.error('Erro ao buscar cliente:', e);
    res.status(500).json({ error: 'Erro ao buscar cliente' });
  }
});

// Criar cliente
router.post('/', authenticateToken, checkTrialStatus, (req, res) => {
  try {
    const db = req.tenantDb;
    const uid = req.user.ownerId;
    const { nome, email, telefone, cpf, endereco, cidade, estado, cep, data_nascimento, observacoes } = req.body;

    if (!nome) return res.status(400).json({ error: 'Nome é obrigatório' });
    if (!cpf) return res.status(400).json({ error: 'CPF é obrigatório' });
    if (!telefone) return res.status(400).json({ error: 'Telefone é obrigatório' });


    // Verificar CPF duplicado
    if (cpf) {
      const existing = db.prepare('SELECT id FROM clientes WHERE cpf = ? AND usuario_id = ?').get(cpf, uid);
      if (existing) return res.status(400).json({ error: 'CPF já cadastrado' });
    }

    const result = db.prepare(`
      INSERT INTO clientes (usuario_id, nome, email, telefone, cpf, endereco, cidade, estado, cep, data_nascimento, observacoes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(uid, nome, email || null, telefone || null, cpf || null, endereco || null, cidade || null, estado || null, cep || null, data_nascimento || null, observacoes || null);

    res.status(201).json({ message: 'Cliente cadastrado com sucesso', clienteId: result.lastInsertRowid });
  } catch (e) {
    console.error('Erro ao criar cliente:', e);
    res.status(500).json({ error: 'Erro ao cadastrar cliente' });
  }
});

// Atualizar cliente
router.put('/:id', authenticateToken, checkTrialStatus, (req, res) => {
  try {
    const db = req.tenantDb;
    const uid = req.user.ownerId;
    const { id } = req.params;

    const cliente = db.prepare('SELECT id FROM clientes WHERE id = ? AND usuario_id = ?').get(id, uid);
    if (!cliente) return res.status(404).json({ error: 'Cliente não encontrado' });

    const fields = ['nome','email','telefone','cpf','endereco','cidade','estado','cep','data_nascimento','observacoes'];
    const updates = []; const vals = [];
    fields.forEach(f => {
      if (req.body[f] !== undefined) { updates.push(`${f} = ?`); vals.push(req.body[f]); }
    });

    if (updates.length === 0) return res.status(400).json({ error: 'Nenhum campo para atualizar' });

    vals.push(id, uid);
    db.prepare(`UPDATE clientes SET ${updates.join(', ')} WHERE id = ? AND usuario_id = ?`).run(...vals);
    res.json({ message: 'Cliente atualizado com sucesso' });
  } catch (e) {
    console.error('Erro ao atualizar cliente:', e);
    res.status(500).json({ error: 'Erro ao atualizar cliente' });
  }
});

// Deletar cliente
router.delete('/:id', authenticateToken, checkTrialStatus, (req, res) => {
  try {
    const db = req.tenantDb;
    const uid = req.user.ownerId;
    const cliente = db.prepare('SELECT id FROM clientes WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!cliente) return res.status(404).json({ error: 'Cliente não encontrado' });
    db.prepare('DELETE FROM clientes WHERE id = ? AND usuario_id = ?').run(req.params.id, uid);
    res.json({ message: 'Cliente removido com sucesso' });
  } catch (e) {
    console.error('Erro ao deletar cliente:', e);
    res.status(500).json({ error: 'Erro ao remover cliente' });
  }
});

export default router;
