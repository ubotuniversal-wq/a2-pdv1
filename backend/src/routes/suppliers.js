import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import { checkTrialStatus } from '../middleware/checkTrialStatus.js';

const router = express.Router();

router.get('/', authenticateToken, (req, res) => {
  try {
    const uid = req.user.ownerId;
    const { ativo } = req.query;
    let q = 'SELECT * FROM fornecedores WHERE usuario_id = ?';
    const p = [uid];
    if (ativo !== undefined) { q += ' AND ativo = ?'; p.push(ativo === '1' || ativo === 'true' ? 1 : 0); }
    q += ' ORDER BY nome';
    res.json(req.tenantDb.prepare(q).all(...p));
  } catch (e) { res.status(500).json({ error: 'Erro ao listar fornecedores' }); }
});

router.get('/:id', authenticateToken, (req, res) => {
  try {
    const f = req.tenantDb.prepare('SELECT * FROM fornecedores WHERE id = ? AND usuario_id = ?').get(req.params.id, req.user.ownerId);
    if (!f) return res.status(404).json({ error: 'Fornecedor não encontrado' });
    res.json(f);
  } catch (e) { res.status(500).json({ error: 'Erro ao buscar fornecedor' }); }
});

router.post('/', authenticateToken, checkTrialStatus, (req, res) => {
  try {
    const uid = req.user.ownerId;
    const { nome, cnpj, email, telefone, endereco, cidade, estado, cep, contato_nome, contato_telefone, observacoes } = req.body;
    if (!nome) return res.status(400).json({ error: 'Nome é obrigatório' });
    const result = req.tenantDb.prepare(`
      INSERT INTO fornecedores (usuario_id, nome, cnpj, email, telefone, endereco, cidade, estado, cep, contato_nome, contato_telefone, observacoes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(uid, nome, cnpj||null, email||null, telefone||null, endereco||null, cidade||null, estado||null, cep||null, contato_nome||null, contato_telefone||null, observacoes||null);
    res.status(201).json({ message: 'Fornecedor cadastrado', fornecedorId: result.lastInsertRowid });
  } catch (e) { res.status(500).json({ error: 'Erro ao cadastrar fornecedor' }); }
});

router.put('/:id', authenticateToken, checkTrialStatus, (req, res) => {
  try {
    const uid = req.user.ownerId;
    const f = req.tenantDb.prepare('SELECT id FROM fornecedores WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!f) return res.status(404).json({ error: 'Fornecedor não encontrado' });
    const fields = ['nome','cnpj','email','telefone','endereco','cidade','estado','cep','contato_nome','contato_telefone','observacoes','ativo'];
    const updates = []; const vals = [];
    fields.forEach(fld => { if (req.body[fld] !== undefined) { updates.push(`${fld} = ?`); vals.push(req.body[fld]); }});
    if (updates.length === 0) return res.status(400).json({ error: 'Nenhum campo para atualizar' });
    updates.push('updated_at = CURRENT_TIMESTAMP'); vals.push(req.params.id, uid);
    req.tenantDb.prepare(`UPDATE fornecedores SET ${updates.join(', ')} WHERE id = ? AND usuario_id = ?`).run(...vals);
    res.json({ message: 'Fornecedor atualizado' });
  } catch (e) { res.status(500).json({ error: 'Erro ao atualizar fornecedor' }); }
});

router.delete('/:id', authenticateToken, checkTrialStatus, (req, res) => {
  try {
    const uid = req.user.ownerId;
    const f = req.tenantDb.prepare('SELECT id FROM fornecedores WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!f) return res.status(404).json({ error: 'Fornecedor não encontrado' });
    req.tenantDb.prepare('DELETE FROM fornecedores WHERE id = ? AND usuario_id = ?').run(req.params.id, uid);
    res.json({ message: 'Fornecedor removido' });
  } catch (e) { res.status(500).json({ error: 'Erro ao remover fornecedor' }); }
});

export default router;
