/**
 * checkRole — middleware de controle de acesso por função.
 *
 * Uso nas rotas:
 *   router.delete('/:id', authenticateToken, checkRole(['gerente']), handler);
 *
 * O dono (usuário principal, isEmployee=false) sempre passa.
 * Funcionários só passam se a sua funcao estiver na lista.
 */
export const checkRole = (roles) => async (req, res, next) => {
  // Dono nunca é bloqueado
  if (!req.user?.isEmployee) return next();

  const funcao = req.user.funcao;
  if (roles.includes(funcao)) return next();

  // Override: se enviar senha de gerente/dono no body
  const { manager_password } = req.body;
  if (manager_password) {
    const bcrypt = (await import('bcryptjs')).default;
    const masterDb = (await import('../config/masterDatabase.js')).default;
    
    // Testa senha do dono
    const tenant = masterDb.prepare('SELECT senha FROM tenants WHERE id = ?').get(req.user.tenantId);
    if (tenant && await bcrypt.compare(manager_password, tenant.senha)) {
      return next();
    }
    
    // Testa senha dos gerentes
    if (req.tenantDb) {
      const managers = req.tenantDb.prepare("SELECT id, senha FROM funcionarios WHERE funcao = 'gerente' AND ativo = 1").all();
      for (const m of managers) {
        if (m.senha && await bcrypt.compare(manager_password, m.senha)) {
          return next();
        }
      }
    }
  }

  return res.status(403).json({
    error: 'Acesso negado. Ação restrita a gerentes. Insira a senha de aprovação se aplicável.',
    funcao_necessaria: roles,
    sua_funcao: funcao,
    requires_manager_password: true
  });
};

export const requireManagerPassword = async (req, res, next) => {
  const { manager_password } = req.body;
  if (!manager_password) {
    return res.status(403).json({ error: 'Ação restrita. Insira a senha do proprietário ou gerente para confirmar.', requires_manager_password: true });
  }
  
  const bcrypt = (await import('bcryptjs')).default;
  const masterDb = (await import('../config/masterDatabase.js')).default;
  
  let pwdValid = false;
  const tenant = masterDb.prepare('SELECT senha FROM tenants WHERE id = ?').get(req.user.tenantId);
  if (tenant && await bcrypt.compare(manager_password, tenant.senha)) {
    pwdValid = true;
  }
  
  if (!pwdValid && req.tenantDb) {
    const managers = req.tenantDb.prepare("SELECT id, senha FROM funcionarios WHERE funcao = 'gerente' AND ativo = 1").all();
    for (const m of managers) {
      if (m.senha && await bcrypt.compare(manager_password, m.senha)) {
        pwdValid = true; break;
      }
    }
  }

  if (pwdValid) {
    return next();
  }

  return res.status(403).json({ error: 'Senha de aprovação incorreta.', requires_manager_password: true });
};

/**
 * Limites de desconto por função.
 * Retorna o desconto máximo permitido (0-100) ou null para ilimitado.
 */
export const limiteDescontoPorFuncao = (funcao, isEmployee) => {
  if (!isEmployee) return null;          // dono: sem limite
  if (funcao === 'gerente') return 20;   // gerente: até 20%
  return 10;                             // vendedor/tecnico: até 10%
};
