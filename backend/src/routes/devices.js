import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import { checkTrialStatus } from '../middleware/checkTrialStatus.js';

const router = express.Router();

// Listar aparelhos
router.get('/', authenticateToken, (req, res) => {
  try {
    const db = req.tenantDb;
    const uid = req.user.ownerId;
    const { tipo, condicao, marca, search, page = 1, limit = 50 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    let q = 'SELECT a.*, f.nome as fornecedor_nome FROM aparelhos a LEFT JOIN fornecedores f ON a.fornecedor_id = f.id WHERE a.usuario_id = ?';
    const p = [uid];

    if (tipo)    { q += ' AND a.tipo = ?';    p.push(tipo); }
    if (condicao){ q += ' AND a.condicao = ?'; p.push(condicao); }
    if (marca)   { q += ' AND a.marca LIKE ?'; p.push(`%${marca}%`); }
    if (search)  { q += ' AND (a.marca LIKE ? OR a.modelo LIKE ? OR a.imei LIKE ?)'; const s = `%${search}%`; p.push(s, s, s); }

    q += ` ORDER BY a.created_at DESC LIMIT ? OFFSET ?`;
    p.push(parseInt(limit), offset);

    const aparelhos = db.prepare(q).all(...p);
    res.json({ aparelhos, total: aparelhos.length, page: parseInt(page), limit: parseInt(limit) });
  } catch (e) {
    console.error('Erro ao listar aparelhos:', e);
    res.status(500).json({ error: 'Erro ao listar aparelhos' });
  }
});

// Buscar aparelho específico
router.get('/:id', authenticateToken, (req, res) => {
  try {
    const aparelho = req.tenantDb.prepare(
      'SELECT a.*, f.nome as fornecedor_nome FROM aparelhos a LEFT JOIN fornecedores f ON a.fornecedor_id = f.id WHERE a.id = ? AND a.usuario_id = ?'
    ).get(req.params.id, req.user.ownerId);
    if (!aparelho) return res.status(404).json({ error: 'Aparelho não encontrado' });
    res.json(aparelho);
  } catch (e) {
    res.status(500).json({ error: 'Erro ao buscar aparelho' });
  }
});

// Criar aparelho
router.post('/', authenticateToken, checkTrialStatus, (req, res) => {
  try {
    const db = req.tenantDb;
    const uid = req.user.ownerId;
    const {
      data_entrada, fornecedor_id, tipo, condicao, marca, modelo, cor, ram, armazenamento,
      imei, numero_serie, saude_bateria, reparado, custo_reparo, obs_condicoes, obs_reparos,
      preco_compra, preco_venda, imagem_url
    } = req.body;

    if (!marca || !modelo || preco_compra === undefined || preco_venda === undefined) {
      return res.status(400).json({ error: 'Marca, modelo, preço de compra e preço de venda são obrigatórios' });
    }

    const result = db.prepare(`
      INSERT INTO aparelhos (usuario_id, data_entrada, fornecedor_id, tipo, condicao, marca, modelo,
        cor, ram, armazenamento, imei, numero_serie, saude_bateria, reparado, custo_reparo,
        obs_condicoes, obs_reparos, preco_compra, preco_venda, imagem_url)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    `).run(
      uid, data_entrada||null, fornecedor_id||null, tipo||'CELULAR', condicao||'SEMINOVO',
      marca, modelo, cor||null, ram||null, armazenamento||null, imei||null, numero_serie||null,
      saude_bateria||null, reparado||'NAO', custo_reparo||0, obs_condicoes||null,
      obs_reparos||null, preco_compra, preco_venda, imagem_url||null
    );

    res.status(201).json({ message: 'Aparelho cadastrado com sucesso', aparelhoId: result.lastInsertRowid });
  } catch (e) {
    console.error('Erro ao cadastrar aparelho:', e);
    res.status(500).json({ error: 'Erro ao cadastrar aparelho: ' + e.message });
  }
});

// Atualizar aparelho
router.put('/:id', authenticateToken, checkTrialStatus, (req, res) => {
  try {
    const db = req.tenantDb;
    const uid = req.user.ownerId;
    const aparelho = db.prepare('SELECT id FROM aparelhos WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!aparelho) return res.status(404).json({ error: 'Aparelho não encontrado' });

    const fields = ['data_entrada','fornecedor_id','tipo','condicao','marca','modelo','cor','ram',
                    'armazenamento','imei','numero_serie','saude_bateria','reparado','custo_reparo',
                    'obs_condicoes','obs_reparos','preco_compra','preco_venda','imagem_url'];
    const updates = []; const vals = [];
    fields.forEach(f => { if (req.body[f] !== undefined) { updates.push(`${f} = ?`); vals.push(req.body[f]); }});
    if (updates.length === 0) return res.status(400).json({ error: 'Nenhum campo para atualizar' });

    updates.push('updated_at = CURRENT_TIMESTAMP'); vals.push(req.params.id, uid);
    db.prepare(`UPDATE aparelhos SET ${updates.join(', ')} WHERE id = ? AND usuario_id = ?`).run(...vals);
    res.json({ message: 'Aparelho atualizado com sucesso' });
  } catch (e) {
    res.status(500).json({ error: 'Erro ao atualizar aparelho' });
  }
});

// Deletar aparelho
router.delete('/:id', authenticateToken, (req, res) => {
  try {
    const db = req.tenantDb;
    const uid = req.user.ownerId;
    const aparelho = db.prepare('SELECT id FROM aparelhos WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!aparelho) return res.status(404).json({ error: 'Aparelho não encontrado' });
    db.prepare('DELETE FROM aparelhos WHERE id = ? AND usuario_id = ?').run(req.params.id, uid);
    res.json({ message: 'Aparelho removido com sucesso' });
  } catch (e) {
    res.status(500).json({ error: 'Erro ao remover aparelho' });
  }
});

// Toggle na vitrine
router.patch('/:id/vitrine', authenticateToken, (req, res) => {
  try {
    const db = req.tenantDb;
    const uid = req.user.ownerId;
    const aparelho = db.prepare('SELECT id, na_vitrine FROM aparelhos WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!aparelho) return res.status(404).json({ error: 'Aparelho não encontrado' });
    const novoValor = aparelho.na_vitrine ? 0 : 1;
    db.prepare('UPDATE aparelhos SET na_vitrine = ? WHERE id = ? AND usuario_id = ?').run(novoValor, req.params.id, uid);
    res.json({ na_vitrine: novoValor, message: novoValor ? 'Aparelho adicionado à vitrine' : 'Aparelho removido da vitrine' });
  } catch (e) {
    res.status(500).json({ error: 'Erro ao atualizar vitrine' });
  }
});

export default router;
