import { useAuth } from '../context/AuthContext';

/**
 * usePermissions — retorna as capacidades do usuário logado.
 *
 * Uso:
 *   const { podeCancelar, podeVerFinanceiro, limiteDesconto } = usePermissions();
 */
export const usePermissions = () => {
  const { user } = useAuth();

  // Dono (login principal, não é funcionário) — acesso total
  if (!user?.isEmployee) {
    return {
      funcao: 'dono',
      podeCancelar: true,
      podeVerFinanceiro: true,
      podeVerFornecedores: true,
      podeVerRelatorios: true,
      podeGerenciarFuncionarios: true,
      podeAcessarConfiguracoes: true,
      podeGerenciarEstoque: true,
      podeVerAparelhos: true,
      podeVerVitrine: true,
      limiteDesconto: null, // sem limite
    };
  }

  const funcao = user.funcao;

  // Gerente — quase tudo, sem Funcionários e sem Config da loja
  if (funcao === 'gerente') {
    return {
      funcao,
      podeCancelar: true,
      podeVerFinanceiro: true,
      podeVerFornecedores: true,
      podeVerRelatorios: true,
      podeGerenciarFuncionarios: false,
      podeAcessarConfiguracoes: false,
      podeGerenciarEstoque: true,
      podeVerAparelhos: true,
      podeVerVitrine: false,
      limiteDesconto: 20,
    };
  }

  // Técnico — OS, vendas, aparelhos, clientes
  if (funcao === 'tecnico') {
    return {
      funcao,
      podeCancelar: false,
      podeVerFinanceiro: false,
      podeVerFornecedores: false,
      podeVerRelatorios: false,
      podeGerenciarFuncionarios: false,
      podeAcessarConfiguracoes: false,
      podeGerenciarEstoque: false,
      podeVerAparelhos: true,
      podeVerVitrine: false,
      limiteDesconto: 10,
    };
  }

  // Vendedor — vendas e OS (entrada), clientes
  return {
    funcao,
    podeCancelar: false,
    podeVerFinanceiro: false,
    podeVerFornecedores: false,
    podeVerRelatorios: false,
    podeGerenciarFuncionarios: false,
    podeAcessarConfiguracoes: false,
    podeGerenciarEstoque: false,
    podeVerAparelhos: false,
    podeVerVitrine: false,
    limiteDesconto: 10,
  };
};
