import jwt from 'jsonwebtoken';
import masterDb from '../config/masterDatabase.js';

export const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Token não fornecido' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (!decoded || !decoded.tenantId) {
      return res.status(403).json({ error: 'Token inválido' });
    }

    req.user = decoded;

    // ownerId no banco do tenant é sempre 1 (usuário interno do tenant)
    req.user.ownerId = 1;

    if (decoded.isEmployee) {
      if (!decoded.employeeId) {
        return res.status(403).json({ error: 'Token de funcionário inválido' });
      }
      req.user.employeeId = decoded.employeeId;
    }

    next();
  } catch (error) {
    console.error('Erro ao verificar token:', error.message);
    return res.status(403).json({ error: 'Token inválido ou expirado' });
  }
};

export default authenticateToken;
