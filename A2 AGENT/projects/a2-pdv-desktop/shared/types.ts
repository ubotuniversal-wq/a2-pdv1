export type PaymentMethod =
  | 'dinheiro'
  | 'pix'
  | 'debito'
  | 'credito';

export type ServiceOrderStatus = 'em_analise' | 'aguardando_peca' | 'pronto' | 'entregue';
export type SearchCategory = 'produtos' | 'clientes' | 'funcoes' | 'imei';

export interface AppStatus {
  setupComplete: boolean;
  online: boolean;
  syncStatus: 'synced' | 'offline';
  pendingSync: number;
}

export interface UserSession {
  id: number;
  name: string;
  email: string;
  role: string;
}

export interface StoreSetup {
  storeName: string;
  ownerName: string;
  email: string;
  phone: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface SavedLoginState {
  email: string;
  password: string;
  rememberPassword: boolean;
  hasSavedPassword: boolean;
}

export interface SaveLoginPreferencePayload {
  email: string;
  password: string;
  rememberPassword: boolean;
}

export interface Customer {
  id: number;
  nome: string;
  whatsapp: string;
  telefone: string;
  email: string;
  permiteCrediario: boolean;
  limiteCredito: number;
  saldoDevedor: number;
}

export interface CustomerPayload {
  nome: string;
  whatsapp: string;
  telefone: string;
  email: string;
  permiteCrediario: boolean;
  limiteCredito: number;
}

export interface Product {
  id: number;
  nome: string;
  codigoBarras: string;
  referencia: string;
  precoCusto: number;
  precoVenda: number;
  comissaoPct: number;
  garantiaDiasPadrao: number;
  controlarEstoque: boolean;
  controlarImei: boolean;
  bloquearSemEstoque: boolean;
  permiteFracionado: boolean;
  estoqueAtual: number;
  estoqueMinimo: number;
}

export interface ProductPayload {
  nome: string;
  codigoBarras: string;
  referencia: string;
  precoCusto: number;
  precoVenda: number;
  comissaoPct: number;
  garantiaDiasPadrao: number;
  controlarEstoque: boolean;
  controlarImei: boolean;
  bloquearSemEstoque: boolean;
  permiteFracionado: boolean;
  estoqueAtual: number;
  estoqueMinimo: number;
  imeiInicial?: string;
}

export interface PaymentLine {
  forma: PaymentMethod;
  valor: number;
  parcelas: number;
  taxaPct: number;
}

export interface AccountReceivePayload {
  accountId: number;
  valor: number;
  observacao?: string;
}

export interface CartLine {
  produtoId: number;
  quantidade: number;
  imeiNumero?: string;
}

export interface CheckoutPayload {
  clienteId: number | null;
  desconto: number;
  itens: CartLine[];
  pagamentos: PaymentLine[];
}

export interface CheckoutSummary {
  subtotal: number;
  desconto: number;
  total: number;
  totalTaxas: number;
  totalLiquido: number;
  margemPct: number;
  belowCost: boolean;
  crediarioDisponivel: number;
  customerAllowsCrediario: boolean;
  paymentDifference: number;
}

export interface SearchResult {
  id: string;
  category: SearchCategory;
  title: string;
  subtitle: string;
  target: string;
}

export interface ServiceOrderPayload {
  clienteId: number | null;
  imeiId: number | null;
  status: ServiceOrderStatus;
  prioridade: 'normal' | 'vip' | 'urgente';
  descricao: string;
  diagnostico: string;
  valorServico: number;
  garantiaDias: number;
  previsaoEntrega: string | null;
}

export interface ServiceOrder {
  id: number;
  status: ServiceOrderStatus;
  prioridade: string;
  descricao: string;
  diagnostico: string;
  valorServico: number;
  previsaoEntrega: string | null;
  criadoEm: string;
}

export interface AccountsReceivable {
  id: number;
  clienteId: number | null;
  clienteNome: string;
  descricao: string;
  valorOriginal: number;
  valorPago: number;
  saldo: number;
  vencimento: string | null;
  status: string;
  vencido: boolean;
}
