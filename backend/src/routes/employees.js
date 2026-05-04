import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import path from 'path';
import { fileURLToPath } from 'url';
import masterDb from '../config/masterDatabase.js';
import { openTenantDb } from '../config/tenantManager.js';
import { authenticateToken } from '../middleware/auth.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();

// ── Login de funcionário ──────────────────────────────────────────
// O funcionário fornece email + senha. Buscamos o tenant pelo email do funcionário.
router.post('/login', async (req, res) => {
  try {
    const { email, senha } = req.body;
    if (!email || !senha) {
      return res.status(400).json({ error: 'Email e senha são obrigatórios' });
    }

    // Buscar em qual tenant este funcionário existe
    // Buscamos todos os tenants e procuramos o email nas tabelas de funcionários
    const tenants = masterDb.prepare(
      "SELECT id, db_path, status, trial_ends_at FROM tenants WHERE status IN ('trial','ativo') AND db_path != 'admin'"
    ).all();

    let funcionario = null;
    let tenantFound = null;

    for (const tenant of tenants) {
      try {
        // Resolve db_path exatamente como tenantContext.js faz
        const legacyValues = ['pending', 'setup', 'admin', null, undefined, ''];
        if (legacyValues.includes(tenant.db_path)) continue;
        const resolvedPath = path.isAbsolute(tenant.db_path)
          ? tenant.db_path
          : path.join(__dirname, '../../database', tenant.db_path);
        const tenantDb = openTenantDb(tenant.id, resolvedPath);
        const f = tenantDb.prepare(
          'SELECT * FROM funcionarios WHERE email = ? AND ativo = 1'
        ).get(email);
        if (f) {
          funcionario = f;
          tenantFound = tenant;
          break;
        }
      } catch (e) { /* db pode não existir ainda */ }
    }

    if (!funcionario) {
      return res.status(401).json({ error: 'Email ou senha inválidos' });
    }

    if (!funcionario.senha) {
      return res.status(401).json({ error: 'Conta não configurada. Solicite senha ao administrador.' });
    }

    const validPassword = await bcrypt.compare(senha, funcionario.senha);
    if (!validPassword) {
      return res.status(401).json({ error: 'Email ou senha inválidos' });
    }

    // Verificar status do tenant
    if (tenantFound.status === 'bloqueado' || tenantFound.status === 'cancelado') {
      return res.status(403).json({ error: 'Conta da empresa bloqueada. Contate o administrador.' });
    }

    // Atualizar último acesso (reutiliza o mesmo resolvedPath para não abrir o DB duas vezes)
    const tenantDbFinal = openTenantDb(tenantFound.id,
      path.isAbsolute(tenantFound.db_path)
        ? tenantFound.db_path
        : path.join(__dirname, '../../database', tenantFound.db_path)
    );
    tenantDbFinal.prepare('UPDATE funcionarios SET ultimo_acesso = CURRENT_TIMESTAMP WHERE id = ?').run(funcionario.id);

    const token = jwt.sign(
      {
        tenantId: tenantFound.id,
        employeeId: funcionario.id,
        email: funcionario.email,
        nome: funcionario.nome,
        funcao: funcionario.funcao,
        isEmployee: true
      },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );

    const { senha: _, ...funcionarioData } = funcionario;
    res.json({ message: 'Login realizado com sucesso', token, user: { ...funcionarioData, isEmployee: true } });
  } catch (error) {
    console.error('Erro no login de funcionário:', error);
    res.status(500).json({ error: 'Erro ao realizar login' });
  }
});

// ── Listar funcionários ───────────────────────────────────────────
router.get('/', authenticateToken, (req, res) => {
  try {
    const db = req.tenantDb;
    const uid = req.user.ownerId;
    const { page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const total = db.prepare('SELECT COUNT(*) as cnt FROM funcionarios WHERE usuario_id = ?').get(uid)?.cnt || 0;
    const funcionarios = db.prepare(
      'SELECT id,nome,email,funcao,permissoes,ativo,ultimo_acesso,created_at FROM funcionarios WHERE usuario_id = ? ORDER BY nome LIMIT ? OFFSET ?'
    ).all(uid, parseInt(limit), offset);

    res.json({ funcionarios, total, page: parseInt(page), limit: parseInt(limit) });
  } catch (e) {
    console.error('Erro ao listar funcionários:', e);
    res.status(500).json({ error: 'Erro ao listar funcionários' });
  }
});

// ── Buscar funcionário específico ─────────────────────────────────
router.get('/:id', authenticateToken, (req, res) => {
  try {
    const db = req.tenantDb;
    const uid = req.user.ownerId;
    const f = db.prepare('SELECT id,nome,email,funcao,permissoes,ativo,ultimo_acesso,created_at FROM funcionarios WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!f) return res.status(404).json({ error: 'Funcionário não encontrado' });
    res.json(f);
  } catch (e) {
    console.error('Erro ao buscar funcionário:', e);
    res.status(500).json({ error: 'Erro ao buscar funcionário' });
  }
});

// ── Cadastrar funcionário ─────────────────────────────────────────
router.post('/', authenticateToken, async (req, res) => {
  try {
    if (req.user.isEmployee) {
      return res.status(403).json({ error: 'Apenas o proprietário pode cadastrar funcionários' });
    }

    const db = req.tenantDb;
    const uid = req.user.ownerId;
    const { nome, email, funcao, senha, permissoes } = req.body;

    if (!nome || !email || !funcao) {
      return res.status(400).json({ error: 'Nome, email e função são obrigatórios' });
    }

    const validFuncoes = ['vendedor', 'estoque', 'suporte', 'gerente', 'admin'];
    if (!validFuncoes.includes(funcao)) {
      return res.status(400).json({ error: 'Função inválida' });
    }

    if (senha && senha.length < 6) {
      return res.status(400).json({ error: 'Senha deve ter no mínimo 6 caracteres' });
    }

    const existing = db.prepare('SELECT id FROM funcionarios WHERE email = ?').get(email);
    if (existing) return res.status(400).json({ error: 'Email já cadastrado' });

    let hashedPassword = null;
    if (senha) hashedPassword = await bcrypt.hash(senha, 10);

    const permissoesJson = permissoes
      ? (typeof permissoes === 'string' ? permissoes : JSON.stringify(permissoes))
      : '[]';

    const result = db.prepare(`
      INSERT INTO funcionarios (usuario_id, nome, email, funcao, senha, permissoes)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(uid, nome, email, funcao, hashedPassword, permissoesJson);

    res.status(201).json({ message: 'Funcionário cadastrado com sucesso', funcionarioId: result.lastInsertRowid });
  } catch (e) {
    console.error('Erro ao cadastrar funcionário:', e);
    res.status(500).json({ error: 'Erro ao cadastrar funcionário: ' + e.message });
  }
});

// ── Definir/alterar senha ─────────────────────────────────────────
router.put('/:id/password', authenticateToken, async (req, res) => {
  try {
    if (req.user.isEmployee) {
      return res.status(403).json({ error: 'Apenas o proprietário pode alterar senhas' });
    }

    const db = req.tenantDb;
    const uid = req.user.ownerId;
    const { senha } = req.body;

    if (!senha || senha.length < 6) {
      return res.status(400).json({ error: 'Senha deve ter no mínimo 6 caracteres' });
    }

    const f = db.prepare('SELECT id FROM funcionarios WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!f) return res.status(404).json({ error: 'Funcionário não encontrado' });

    const hashedPassword = await bcrypt.hash(senha, 10);
    db.prepare('UPDATE funcionarios SET senha = ? WHERE id = ? AND usuario_id = ?').run(hashedPassword, req.params.id, uid);
    res.json({ message: 'Senha atualizada com sucesso' });
  } catch (e) {
    console.error('Erro ao atualizar senha:', e);
    res.status(500).json({ error: 'Erro ao atualizar senha' });
  }
});

// ── Atualizar funcionário ─────────────────────────────────────────
router.put('/:id', authenticateToken, (req, res) => {
  try {
    const db = req.tenantDb;
    const uid = req.user.ownerId;
    const { id } = req.params;

    const f = db.prepare('SELECT id FROM funcionarios WHERE id = ? AND usuario_id = ?').get(id, uid);
    if (!f) return res.status(404).json({ error: 'Funcionário não encontrado' });

    const { nome, email, funcao, ativo } = req.body;
    const updates = []; const vals = [];

    if (nome) { updates.push('nome = ?'); vals.push(nome); }
    if (email) { updates.push('email = ?'); vals.push(email); }
    if (funcao) {
      const validFuncoes = ['vendedor', 'estoque', 'suporte', 'gerente', 'admin'];
      if (!validFuncoes.includes(funcao)) return res.status(400).json({ error: 'Função inválida' });
      updates.push('funcao = ?'); vals.push(funcao);
    }
    if (ativo !== undefined) { updates.push('ativo = ?'); vals.push(ativo ? 1 : 0); }

    if (updates.length === 0) return res.status(400).json({ error: 'Nenhum campo para atualizar' });

    vals.push(id, uid);
    db.prepare(`UPDATE funcionarios SET ${updates.join(', ')} WHERE id = ? AND usuario_id = ?`).run(...vals);
    res.json({ message: 'Funcionário atualizado com sucesso' });
  } catch (e) {
    console.error('Erro ao atualizar funcionário:', e);
    res.status(500).json({ error: 'Erro ao atualizar funcionário' });
  }
});

// ── Deletar funcionário ───────────────────────────────────────────
router.delete('/:id', authenticateToken, (req, res) => {
  try {
    const db = req.tenantDb;
    const uid = req.user.ownerId;
    const f = db.prepare('SELECT id FROM funcionarios WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!f) return res.status(404).json({ error: 'Funcionário não encontrado' });
    db.prepare('DELETE FROM funcionarios WHERE id = ? AND usuario_id = ?').run(req.params.id, uid);
    res.json({ message: 'Funcionário removido com sucesso' });
  } catch (e) {
    console.error('Erro ao deletar funcionário:', e);
    res.status(500).json({ error: 'Erro ao remover funcionário' });
  }
});

export default router;
