import express from 'express';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Get current user's profile (tenant owner or employee)
router.get('/me', authenticateToken, (req, res) => {
  try {
    const db = req.tenantDb;
    const uid = req.user.ownerId;

    if (req.user.isEmployee) {
      const employee = db.prepare('SELECT id,nome,email,funcao,permissoes,ativo FROM funcionarios WHERE id = ?').get(req.user.employeeId);
      return res.json({ ...employee, isEmployee: true });
    }

    const user = db.prepare('SELECT id,nome,email,telefone,endereco FROM usuarios WHERE id = ?').get(uid);
    res.json({ ...user, isEmployee: false });
  } catch (e) {
    res.status(500).json({ error: 'Erro ao buscar perfil' });
  }
});

export default router;
