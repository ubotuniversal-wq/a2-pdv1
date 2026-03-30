/**
 * checkRole — middleware de controle de acesso por função.
 *
 * Uso nas rotas:
 *   router.delete('/:id', authenticateToken, checkRole(['gerente']), handler);
 *
 * O dono (usuário principal, isEmployee=false) sempre passa.
 * Funcionários só passam se a sua funcao estiver na lista.
 */
export const checkRole = (roles) => (req, res, next) => {
  // Dono nunca é bloqueado
  if (!req.user?.isEmployee) return next();

  const funcao = req.user.funcao;
  if (roles.includes(funcao)) return next();

  return res.status(403).json({
    error: 'Acesso negado. Você não tem permissão para esta ação.',
    funcao_necessaria: roles,
    sua_funcao: funcao,
  });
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
