import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Save, X, Plus, Trash2, Search, Calculator, CreditCard, Smartphone, Package, Printer, Check, Tag } from 'lucide-react';
import api from '../../services/api';
import { toast } from 'react-toastify';

const SaleForm = () => {
  const [clients, setClients] = useState([]);
  const [products, setProducts] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [machines, setMachines] = useState([]);
  const [categories, setCategories] = useState([]);
  const [itemType, setItemType] = useState('produto');
  const [showSimulator, setShowSimulator] = useState(false);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [savedSaleId, setSavedSaleId] = useState(null);
  const [simMachine, setSimMachine] = useState('');
  const [simModality, setSimModality] = useState('');
  const [simValue, setSimValue] = useState('');
  const [clientSearch, setClientSearch] = useState('');
  const [showClientList, setShowClientList] = useState(false);
  const [clientMode, setClientMode] = useState('consumidor'); // 'consumidor' | 'cliente'
  const [productSearches, setProductSearches] = useState(['']);
  const [confirmedLines, setConfirmedLines] = useState([false]); // controla se linha foi confirmada
  const [descontoAplicado, setDescontoAplicado] = useState(false); // feedback do botão aplicar desconto
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = !!id;

  const [formData, setFormData] = useState({
    cliente_id: '', funcionario_id: '', forma_pagamento_id: '', maquininha_id: '',
    parcelas: 1, desconto_tipo: 'valor', desconto_valor: '', observacoes: '',
    garantia_data: '',
    produtos: [{ produto_id: '', quantidade: 1, preco_unitario: '' }],
    aparelho_modelo: '',
    aparelho_armazenamento: '',
    aparelho_ram: '',
    aparelho_cor: '',
    aparelho_preco: '',
  });

  useEffect(() => {
    fetchClients(); fetchProducts(); fetchEmployees();
    fetchPaymentMethods(); fetchMachines(); fetchCategories();
  }, []);

  // Buscar venda existente se for edição
  useEffect(() => {
    if (!id) return;
    const fetchVenda = async () => {
      try {
        const r = await api.get(`/sales/${id}`);
        const v = r.data;
        const prods = Array.isArray(v.produtos) ? v.produtos : [];
        setItemType(v.tipo_item || 'produto');
        if (v.cliente_id) {
          setClientMode('cliente');
          setClientSearch(v.cliente_nome || '');
        }
        setFormData(prev => ({
          ...prev,
          cliente_id: v.cliente_id || '',
          funcionario_id: v.funcionario_id || '',
          forma_pagamento_id: v.forma_pagamento_id || '',
          maquininha_id: v.maquininha_id || '',
          parcelas: v.parcelas || 1,
          desconto_tipo: 'valor',
          desconto_valor: v.desconto ? String(Math.round(v.desconto * 100)) : '',
          observacoes: v.observacoes || '',
          garantia_data: v.garantia_data || '',
          produtos: prods.length > 0
            ? prods.map(p => ({ produto_id: p.produto_id || p.id || '', quantidade: p.quantidade || 1, preco_unitario: p.preco_unitario || '' }))
            : [{ produto_id: '', quantidade: 1, preco_unitario: '' }],
          aparelho_modelo: v.aparelho_modelo || '',
          aparelho_armazenamento: v.aparelho_armazenamento || '',
          aparelho_ram: v.aparelho_ram || '',
          aparelho_cor: v.aparelho_cor || '',
          aparelho_preco: v.aparelho_preco || v.valor_total || '',
        }));
        setProductSearches(prods.length > 0 ? prods.map(p => p.nome || p.produto || '') : ['']);
      } catch { toast.error('Erro ao carregar venda'); navigate('/app/sales'); }
    };
    fetchVenda();
  }, [id]);

  const fetchClients = async () => { try { const r = await api.get('/clients'); setClients(r.data.clientes || r.data); } catch {} };
  const fetchProducts = async () => { try { const r = await api.get('/stock'); setProducts(r.data.produtos || r.data); } catch {} };
  const fetchEmployees = async () => { try { const r = await api.get('/employees'); const d = r.data.funcionarios || r.data; setEmployees(Array.isArray(d) ? d.filter(e => e.ativo !== 0) : []); } catch {} };
  const fetchPaymentMethods = async () => { try { const r = await api.get('/payment-methods'); setPaymentMethods(Array.isArray(r.data) ? r.data.filter(p => p.ativo !== 0) : []); } catch {} };
  const fetchMachines = async () => { try { const r = await api.get('/machines'); setMachines(Array.isArray(r.data) ? r.data.filter(m => m.ativo !== 0) : []); } catch {} };
  const fetchCategories = async () => { try { const r = await api.get('/categories'); setCategories(Array.isArray(r.data) ? r.data : []); } catch {} };

  const filteredProducts = (index) => {
    const search = productSearches[index] || '';
    return products.filter(p =>
      !search || p.produto?.toLowerCase().includes(search.toLowerCase()) || p.codigo?.toLowerCase().includes(search.toLowerCase())
    );
  };

  const filteredClients = useMemo(() =>
    clients.filter(c => !clientSearch || c.nome?.toLowerCase().includes(clientSearch.toLowerCase()) || c.telefone?.includes(clientSearch)),
    [clients, clientSearch]
  );

  const selectedPaymentMethod = useMemo(() => paymentMethods.find(p => p.id === parseInt(formData.forma_pagamento_id)), [paymentMethods, formData.forma_pagamento_id]);
  const selectedMachine = useMemo(() => machines.find(m => m.id === parseInt(formData.maquininha_id)), [machines, formData.maquininha_id]);
  const needsMachine = useMemo(() => selectedPaymentMethod?.tipo === 'credito' || selectedPaymentMethod?.tipo === 'debito', [selectedPaymentMethod]);
  const isCredit = useMemo(() => selectedPaymentMethod?.tipo === 'credito', [selectedPaymentMethod]);

  const addProductLine = () => {
    setFormData({ ...formData, produtos: [...formData.produtos, { produto_id: '', quantidade: 1, preco_unitario: '' }] });
    setProductSearches([...productSearches, '']);
    setConfirmedLines([...confirmedLines, false]);
  };
  const removeProductLine = (i) => {
    setFormData({ ...formData, produtos: formData.produtos.filter((_, idx) => idx !== i) });
    setProductSearches(productSearches.filter((_, idx) => idx !== i));
    setConfirmedLines(confirmedLines.filter((_, idx) => idx !== i));
  };
  const confirmProductLine = (index) => {
    const updated = [...confirmedLines];
    updated[index] = true;
    setConfirmedLines(updated);
  };
  const unconfirmProductLine = (index) => {
    const updated = [...confirmedLines];
    updated[index] = false;
    setConfirmedLines(updated);
  };
  const updateProductLine = (index, field, value) => {
    const p = [...formData.produtos];
    p[index][field] = value;
    if (field === 'produto_id') { const prod = products.find(x => x.id === parseInt(value)); if (prod) p[index].preco_unitario = prod.preco_venda ?? prod.preco_unitario; }
    setFormData({ ...formData, produtos: p });
  };

  const calcSubtotal = () => itemType === 'aparelho' ? parseFloat(formData.aparelho_preco) || 0 : formData.produtos.reduce((t, i) => t + (i.quantidade * (parseFloat(i.preco_unitario) || 0)), 0);
  const calcDiscount = () => {
    const s = calcSubtotal();
    if (formData.desconto_tipo === 'valor') return parseFloat(formData.desconto_valor || 0) / 100;
    return (s * (parseFloat(formData.desconto_valor) || 0)) / 100;
  };
  const calcTotal = () => calcSubtotal() - calcDiscount();
  const getRatePercent = () => {
    if (!selectedMachine || !needsMachine) return 0;
    if (selectedPaymentMethod?.tipo === 'debito') return selectedMachine.taxa_debito || 0;
    if (formData.parcelas === 1) return selectedMachine.taxa_credito_vista || 0;
    return selectedMachine[`taxa_credito_${formData.parcelas}x`] || 0;
  };
  const calcRate = () => (calcTotal() * getRatePercent()) / 100;
  const calcNet = () => calcTotal() - calcRate();
  const fmt = (v) => parseFloat(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 });

  // Simulador
  const getSimModalities = () => {
    const m = machines.find(x => x.id === parseInt(simMachine));
    if (!m) return [];
    const opts = [];
    if (m.taxa_debito) opts.push({ label: 'DÉBITO', key: 'taxa_debito', rate: m.taxa_debito });
    if (m.taxa_credito_vista) opts.push({ label: 'CRÉDITO 1X', key: 'taxa_credito_vista', rate: m.taxa_credito_vista });
    for (let i = 2; i <= 18; i++) { const k = `taxa_credito_${i}x`; if (m[k]) opts.push({ label: `CRÉDITO ${i}X`, key: k, rate: m[k] }); }
    return opts;
  };
  const getSimRate = () => { const m = getSimModalities().find(x => x.key === simModality); return m ? m.rate : 0; };
  const getSimCharge = () => { const r = getSimRate(); const d = parseFloat(simValue) || 0; return r === 0 ? d : d / (1 - r / 100); };

  const handlePrint = async () => {
    if (!savedSaleId) return;
    try {
      const r = await api.get(`/sales/receipt/${savedSaleId}`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([r.data], { type: 'application/pdf' }));
      const win = window.open(url, '_blank');
      if (win) setTimeout(() => win.print(), 800);
      else {
        const a = document.createElement('a');
        a.href = url; a.download = `recibo-${savedSaleId}.pdf`;
        document.body.appendChild(a); a.click(); a.remove();
      }
      setShowPrintModal(false);
      navigate('/app/sales');
    } catch { toast.error('Erro ao gerar recibo'); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault(); setLoading(true);
    try {
      const payload = {
        cliente_id: formData.cliente_id || null,
        funcionario_id: formData.funcionario_id || null,
        forma_pagamento_id: formData.forma_pagamento_id || null,
        maquininha_id: needsMachine ? formData.maquininha_id || null : null,
        parcelas: isCredit ? formData.parcelas : 1,
        taxa_aplicada: calcRate(), valor_liquido: calcNet(), desconto: calcDiscount(),
        observacoes: formData.observacoes || null,
        garantia_data: formData.garantia_data || null,
        valor_total: calcTotal(), tipo_item: itemType,
      };
      if (itemType === 'aparelho') {
        payload.aparelho_modelo = formData.aparelho_modelo;
        payload.aparelho_armazenamento = formData.aparelho_armazenamento;
        payload.aparelho_ram = formData.aparelho_ram;
        payload.aparelho_cor = formData.aparelho_cor;
        payload.produtos = [];
      } else {
        payload.produtos = formData.produtos;
      }
      if (isEdit) {
        await api.put(`/sales/${id}`, payload);
        toast.success('Venda atualizada com sucesso!');
        navigate('/app/sales');
      } else {
        const res = await api.post('/sales', payload);
        toast.success('Venda registrada com sucesso!');
        const sid = res.data?.id || res.data?.venda_id || res.data?.vendaId;
        if (sid) { setSavedSaleId(sid); setShowPrintModal(true); }
        else navigate('/app/sales');
      }
    } catch (error) { toast.error(error.response?.data?.error || 'Erro ao registrar venda'); }
    finally { setLoading(false); }
  };

  // Monta nome completo do aparelho para exibir no resumo
  const aparelhoDesc = () => {
    const parts = [formData.aparelho_modelo, formData.aparelho_armazenamento && `${formData.aparelho_armazenamento}GB`, formData.aparelho_ram && `${formData.aparelho_ram}GB RAM`, formData.aparelho_cor].filter(Boolean);
    return parts.join(' · ') || '—';
  };

  return (
    <div className="flex flex-col" style={{ height: 'calc(100vh - 80px)' }}>
      {/* Header */}
      <div className="flex justify-between items-center mb-3 flex-shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">{isEdit ? 'Editar Venda' : 'Nova Venda'}</h1>
          <p className="text-gray-500 text-sm">{isEdit ? `Editando venda #${id}` : 'Registre uma nova venda'}</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => setShowSimulator(true)} className="flex items-center gap-2 px-3 py-2 rounded-lg border border-blue-300 text-blue-600 hover:bg-blue-50 text-sm font-medium">
            <Calculator className="w-4 h-4" />Simular Taxas
          </button>
          <button type="button" onClick={() => navigate('/app/sales')} className="flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-50 text-sm font-medium">
            <X className="w-4 h-4" />Cancelar
          </button>
        </div>
      </div>

      {/* Modal Simulador */}
      {showSimulator && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-md p-6">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">Simulador de Taxas</h2>
                <p className="text-sm text-gray-500 mt-1">Calcule quanto cobrar para receber o valor desejado.</p>
              </div>
              <button onClick={() => setShowSimulator(false)} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Maquininha *</label>
                <select value={simMachine} onChange={e => { setSimMachine(e.target.value); setSimModality(''); }} className="input-field">
                  <option value="">Selecione</option>
                  {machines.map(m => <option key={m.id} value={m.id}>{m.nome}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Modalidade *</label>
                <select value={simModality} onChange={e => setSimModality(e.target.value)} className="input-field" disabled={!simMachine}>
                  <option value="">Selecione</option>
                  {getSimModalities().map(m => <option key={m.key} value={m.key}>{m.label} ({m.rate}%)</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Quanto deseja receber?</label>
                <input type="number" min="0" step="0.01" value={simValue} onChange={e => setSimValue(e.target.value)} className="input-field" placeholder="R$ 0,00" />
              </div>
              <div className="bg-gray-50 dark:bg-gray-700 rounded-xl p-4 grid grid-cols-2 gap-4 text-center">
                <div>
                  <p className="text-xs text-gray-500 mb-1">Taxa</p>
                  <p className="text-2xl font-bold text-teal-500">{getSimRate().toFixed(2)}%</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 mb-1">Você deve cobrar</p>
                  <p className="text-2xl font-bold text-teal-500">R$ {fmt(getSimCharge())}</p>
                </div>
              </div>
            </div>
            <button onClick={() => setShowSimulator(false)} className="btn-secondary w-full mt-4">FECHAR</button>
          </div>
        </div>
      )}

      {/* Modal Impressão */}
      {showPrintModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-xs p-6 text-center">
            <Printer className="w-12 h-12 text-gray-400 mx-auto mb-3" />
            <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-1">Venda Registrada!</h2>
            <p className="text-sm text-gray-500 mb-5">Deseja imprimir o recibo?</p>
            <div className="space-y-2">
              <button onClick={handlePrint} className="w-full py-2.5 rounded-lg bg-blue-500 hover:bg-blue-600 text-white font-semibold flex items-center justify-center gap-2">
                <Printer className="w-4 h-4" />Imprimir Recibo PDF
              </button>
            </div>
            <button onClick={() => { setShowPrintModal(false); navigate('/app/sales'); }} className="btn-secondary w-full mt-3">FECHAR</button>
          </div>
        </div>
      )}

      {/* 2 Colunas */}
      <form onSubmit={handleSubmit} className="flex gap-4 flex-1 min-h-0">

        {/* ESQUERDA */}
        <div className="flex-1 overflow-y-auto space-y-3 pr-1">

          {/* Cliente / Vendedor */}
          <div className="card p-4">
            {/* Toggle Consumidor / Cliente */}
            <div className="flex gap-2 mb-3">
              <button type="button"
                onClick={() => { setFormData({ ...formData, cliente_id: '' }); setClientSearch(''); setClientMode('consumidor'); }}
                className={`flex-1 py-2 rounded-lg text-xs font-semibold border-2 transition-all ${clientMode === 'consumidor' ? 'bg-gray-700 text-white border-gray-700' : 'bg-white text-gray-500 border-gray-200 hover:border-gray-400'}`}>
                👤 Consumidor Final
              </button>
              <button type="button"
                onClick={() => setClientMode('cliente')}
                className={`flex-1 py-2 rounded-lg text-xs font-semibold border-2 transition-all ${clientMode === 'cliente' ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-blue-500 border-blue-200 hover:border-blue-400'}`}>
                🔍 Identificar Cliente
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {clientMode === 'cliente' && (
                <div className="relative">
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Cliente</label>
                  <input
                    type="text"
                    placeholder="Buscar por nome ou telefone..."
                    value={clientSearch}
                    onChange={e => { setClientSearch(e.target.value); setShowClientList(true); setFormData({ ...formData, cliente_id: '' }); }}
                    onFocus={() => setShowClientList(true)}
                    onBlur={() => setTimeout(() => setShowClientList(false), 200)}
                    className="input-field text-sm"
                  />
                  {showClientList && (
                    <div className="absolute z-20 top-full left-0 right-0 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                      {filteredClients.length === 0 && <div className="px-3 py-2 text-sm text-gray-400">Nenhum cliente encontrado</div>}
                      {filteredClients.map(c => (
                        <div key={c.id} className="px-3 py-2 text-sm cursor-pointer hover:bg-blue-50 dark:hover:bg-gray-700"
                          onMouseDown={() => { setFormData({ ...formData, cliente_id: c.id }); setClientSearch(c.nome); setShowClientList(false); }}>
                          <span className="font-medium">{c.nome}</span>
                          {c.telefone && <span className="text-gray-400 ml-2 text-xs">{c.telefone}</span>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
              {clientMode === 'consumidor' && (
                <div className="flex items-center px-3 py-2 bg-gray-50 dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600">
                  <span className="text-sm text-gray-500">Consumidor Final</span>
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Vendedor</label>
                <select value={formData.funcionario_id} onChange={e => setFormData({ ...formData, funcionario_id: e.target.value })} className="input-field text-sm">
                  <option value="">Selecione</option>
                  {employees.map(e => <option key={e.id} value={e.id}>{e.nome}</option>)}
                </select>
              </div>
            </div>
          </div>

          {/* Tipo + Itens */}
          <div className="card p-4">
            <div className="flex gap-2 mb-4">
              <button type="button" onClick={() => setItemType('aparelho')}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg border-2 font-semibold text-sm transition-all ${itemType === 'aparelho' ? 'border-teal-500 bg-teal-500 text-white' : 'border-gray-200 text-gray-500 hover:border-teal-300'}`}>
                <Smartphone className="w-4 h-4" />+ APARELHO
              </button>
              <button type="button" onClick={() => setItemType('produto')}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg border-2 font-semibold text-sm transition-all ${itemType === 'produto' ? 'border-blue-500 bg-blue-500 text-white' : 'border-blue-200 text-blue-500 hover:border-blue-400'}`}>
                <Package className="w-4 h-4" />+ PRODUTO
              </button>
            </div>

            {/* APARELHO */}
            {itemType === 'aparelho' && (
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-gray-600 mb-1">Buscar no Estoque</label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3 h-3 text-gray-400 pointer-events-none" />
                    <input
                      type="text"
                      placeholder="Digite o modelo para buscar no estoque..."
                      value={formData.aparelho_modelo}
                      onChange={e => {
                        setFormData({ ...formData, aparelho_modelo: e.target.value, aparelho_armazenamento: '', aparelho_ram: '', aparelho_cor: '', aparelho_preco: '' });
                      }}
                      className="input-field text-sm pl-8"
                    />
                    {formData.aparelho_modelo && (() => {
                      const results = products.filter(p =>
                        p.produto?.toLowerCase().includes(formData.aparelho_modelo.toLowerCase()) ||
                        p.codigo?.toLowerCase().includes(formData.aparelho_modelo.toLowerCase())
                      ).slice(0, 8);
                      if (results.length === 0) return null;
                      return (
                        <div className="absolute z-20 top-full left-0 right-0 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg max-h-40 overflow-y-auto">
                          {results.map(p => (
                            <div key={p.id}
                              className="px-3 py-2 text-sm cursor-pointer hover:bg-teal-50 dark:hover:bg-gray-700"
                              onMouseDown={() => {
                                setFormData({
                                  ...formData,
                                  aparelho_modelo: p.produto || '',
                                  aparelho_armazenamento: p.armazenamento || p.storage || '',
                                  aparelho_ram: p.ram || '',
                                  aparelho_cor: p.cor || p.color || '',
                                  aparelho_preco: (p.preco_venda ?? p.preco_unitario) || '',
                                });
                              }}>
                              <span className="font-medium">{p.produto}</span>
                              <span className="text-gray-400 ml-2 text-xs">R$ {Number(p.preco_unitario).toFixed(2)} · Est: {p.quantidade}</span>
                            </div>
                          ))}
                        </div>
                      );
                    })()}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Armazenamento (GB)</label>
                  <input type="text" placeholder="Ex: 128, 256, 512..." value={formData.aparelho_armazenamento}
                    onChange={e => setFormData({ ...formData, aparelho_armazenamento: e.target.value })} className="input-field text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">RAM (GB)</label>
                  <input type="text" placeholder="Ex: 6, 8, 12..." value={formData.aparelho_ram}
                    onChange={e => setFormData({ ...formData, aparelho_ram: e.target.value })} className="input-field text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Cor</label>
                  <input type="text" placeholder="Ex: Preto, Branco..." value={formData.aparelho_cor}
                    onChange={e => setFormData({ ...formData, aparelho_cor: e.target.value })} className="input-field text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Preço de Venda (R$) *</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">R$</span>
                    <input
                      required type="text"
                      value={formData.aparelho_preco !== '' ? parseFloat(formData.aparelho_preco || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : ''}
                      onChange={e => {
                        const raw = e.target.value.replace(/\D/g, '');
                        const num = (parseInt(raw || '0') / 100).toString();
                        setFormData({ ...formData, aparelho_preco: num });
                      }}
                      className="input-field text-sm pl-8" placeholder="0,00" />
                  </div>
                </div>
              </div>
            )}

            {/* PRODUTO */}
            {itemType === 'produto' && (
              <div>
                <div className="space-y-2">
                  {formData.produtos.map((item, index) => (
                    <div key={index} className={`rounded-xl border-2 transition-all ${
                      confirmedLines[index] && item.produto_id
                        ? 'border-green-400 bg-green-50 dark:bg-green-900/10'
                        : 'border-transparent'
                    }`}>
                      <div className="space-y-1 p-1">
                        {/* Campo de busca */}
                        {!confirmedLines[index] && (
                          <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3 h-3 text-gray-400 pointer-events-none" />
                            <input type="text" placeholder="Digite para buscar produto..."
                              value={productSearches[index] || ''}
                              onChange={e => {
                                const s = [...productSearches]; s[index] = e.target.value; setProductSearches(s);
                                if (!e.target.value) { const p = [...formData.produtos]; p[index].produto_id = ''; p[index].preco_unitario = ''; setFormData({ ...formData, produtos: p }); }
                              }}
                              className="input-field text-sm pl-8 w-full" />
                            {productSearches[index] && !item.produto_id && (
                              <div className="absolute z-20 top-full left-0 right-0 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg max-h-40 overflow-y-auto">
                                {filteredProducts(index).slice(0, 10).map(p => (
                                  <div key={p.id} className="px-3 py-2 text-sm cursor-pointer hover:bg-blue-50 dark:hover:bg-gray-700"
                                    onMouseDown={() => {
                                      const prods = [...formData.produtos]; prods[index].produto_id = p.id; prods[index].preco_unitario = p.preco_venda ?? p.preco_unitario;
                                      setFormData({ ...formData, produtos: prods });
                                      const s = [...productSearches]; s[index] = p.produto; setProductSearches(s);
                                    }}>
                                    <span className="font-medium">{p.produto}</span>
                                    <span className="text-gray-400 ml-2 text-xs">R$ {Number(p.preco_venda ?? p.preco_unitario).toFixed(2)} · Est: {p.quantidade}</span>
                                  </div>
                                ))}
                                {filteredProducts(index).length === 0 && <div className="px-3 py-2 text-sm text-gray-400">Nenhum produto encontrado</div>}
                              </div>
                            )}
                          </div>
                        )}

                        {/* Linha de qtd / preço / confirmar / remover */}
                        {item.produto_id && (
                          <div className="flex gap-2 items-center">
                            {/* Nome do produto quando confirmado */}
                            {confirmedLines[index] && (
                              <span className="text-xs font-semibold text-green-700 dark:text-green-400 flex-1 truncate flex items-center gap-1">
                                <Check className="w-3 h-3 flex-shrink-0" />{productSearches[index]}
                              </span>
                            )}
                            {!confirmedLines[index] && (
                              <>
                                <div className="flex items-center gap-1">
                                  <label className="text-xs text-gray-500">Qtd</label>
                                  <input type="number" required min="1" value={item.quantidade}
                                    onChange={e => updateProductLine(index, 'quantidade', parseInt(e.target.value) || 1)} className="input-field text-sm w-16" />
                                </div>
                                <div className="flex items-center gap-1 flex-1">
                                  <span className="text-xs text-gray-500 whitespace-nowrap">Preço un.</span>
                                  <div className="relative flex-1">
                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">R$</span>
                                    <input type="text" required
                                      value={item.preco_unitario !== '' ? parseFloat(item.preco_unitario || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : ''}
                                      onChange={e => {
                                        const raw = e.target.value.replace(/\D/g, '');
                                        const num = (parseInt(raw || '0') / 100).toString();
                                        updateProductLine(index, 'preco_unitario', num);
                                      }}
                                      className="input-field text-sm pl-8 w-full" placeholder="0,00" />
                                  </div>
                                </div>
                              </>
                            )}

                            {/* Botão Confirmar */}
                            {!confirmedLines[index] && (
                              <button type="button"
                                onClick={() => confirmProductLine(index)}
                                className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-green-500 hover:bg-green-600 text-white text-xs font-semibold transition-all flex-shrink-0">
                                <Check className="w-3 h-3" />Confirmar
                              </button>
                            )}

                            {/* Botão Editar (quando confirmado) */}
                            {confirmedLines[index] && (
                              <>
                                <span className="text-xs text-gray-500">{item.quantidade}x R$ {parseFloat(item.preco_unitario || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                                <button type="button"
                                  onClick={() => unconfirmProductLine(index)}
                                  className="text-xs text-blue-500 hover:text-blue-700 px-2 py-1 rounded border border-blue-200 hover:border-blue-400 flex-shrink-0">
                                  Editar
                                </button>
                              </>
                            )}

                            {/* Botão Remover */}
                            <button type="button" onClick={() => {
                              if (formData.produtos.length === 1) {
                                const p = [...formData.produtos]; p[0] = { produto_id: '', quantidade: 1, preco_unitario: '' };
                                setFormData({ ...formData, produtos: p });
                                const s = [...productSearches]; s[0] = ''; setProductSearches(s);
                                const c = [...confirmedLines]; c[0] = false; setConfirmedLines(c);
                              } else { removeProductLine(index); }
                            }} className="text-red-500 hover:text-red-700 flex-shrink-0"><Trash2 className="w-4 h-4" /></button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                <button type="button" onClick={addProductLine} className="mt-2 text-primary-600 text-xs flex items-center gap-1 hover:text-primary-700">
                  <Plus className="w-3 h-3" />Adicionar produto
                </button>
              </div>
            )}
          </div>

          {/* Pagamento */}
          <div className="card p-4">
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Pagamento</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Forma de Pagamento</label>
                <select value={formData.forma_pagamento_id} onChange={e => setFormData({ ...formData, forma_pagamento_id: e.target.value, maquininha_id: '', parcelas: 1 })} className="input-field text-sm">
                  <option value="">Selecione</option>
                  {paymentMethods.map(m => <option key={m.id} value={m.id}>{m.nome}</option>)}
                </select>
              </div>
              {needsMachine && (
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Maquininha</label>
                  <select value={formData.maquininha_id} onChange={e => setFormData({ ...formData, maquininha_id: e.target.value })} className="input-field text-sm">
                    <option value="">Selecione</option>
                    {machines.map(m => <option key={m.id} value={m.id}>{m.nome}</option>)}
                  </select>
                </div>
              )}
              {isCredit && (
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Parcelas</label>
                  <select value={formData.parcelas} onChange={e => setFormData({ ...formData, parcelas: parseInt(e.target.value) })} className="input-field text-sm">
                    {[1,2,3,4,5,6,7,8,9,10,11,12].map(n => <option key={n} value={n}>{n}x {n === 1 ? '(à vista)' : ''}</option>)}
                  </select>
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Desconto</label>
                <div className="flex gap-1">
                  <select value={formData.desconto_tipo} onChange={e => { setFormData({ ...formData, desconto_tipo: e.target.value, desconto_valor: '' }); setDescontoAplicado(false); }} className="input-field text-sm w-16">
                    <option value="valor">R$</option>
                    <option value="percentual">%</option>
                  </select>
                  <input type="text"
                    value={formData.desconto_tipo === 'valor'
                      ? (parseFloat(formData.desconto_valor || 0) / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 })
                      : (formData.desconto_valor || '0')}
                    onChange={e => {
                      setDescontoAplicado(false);
                      if (formData.desconto_tipo === 'valor') {
                        const digits = e.target.value.replace(/\D/g, '');
                        setFormData({ ...formData, desconto_valor: digits });
                      } else {
                        setFormData({ ...formData, desconto_valor: e.target.value.replace(/[^0-9.]/g, '') });
                      }
                    }}
                    className="input-field text-sm flex-1" placeholder={formData.desconto_tipo === 'valor' ? '0,00' : '0'} />
                  {/* Botão Aplicar Desconto */}
                  <button
                    type="button"
                    onClick={() => {
                      const val = formData.desconto_tipo === 'valor'
                        ? parseFloat(formData.desconto_valor || 0) / 100
                        : parseFloat(formData.desconto_valor || 0);
                      if (val > 0) {
                        setDescontoAplicado(true);
                        setTimeout(() => setDescontoAplicado(false), 3000);
                      }
                    }}
                    className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex-shrink-0 ${
                      descontoAplicado
                        ? 'bg-green-100 text-green-700 border border-green-400'
                        : 'bg-orange-500 hover:bg-orange-600 text-white'
                    }`}
                  >
                    {descontoAplicado ? <><Check className="w-3 h-3" />Aplicado!</> : <><Tag className="w-3 h-3" />Aplicar</>}
                  </button>
                </div>
                {/* Feedback desconto */}
                {descontoAplicado && calcDiscount() > 0 && (
                  <p className="text-xs text-green-600 mt-1 flex items-center gap-1">
                    <Check className="w-3 h-3" />Desconto de R$ {fmt(calcDiscount())} aplicado ao total
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Garantia e Obs */}
          <div className="card p-4">
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-2">Validade da Garantia</label>
                <div className="flex gap-2 flex-wrap mb-2">
                  {[
                    { label: '7 dias', days: 7 },
                    { label: '30 dias', days: 30 },
                    { label: '90 dias', days: 90 },
                    { label: '6 meses', days: 180 },
                    { label: '1 ano', days: 365 },
                  ].map(opt => {
                    const d = new Date(); d.setDate(d.getDate() + opt.days);
                    const val = d.toISOString().split('T')[0];
                    return (
                      <button key={opt.label} type="button"
                        onClick={() => setFormData({ ...formData, garantia_data: val })}
                        className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-all ${formData.garantia_data === val ? 'bg-teal-500 text-white border-teal-500' : 'bg-white text-gray-600 border-gray-300 hover:border-teal-400 hover:text-teal-600'}`}>
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                <input type="date" value={formData.garantia_data}
                  onChange={e => setFormData({ ...formData, garantia_data: e.target.value })}
                  className="input-field text-sm"
                  min={new Date().toISOString().split('T')[0]}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Observações</label>
                <textarea value={formData.observacoes} onChange={e => setFormData({ ...formData, observacoes: e.target.value })}
                  className="input-field text-sm resize-none" rows={2} placeholder="Opcional..." />
              </div>
            </div>
          </div>
        </div>

        {/* DIREITA — Resumo fixo */}
        <div className="flex-shrink-0" style={{ width: '270px' }}>
          <div className="card p-4 h-full flex flex-col">
            <h2 className="text-base font-bold text-gray-900 dark:text-gray-100 mb-4">Resumo da Venda</h2>
            <div className="space-y-3 flex-1">

              {/* Aparelho desc no resumo */}
              {itemType === 'aparelho' && formData.aparelho_modelo && (
                <div className="bg-teal-50 dark:bg-teal-900/20 rounded-lg p-2.5 border border-teal-200">
                  <p className="text-xs font-semibold text-teal-700 flex items-center gap-1 mb-0.5"><Smartphone className="w-3 h-3" />Aparelho</p>
                  <p className="text-xs text-teal-600">{aparelhoDesc()}</p>
                </div>
              )}

              <div className="flex justify-between text-sm text-gray-600 dark:text-gray-400">
                <span>Subtotal</span>
                <span>R$ {fmt(calcSubtotal())}</span>
              </div>
              {calcDiscount() > 0 && (
                <div className="flex justify-between text-sm text-green-600">
                  <span>Desconto</span>
                  <span>- R$ {fmt(calcDiscount())}</span>
                </div>
              )}

              <div className="bg-green-50 dark:bg-green-900/20 rounded-xl p-3 text-center border border-green-200">
                <p className="text-xs text-gray-500 mb-1 font-semibold">TOTAL A PAGAR</p>
                <p className="text-2xl font-bold text-green-600">R$ {fmt(calcTotal())}</p>
              </div>

              {needsMachine && selectedMachine && (
                <div className="bg-yellow-50 dark:bg-yellow-900/20 rounded-xl p-3 space-y-1.5 border border-yellow-200">
                  <p className="text-xs font-semibold text-yellow-800 flex items-center gap-1">
                    <CreditCard className="w-3 h-3" />{selectedMachine.nome}
                  </p>
                  <div className="flex justify-between text-xs text-yellow-700">
                    <span>Taxa ({getRatePercent().toFixed(2)}%)</span>
                    <span className="text-red-500">- R$ {fmt(calcRate())}</span>
                  </div>
                  <div className="flex justify-between text-xs font-bold text-yellow-800 border-t border-yellow-200 pt-1.5">
                    <span>Você recebe</span>
                    <span className="text-green-600">R$ {fmt(calcNet())}</span>
                  </div>
                  {isCredit && formData.parcelas > 1 && (
                    <p className="text-xs text-yellow-600">{formData.parcelas}x de R$ {fmt(calcTotal() / formData.parcelas)}</p>
                  )}
                </div>
              )}

              <div className="border-t dark:border-gray-700 pt-3 space-y-2">
                {selectedPaymentMethod && (
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Pagamento</span>
                    <span className="font-medium text-gray-700 dark:text-gray-300">{selectedPaymentMethod.nome}</span>
                  </div>
                )}
                {formData.garantia_data && (
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Garantia até</span>
                    <span className="font-medium text-gray-700 dark:text-gray-300">
                      {new Date(formData.garantia_data + 'T12:00:00').toLocaleDateString('pt-BR')}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2 mt-4 disabled:opacity-50">
              {loading
                ? <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                : <><Save className="w-4 h-4" />Registrar Venda</>
              }
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default SaleForm;
