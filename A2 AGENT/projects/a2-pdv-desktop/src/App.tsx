import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { CreditCard, FolderClock, Plus, Search, Smartphone, Users, Wrench, X } from 'lucide-react';
import type {
  AccountsReceivable,
  AppStatus,
  CheckoutSummary,
  Customer,
  PaymentLine,
  PaymentMethod,
  Product,
  ServiceOrder,
} from '../shared/types';

type Screen = 'setup' | 'login' | 'workspace';
type Section = 'checkout' | 'customers' | 'accounts' | 'orders';

const paymentOrder: PaymentMethod[] = ['dinheiro', 'pix', 'debito', 'credito'];

const paymentLabels: Record<string, string> = {
  dinheiro: 'Dinheiro',
  pix: 'PIX',
  debito: 'Débito',
  credito: 'Crédito',
  cheque: 'Cheque',
  conta: 'Conta',
  crediario: 'Crediário',
};

function money(value: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(value || 0));
}

function roundCurrency(value: number) {
  return Math.round(value * 100) / 100;
}

function buildPayment(method: PaymentMethod, total: number): PaymentLine {
  return {
    forma: method,
    valor: Math.max(0, roundCurrency(total)),
    parcelas: method === 'credito' ? 2 : 1,
    taxaPct: method === 'credito' ? 4.99 : method === 'debito' ? 1.99 : 0,
  };
}

export default function App() {
  const [screen, setScreen] = useState<Screen>('login');
  const [status, setStatus] = useState<AppStatus | null>(null);
  const [section, setSection] = useState<Section>('checkout');
  const [feedback, setFeedback] = useState('');
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [accounts, setAccounts] = useState<AccountsReceivable[]>([]);
  const [orders, setOrders] = useState<ServiceOrder[]>([]);
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [search, setSearch] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [setupForm, setSetupForm] = useState({ storeName: '', ownerName: '', email: '', phone: '', password: '' });
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [rememberPassword, setRememberPassword] = useState(false);
  const [hasSavedLogin, setHasSavedLogin] = useState(false);
  const [showCustomerForm, setShowCustomerForm] = useState(false);
  const [showProductForm, setShowProductForm] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(null);
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [imeiNumero, setImeiNumero] = useState('');
  const [discount, setDiscount] = useState(0);
  const [payments, setPayments] = useState<PaymentLine[]>([buildPayment('pix', 0)]);
  const [summary, setSummary] = useState<CheckoutSummary | null>(null);
  const [activePaymentIndex, setActivePaymentIndex] = useState(0);
  const [accountReceiveValues, setAccountReceiveValues] = useState<Record<number, string>>({});
  const [customerForm, setCustomerForm] = useState({
    nome: '',
    whatsapp: '',
    telefone: '',
    email: '',
    permiteCrediario: false,
    limiteCredito: 0,
  });
  const [productForm, setProductForm] = useState({
    nome: '',
    codigoBarras: '',
    referencia: '',
    precoCusto: 0,
    precoVenda: 0,
    comissaoPct: 0,
    garantiaDiasPadrao: 90,
    controlarEstoque: true,
    controlarImei: false,
    bloquearSemEstoque: true,
    permiteFracionado: false,
    estoqueAtual: 0,
    estoqueMinimo: 0,
    imeiInicial: '',
  });
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const deferredSearch = useDeferredValue(search);

  useEffect(() => {
    window.a2pdv.getStatus().then((nextStatus) => {
      setStatus(nextStatus);
      setScreen(nextStatus.setupComplete ? 'login' : 'setup');
      if (nextStatus.setupComplete) {
        window.a2pdv.getSavedLogin().then((saved) => {
          setLoginForm({ email: saved.email || '', password: saved.password || '' });
          setRememberPassword(Boolean(saved.rememberPassword));
          setHasSavedLogin(Boolean(saved.hasSavedPassword || saved.email));
        }).catch(() => undefined);
      }
    }).catch((error) => setFeedback(error.message));
  }, []);

  async function loadWorkspaceData() {
    const [nextCustomers, nextProducts, nextAccounts, nextOrders, nextMethods, nextStatus] = await Promise.all([
      window.a2pdv.listCustomers(),
      window.a2pdv.listProducts(),
      window.a2pdv.listAccounts(),
      window.a2pdv.listServiceOrders(),
      window.a2pdv.getPaymentMethods(),
      window.a2pdv.getStatus(),
    ]);
    setCustomers(nextCustomers);
    setProducts(nextProducts);
    setAccounts(nextAccounts);
    setOrders(nextOrders);
    setMethods(nextMethods);
    setStatus(nextStatus);
  }

  useEffect(() => {
    if (screen !== 'workspace') return;
    loadWorkspaceData().catch((error) => setFeedback(error.message));
  }, [screen]);

  const checkoutPayload = useMemo(() => ({
    clienteId: selectedCustomerId,
    desconto: discount,
    itens: selectedProductId ? [{ produtoId: selectedProductId, quantidade: quantity, imeiNumero: imeiNumero || undefined }] : [],
    pagamentos: payments,
  }), [selectedCustomerId, discount, selectedProductId, quantity, imeiNumero, payments]);

  useEffect(() => {
    if (!selectedProductId) {
      setSummary(null);
      return;
    }
    window.a2pdv.summarizeCheckout(checkoutPayload)
      .then((nextSummary) => {
        setSummary(nextSummary);
      })
      .catch((error) => {
        setSummary(null);
        setFeedback(error.message);
      });
  }, [checkoutPayload, selectedProductId]);

  useEffect(() => {
    if (!summary || payments.length !== 1) return;
    setPayments((current) => {
      if (!current.length) return current;
      if (Math.abs(current[0].valor - summary.total) <= 0.01) return current;
      return [{ ...current[0], valor: summary.total }];
    });
  }, [summary, payments.length]);

  async function doSetup(event: React.FormEvent) {
    event.preventDefault();
    try {
      await window.a2pdv.setupStore(setupForm);
      const nextStatus = await window.a2pdv.getStatus();
      setStatus(nextStatus);
      setScreen('login');
      setLoginForm({ email: setupForm.email, password: '' });
      setFeedback('Instalação configurada.');
    } catch (error) {
      setFeedback((error as Error).message);
    }
  }

  async function doLogin(event: React.FormEvent) {
    event.preventDefault();
    try {
      await window.a2pdv.login(loginForm);
      if (rememberPassword) {
        const saved = await window.a2pdv.saveLoginPreference({
          email: loginForm.email,
          password: loginForm.password,
          rememberPassword: true,
        });
        setHasSavedLogin(Boolean(saved.hasSavedPassword || saved.email));
      } else {
        await window.a2pdv.clearSavedLogin();
        setHasSavedLogin(false);
      }
      setScreen('workspace');
      setFeedback('');
    } catch (error) {
      setFeedback((error as Error).message);
    }
  }

  async function clearSavedLogin() {
    await window.a2pdv.clearSavedLogin();
    setLoginForm({ email: '', password: '' });
    setRememberPassword(false);
    setHasSavedLogin(false);
    setFeedback('Credenciais salvas removidas.');
  }

  async function submitCustomerForm(event: React.FormEvent) {
    event.preventDefault();
    try {
      const nextCustomers = await window.a2pdv.createCustomer(customerForm);
      setCustomers(nextCustomers);
      const created = nextCustomers.find((item: Customer) => item.email === customerForm.email && item.nome === customerForm.nome) || nextCustomers[nextCustomers.length - 1];
      if (created) {
        setSelectedCustomerId(created.id);
      }
      setCustomerForm({
        nome: '',
        whatsapp: '',
        telefone: '',
        email: '',
        permiteCrediario: false,
        limiteCredito: 0,
      });
      setShowCustomerForm(false);
      setFeedback('Cliente criado no PDV.');
    } catch (error) {
      setFeedback((error as Error).message);
    }
  }

  async function submitProductForm(event: React.FormEvent) {
    event.preventDefault();
    try {
      const nextProducts = await window.a2pdv.createProduct(productForm);
      setProducts(nextProducts);
      const created = nextProducts.find((item: Product) => item.referencia === productForm.referencia && item.nome === productForm.nome) || nextProducts[nextProducts.length - 1];
      if (created) {
        setSelectedProductId(created.id);
      }
      setProductForm({
        nome: '',
        codigoBarras: '',
        referencia: '',
        precoCusto: 0,
        precoVenda: 0,
        comissaoPct: 0,
        garantiaDiasPadrao: 90,
        controlarEstoque: true,
        controlarImei: false,
        bloquearSemEstoque: true,
        permiteFracionado: false,
        estoqueAtual: 0,
        estoqueMinimo: 0,
        imeiInicial: '',
      });
      setShowProductForm(false);
      setFeedback('Produto criado no PDV.');
    } catch (error) {
      setFeedback((error as Error).message);
    }
  }

  async function finalizeSale() {
    try {
      const result = await window.a2pdv.finalizeCheckout(checkoutPayload);
      setFeedback(`Venda ${result.vendaId} concluída.`);
      await loadWorkspaceData();
      setSelectedProductId(null);
      setImeiNumero('');
      setDiscount(0);
      setQuantity(1);
      setSelectedCustomerId(null);
      setPayments([buildPayment('pix', 0)]);
      setActivePaymentIndex(0);
      setSummary(null);
    } catch (error) {
      setFeedback((error as Error).message);
    }
  }

  const selectedCustomer = customers.find((customer) => customer.id === selectedCustomerId) ?? null;
  const activePayment = payments[activePaymentIndex] ?? null;

  function selectPaymentMethod(method: PaymentMethod) {
    setPayments((current) => {
      const total = summary?.total || 0;
      const currentTotal = current.reduce((sum, item) => sum + Number(item.valor || 0), 0);
      const remaining = current.length === 1 && current[0].valor === 0 ? total : Math.max(0, roundCurrency(total - currentTotal));
      const next = buildPayment(method, remaining);
      const nextPayments = current.length === 1 && current[0].valor === 0 ? [next] : [...current, next];
      setActivePaymentIndex(nextPayments.length - 1);
      return nextPayments;
    });
  }

  function updatePayment(index: number, nextValue: Partial<PaymentLine>) {
    setPayments((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, ...nextValue } : item));
  }

  function removePayment(index: number) {
    setPayments((current) => {
      const nextPayments = current.filter((_, itemIndex) => itemIndex !== index);
      if (!nextPayments.length) {
        return [buildPayment('pix', summary?.total || 0)];
      }
      return nextPayments;
    });
    setActivePaymentIndex((current) => Math.max(0, Math.min(current, payments.length - 2)));
  }

  async function receivePayment(account: AccountsReceivable) {
    const rawValue = accountReceiveValues[account.id] || String(account.saldo);
    const valor = Number(rawValue || 0);

    try {
      await window.a2pdv.receiveAccountPayment({
        accountId: account.id,
        valor,
        observacao: 'Baixa manual no A2 PDV Desktop',
      });
      setAccountReceiveValues((current) => ({ ...current, [account.id]: '' }));
      await loadWorkspaceData();
      setFeedback(`Recebimento de ${money(valor)} aplicado em ${account.clienteNome}.`);
    } catch (error) {
      setFeedback((error as Error).message);
    }
  }

  useEffect(() => {
    if (!deferredSearch.trim()) {
      setSearchResults([]);
      return;
    }
    const id = window.setTimeout(async () => {
      setSearchResults(await window.a2pdv.searchGlobal(deferredSearch));
    }, 100);
    return () => window.clearTimeout(id);
  }, [deferredSearch]);

  useEffect(() => {
    if (screen !== 'workspace') return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchInputRef.current?.focus();
        return;
      }

      if (section === 'checkout' && /^F[1-7]$/.test(event.key)) {
        event.preventDefault();
        const shortcutIndex = Number(event.key.slice(1)) - 1;
        const method = paymentOrder[shortcutIndex];
        if (methods.includes(method)) {
          selectPaymentMethod(method);
        }
        return;
      }

      if (event.key === 'F8') {
        event.preventDefault();
        void window.a2pdv.showShortcuts();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, section, methods, payments, summary]);

  if (screen === 'setup') {
    return (
      <div className="auth-shell">
        <form className="auth-card" onSubmit={doSetup}>
          <h1>Configurar A2 PDV Desktop</h1>
          <input placeholder="Nome da loja" value={setupForm.storeName} onChange={(e) => setSetupForm({ ...setupForm, storeName: e.target.value })} required />
          <input placeholder="Responsável" value={setupForm.ownerName} onChange={(e) => setSetupForm({ ...setupForm, ownerName: e.target.value })} required />
          <input placeholder="Email" type="email" value={setupForm.email} onChange={(e) => setSetupForm({ ...setupForm, email: e.target.value })} required />
          <input placeholder="Telefone" value={setupForm.phone} onChange={(e) => setSetupForm({ ...setupForm, phone: e.target.value })} required />
          <input placeholder="Senha" type="password" value={setupForm.password} onChange={(e) => setSetupForm({ ...setupForm, password: e.target.value })} required />
          <button type="submit">Criar ambiente local</button>
          {feedback ? <p>{feedback}</p> : null}
        </form>
      </div>
    );
  }

  if (screen === 'login') {
    return (
      <div className="auth-shell">
        <form className="auth-card" onSubmit={doLogin}>
          <h1>Entrar</h1>
          <input placeholder="Email" type="email" value={loginForm.email} onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })} required />
          <input placeholder="Senha" type="password" value={loginForm.password} onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })} required />
          <div className="auth-actions">
            <button
              type="button"
              className={`ghost-button toggle-button ${rememberPassword ? 'toggle-button-active' : ''}`}
              onClick={() => setRememberPassword((current) => !current)}
            >
              {rememberPassword ? 'Desmarcar lembrar senha' : 'Marcar lembrar senha'}
            </button>
            {hasSavedLogin ? (
              <button type="button" className="ghost-button" onClick={() => void clearSavedLogin()}>
                Limpar credenciais
              </button>
            ) : null}
          </div>
          <button type="submit">Abrir sistema</button>
          {feedback ? <p>{feedback}</p> : null}
        </form>
      </div>
    );
  }

  return (
    <div className="workspace">
      <aside className="sidebar">
        <h2>A2 PDV</h2>
        <p>{status?.syncStatus === 'offline' ? `Offline ${status.pendingSync} pendentes` : 'Sincronizado'}</p>
        <button type="button" onClick={() => setSection('checkout')}><CreditCard size={16} /> PDV</button>
        <button type="button" onClick={() => setSection('customers')}><Users size={16} /> Clientes</button>
        <button type="button" onClick={() => setSection('accounts')}><FolderClock size={16} /> Crediário</button>
        <button type="button" onClick={() => setSection('orders')}><Wrench size={16} /> OS</button>
      </aside>
      <main className="main">
        <header className="toolbar">
          <div>
            <h1>{section === 'checkout' ? 'PDV Split-View' : section === 'customers' ? 'Clientes' : section === 'accounts' ? 'Contas a Receber' : 'Ordens de Serviço'}</h1>
            {feedback ? <p>{feedback}</p> : null}
          </div>
          <label className="search-box">
            <Search size={16} />
            <input ref={searchInputRef} placeholder="Ctrl+K - Busca global" value={search} onChange={(e) => setSearch(e.target.value)} />
          </label>
        </header>

        {searchResults.length ? (
          <section className="panel">
            {searchResults.map((item) => (
              <div key={item.id} className="row">
                <div>
                  <strong>{item.title}</strong>
                  <span>{item.subtitle}</span>
                </div>
                <small>{item.category}</small>
              </div>
            ))}
          </section>
        ) : null}

        {section === 'checkout' ? (
          <div className="split">
            <section className="panel">
              <h3>Catálogo</h3>
              <div className="panel-header">
                <div className="inline-actions">
                  <button type="button" className="ghost-button" onClick={() => setShowProductForm((current) => !current)}>
                    <Plus size={16} /> Novo produto
                  </button>
                  <button type="button" className="ghost-button" onClick={() => setShowCustomerForm((current) => !current)}>
                    <Plus size={16} /> Novo cliente
                  </button>
                </div>
              </div>
              <select value={selectedProductId ?? ''} onChange={(e) => setSelectedProductId(e.target.value ? Number(e.target.value) : null)}>
                <option value="">Selecione um produto</option>
                {products.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.nome} | Estoque {product.estoqueAtual} | {product.controlarImei ? 'IMEI' : 'Livre'}
                  </option>
                ))}
              </select>
              {showProductForm ? (
                <form className="inline-form" onSubmit={submitProductForm}>
                  <input placeholder="Nome do produto" value={productForm.nome} onChange={(e) => setProductForm({ ...productForm, nome: e.target.value })} required />
                  <div className="form-grid">
                    <input placeholder="Codigo de barras" value={productForm.codigoBarras} onChange={(e) => setProductForm({ ...productForm, codigoBarras: e.target.value })} />
                    <input placeholder="Referencia" value={productForm.referencia} onChange={(e) => setProductForm({ ...productForm, referencia: e.target.value })} />
                  </div>
                  <div className="form-grid">
                    <input type="number" step="0.01" placeholder="Preco custo" value={productForm.precoCusto} onChange={(e) => setProductForm({ ...productForm, precoCusto: Number(e.target.value || 0) })} />
                    <input type="number" step="0.01" placeholder="Preco venda" value={productForm.precoVenda} onChange={(e) => setProductForm({ ...productForm, precoVenda: Number(e.target.value || 0) })} />
                  </div>
                  <div className="form-grid">
                    <input type="number" step="0.01" placeholder="Comissao %" value={productForm.comissaoPct} onChange={(e) => setProductForm({ ...productForm, comissaoPct: Number(e.target.value || 0) })} />
                    <input type="number" min="0" placeholder="Garantia dias" value={productForm.garantiaDiasPadrao} onChange={(e) => setProductForm({ ...productForm, garantiaDiasPadrao: Number(e.target.value || 0) })} />
                  </div>
                  <div className="form-grid">
                    <input type="number" step="0.001" placeholder="Estoque atual" value={productForm.estoqueAtual} onChange={(e) => setProductForm({ ...productForm, estoqueAtual: Number(e.target.value || 0) })} />
                    <input type="number" step="0.001" placeholder="Estoque minimo" value={productForm.estoqueMinimo} onChange={(e) => setProductForm({ ...productForm, estoqueMinimo: Number(e.target.value || 0) })} />
                  </div>
                  <div className="toggle-grid">
                    <label><input type="checkbox" checked={productForm.controlarEstoque} onChange={(e) => setProductForm({ ...productForm, controlarEstoque: e.target.checked })} /> Controlar estoque</label>
                    <label><input type="checkbox" checked={productForm.bloquearSemEstoque} onChange={(e) => setProductForm({ ...productForm, bloquearSemEstoque: e.target.checked })} /> Bloquear sem estoque</label>
                    <label><input type="checkbox" checked={productForm.permiteFracionado} onChange={(e) => setProductForm({ ...productForm, permiteFracionado: e.target.checked })} /> Fracionado</label>
                    <label><input type="checkbox" checked={productForm.controlarImei} onChange={(e) => setProductForm({ ...productForm, controlarImei: e.target.checked })} /> Controlar IMEI</label>
                  </div>
                  {productForm.controlarImei ? (
                    <input placeholder="IMEI inicial" value={productForm.imeiInicial} onChange={(e) => setProductForm({ ...productForm, imeiInicial: e.target.value })} />
                  ) : null}
                  <div className="inline-actions">
                    <button type="submit">Salvar produto</button>
                    <button type="button" className="ghost-button" onClick={() => setShowProductForm(false)}>Fechar</button>
                  </div>
                </form>
              ) : null}
              <select value={selectedCustomerId ?? ''} onChange={(e) => setSelectedCustomerId(e.target.value ? Number(e.target.value) : null)}>
                <option value="">Consumidor final</option>
                {customers.map((customer) => (
                  <option key={customer.id} value={customer.id}>
                    {customer.nome} {customer.permiteCrediario ? `| Crediário ${money(customer.limiteCredito - customer.saldoDevedor)}` : ''}
                  </option>
                ))}
              </select>
              {showCustomerForm ? (
                <form className="inline-form" onSubmit={submitCustomerForm}>
                  <input placeholder="Nome do cliente" value={customerForm.nome} onChange={(e) => setCustomerForm({ ...customerForm, nome: e.target.value })} required />
                  <div className="form-grid">
                    <input placeholder="WhatsApp" value={customerForm.whatsapp} onChange={(e) => setCustomerForm({ ...customerForm, whatsapp: e.target.value })} />
                    <input placeholder="Telefone" value={customerForm.telefone} onChange={(e) => setCustomerForm({ ...customerForm, telefone: e.target.value })} />
                  </div>
                  <input type="email" placeholder="Email" value={customerForm.email} onChange={(e) => setCustomerForm({ ...customerForm, email: e.target.value })} />
                  <label className="toggle-inline">
                    <input type="checkbox" checked={customerForm.permiteCrediario} onChange={(e) => setCustomerForm({ ...customerForm, permiteCrediario: e.target.checked })} />
                    Permitir crediario
                  </label>
                  {customerForm.permiteCrediario ? (
                    <input type="number" step="0.01" placeholder="Limite de credito" value={customerForm.limiteCredito} onChange={(e) => setCustomerForm({ ...customerForm, limiteCredito: Number(e.target.value || 0) })} />
                  ) : null}
                  <div className="inline-actions">
                    <button type="submit">Salvar cliente</button>
                    <button type="button" className="ghost-button" onClick={() => setShowCustomerForm(false)}>Fechar</button>
                  </div>
                </form>
              ) : null}
              <input type="number" min="1" step="0.001" value={quantity} onChange={(e) => setQuantity(Number(e.target.value || 1))} />
              <input placeholder="IMEI / Série" value={imeiNumero} onChange={(e) => setImeiNumero(e.target.value)} />
              <input type="number" step="0.01" placeholder="Desconto" value={discount} onChange={(e) => setDiscount(Number(e.target.value || 0))} />
            </section>
            <section className="panel">
              <h3>Pagamentos</h3>
              <div className="grid-payments">
                {methods.map((method) => (
                  <button
                    key={method}
                    type="button"
                    className={activePayment?.forma === method ? 'selected-payment' : ''}
                    onClick={() => selectPaymentMethod(method)}
                  >
                    {paymentLabels[method]}
                    <small>F{paymentOrder.indexOf(method) + 1}</small>
                  </button>
                ))}
              </div>
              <div className="payments-stack">
                {payments.map((payment, index) => (
                  <div
                    key={`${payment.forma}-${index}`}
                    className={`payment-card ${activePaymentIndex === index ? 'payment-card-active' : ''}`}
                    onClick={() => setActivePaymentIndex(index)}
                  >
                    <div className="payment-card-head">
                      <strong>{paymentLabels[payment.forma]}</strong>
                      <div className="payment-card-actions">
                        <small>Linha {index + 1}</small>
                        {payments.length > 1 ? (
                          <button type="button" className="icon-button" onClick={(event) => {
                            event.stopPropagation();
                            removePayment(index);
                          }}>
                            <X size={16} />
                          </button>
                        ) : null}
                      </div>
                    </div>
                    <div className="payment-row">
                      <input type="number" step="0.01" value={payment.valor} onChange={(e) => updatePayment(index, { valor: Number(e.target.value || 0) })} />
                      <input type="number" min="1" max="12" value={payment.parcelas} onChange={(e) => updatePayment(index, { parcelas: Number(e.target.value || 1) })} />
                      <input type="number" step="0.01" value={payment.taxaPct} onChange={(e) => updatePayment(index, { taxaPct: Number(e.target.value || 0) })} />
                    </div>
                  </div>
                ))}
              </div>
              <button type="button" className="ghost-button" onClick={() => selectPaymentMethod('pix')}>
                <Plus size={16} /> Adicionar linha PIX
              </button>
              <div className="summary">
                <div><span>Total</span><strong>{money(summary?.total || 0)}</strong></div>
                <div><span>Taxas</span><strong>{money(summary?.totalTaxas || 0)}</strong></div>
                <div><span>Líquido</span><strong>{money(summary?.totalLiquido || 0)}</strong></div>
                <div><span>Margem</span><strong>{summary?.margemPct?.toFixed(1) || '0.0'}%</strong></div>
                <div><span>Crediário disponível</span><strong>{money(summary?.crediarioDisponivel || 0)}</strong></div>
                <div><span>Diferença no pagamento</span><strong>{money(summary?.paymentDifference || 0)}</strong></div>
              </div>
              <button type="button" onClick={finalizeSale} disabled={!selectedProductId || !summary || Math.abs(summary.paymentDifference) > 0.01}>Finalizar venda</button>
            </section>
          </div>
        ) : null}

        {section === 'customers' ? (
          <section className="panel">
            {customers.map((customer) => (
              <div key={customer.id} className="row">
                <div>
                  <strong>{customer.nome}</strong>
                  <span>{customer.telefone} · {customer.email}</span>
                </div>
                <button type="button" onClick={() => window.a2pdv.openWhatsApp(customer.whatsapp, `Olá ${customer.nome}, atendimento A2 PDV.`)}>WhatsApp</button>
              </div>
            ))}
          </section>
        ) : null}

        {section === 'accounts' ? (
          <section className="panel">
            {accounts.map((account) => (
              <div key={account.id} className={`account-row ${account.vencido ? 'row-overdue' : ''}`}>
                <div className="account-main">
                  <strong>{account.clienteNome} · {account.descricao}</strong>
                  <span>Saldo {money(account.saldo)} · Vencimento {account.vencimento || '-'}</span>
                </div>
                <div className="account-actions">
                  <input
                    type="number"
                    step="0.01"
                    value={accountReceiveValues[account.id] ?? String(account.saldo)}
                    onChange={(e) => setAccountReceiveValues((current) => ({ ...current, [account.id]: e.target.value }))}
                  />
                  <button type="button" onClick={() => receivePayment(account)}>Baixar</button>
                </div>
              </div>
            ))}
          </section>
        ) : null}

        {section === 'orders' ? (
          <section className="panel">
            {orders.map((order) => (
              <div key={order.id} className="row">
                <div>
                  <strong>{order.descricao}</strong>
                  <span>{order.prioridade} · {order.status}</span>
                </div>
                <Smartphone size={16} />
              </div>
            ))}
          </section>
        ) : null}
      </main>
    </div>
  );
}
