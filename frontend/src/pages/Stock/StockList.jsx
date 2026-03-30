import { useState, useEffect, useMemo } from 'react';
import { Plus, Search, Edit, Trash2, AlertTriangle, Package, TrendingUp,
  DollarSign, Filter, Eye, Wrench, Tag, PlusCircle, MinusCircle, Settings2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { toast } from 'react-toastify';

const fmt = (v) => parseFloat(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 });

// Modal de ajuste rápido de quantidade
const AjusteModal = ({ item, onClose, onSuccess }) => {
  const [operacao, setOperacao] = useState('entrada');
  const [valor, setValor] = useState('');
  const [loading, setLoading] = useState(false);

  const handleAjuste = async () => {
    const qtd = parseInt(valor);
    if (!qtd || qtd <= 0) { toast.error('Informe uma quantidade válida'); return; }
    setLoading(true);
    try {
      const r = await api.patch(`/stock/${item.id}/quantidade`, { operacao, valor: qtd });
      toast.success(`Estoque atualizado: ${r.data.quantidade_anterior} → ${r.data.quantidade_nova}`);
      onSuccess(item.id, r.data.quantidade_nova);
      onClose();
    } catch (e) {
      toast.error(e.response?.data?.error || 'Erro ao ajustar estoque');
    } finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-sm p-6 space-y-4">
        <div className="flex justify-between items-center">
          <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">Ajustar Estoque</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl font-bold">✕</button>
        </div>
        <p className="text-sm text-gray-500">
          <span className="font-semibold text-gray-900 dark:text-gray-100">{item.produto}</span>
          {' '}— atual: <span className="font-bold text-blue-600">{item.quantidade}</span> un
        </p>
        <div className="grid grid-cols-3 gap-2">
          {[
            { op: 'entrada', label: 'Entrada', cls: 'border-green-300 text-green-600 bg-green-50', active: 'bg-green-500 text-white border-green-500' },
            { op: 'saida',   label: 'Saída',   cls: 'border-red-300 text-red-600 bg-red-50',     active: 'bg-red-500 text-white border-red-500' },
            { op: 'ajuste',  label: 'Ajuste',  cls: 'border-blue-300 text-blue-600 bg-blue-50',  active: 'bg-blue-500 text-white border-blue-500' },
          ].map(({ op, label, cls, active }) => (
            <button key={op} type="button" onClick={() => setOperacao(op)}
              className={`py-2 rounded-lg border-2 text-sm font-semibold transition-all ${operacao === op ? active : cls}`}>
              {label}
            </button>
          ))}
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">
            {operacao === 'ajuste' ? 'Nova quantidade total' : `Quantidade a ${operacao === 'entrada' ? 'adicionar' : 'remover'}`}
          </label>
          <input type="number" min="1" value={valor} onChange={e => setValor(e.target.value)}
            className="input-field" placeholder="0"
            onKeyDown={e => e.key === 'Enter' && handleAjuste()} autoFocus/>
        </div>
        <div className="flex gap-2 pt-1">
          <button onClick={onClose} className="flex-1 py-2 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-50 text-sm font-semibold">Cancelar</button>
          <button onClick={handleAjuste} disabled={loading}
            className="flex-1 py-2 rounded-lg bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold disabled:opacity-50">
            {loading ? 'Salvando...' : 'Confirmar'}
          </button>
        </div>
      </div>
    </div>
  );
};

const StockList = () => {
  const [products, setProducts]         = useState([]);
  const [categories, setCategories]     = useState([]);
  const [searchTerm, setSearchTerm]     = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [activeTab, setActiveTab]       = useState('produto');
  const [loading, setLoading]           = useState(true);
  const [deleteId, setDeleteId]         = useState(null);
  const [viewItem, setViewItem]         = useState(null);
  const [ajusteItem, setAjusteItem]     = useState(null);
  const navigate = useNavigate();

  useEffect(() => { fetchProducts(); fetchCategories(); }, []);

  const fetchProducts = async () => {
    try {
      const r = await api.get('/stock');
      setProducts(Array.isArray(r.data) ? r.data : r.data.produtos || []);
    } catch { toast.error('Erro ao carregar estoque'); }
    finally { setLoading(false); }
  };

  const fetchCategories = async () => {
    try { const r = await api.get('/categories'); setCategories(Array.isArray(r.data) ? r.data : []); } catch {}
  };

  const filtered = useMemo(() => {
    return products.filter(p => {
      const matchTipo = (p.tipo || 'produto') === activeTab;
      const matchSearch = !searchTerm ||
        p.produto?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.codigo_barras?.includes(searchTerm) ||
        p.marca?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.compatibilidade?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.imei?.includes(searchTerm);
      const matchCat = !categoryFilter || p.categoria_id === parseInt(categoryFilter);
      return matchTipo && matchSearch && matchCat;
    });
  }, [products, searchTerm, categoryFilter, activeTab]);

  const countProdutos = useMemo(() => products.filter(p => (p.tipo || 'produto') === 'produto').length, [products]);
  const countPecas    = useMemo(() => products.filter(p => p.tipo === 'peca').length, [products]);

  const totalInvestido = useMemo(() => filtered.reduce((s, p) => s + ((p.quantidade || 0) * (parseFloat(p.preco_unitario) || 0)), 0), [filtered]);
  const totalVenda     = useMemo(() => filtered.reduce((s, p) => s + ((p.quantidade || 0) * (parseFloat(p.preco_venda) || 0)), 0), [filtered]);
  const estoqueBaixo   = useMemo(() => filtered.filter(p => (p.quantidade || 0) < (p.estoque_minimo ?? 5)).length, [filtered]);
  const margem = totalInvestido > 0 ? (((totalVenda - totalInvestido) / totalInvestido) * 100).toFixed(1) : 0;

  const handleDelete = async (id) => {
    try {
      await api.delete(`/stock/${id}`);
      setProducts(prev => prev.filter(p => p.id !== id));
      toast.success('Item removido do estoque!');
    } catch { toast.error('Erro ao remover item'); }
    finally { setDeleteId(null); }
  };

  const handleAjusteSuccess = (id, novaQtd) => {
    setProducts(prev => prev.map(p => p.id === id ? { ...p, quantidade: novaQtd } : p));
  };

  const handleToggleVitrine = async (produto) => {
    try {
      const r = await api.patch(`/stock/${produto.id}/vitrine`);
      const novoValor = r.data.na_vitrine;
      setProducts(prev => prev.map(p => p.id === produto.id ? { ...p, na_vitrine: novoValor } : p));
      if (viewItem?.id === produto.id) setViewItem(prev => ({ ...prev, na_vitrine: novoValor }));
      toast.success(novoValor ? '✅ Produto adicionado à vitrine!' : 'Produto removido da vitrine');
    } catch { toast.error('Erro ao atualizar vitrine'); }
  };

  if (loading) return (
    <div className="flex items-center justify-center h-96">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"/>
    </div>
  );

  const isCelular = (p) => !!(p.imei || p.cor || p.armazenamento);

  return (
    <div className="space-y-5">

      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Estoque</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Gerencie produtos e peças</p>
        </div>
        <button
          onClick={() => navigate(activeTab === 'produto' ? '/app/stock/new' : '/app/stock/new?tipo=peca')}
          className="btn-primary flex items-center gap-2">
          <Plus className="w-5 h-5"/>
          {activeTab === 'produto' ? 'Novo Produto' : 'Nova Peça'}
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 dark:bg-gray-700 p-1 rounded-xl w-fit">
        <button onClick={() => setActiveTab('produto')}
          className={`flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-semibold transition-all
            ${activeTab === 'produto' ? 'bg-white dark:bg-gray-800 shadow text-blue-600 dark:text-blue-400' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}>
          <Package className="w-4 h-4"/>Produtos
          <span className={`text-xs px-1.5 py-0.5 rounded-full ${activeTab === 'produto' ? 'bg-blue-100 text-blue-600' : 'bg-gray-200 text-gray-500'}`}>{countProdutos}</span>
        </button>
        <button onClick={() => setActiveTab('peca')}
          className={`flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-semibold transition-all
            ${activeTab === 'peca' ? 'bg-white dark:bg-gray-800 shadow text-orange-600 dark:text-orange-400' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}>
          <Wrench className="w-4 h-4"/>Peças
          <span className={`text-xs px-1.5 py-0.5 rounded-full ${activeTab === 'peca' ? 'bg-orange-100 text-orange-600' : 'bg-gray-200 text-gray-500'}`}>{countPecas}</span>
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
        {[
          { label: activeTab === 'produto' ? 'Total Produtos' : 'Total Peças', value: filtered.length, icon: activeTab === 'produto' ? Package : Wrench, color: 'bg-blue-500' },
          { label: 'Estoque Baixo', value: estoqueBaixo, icon: AlertTriangle, color: estoqueBaixo > 0 ? 'bg-yellow-500' : 'bg-gray-400' },
          { label: 'Total Investido', value: `R$ ${fmt(totalInvestido)}`, icon: DollarSign, color: 'bg-red-400' },
          { label: 'Valor de Venda', value: `R$ ${fmt(totalVenda)}`, icon: TrendingUp, color: 'bg-teal-500' },
          { label: activeTab === 'produto' ? 'Margem Média' : 'Lucro Estimado',
            value: activeTab === 'produto' ? `${margem}%` : `R$ ${fmt(totalVenda - totalInvestido)}`,
            icon: TrendingUp, color: 'bg-green-500' },
        ].map(s => (
          <div key={s.label} className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-4 flex items-center gap-3">
            <div className={`${s.color} rounded-lg p-2 flex-shrink-0`}><s.icon className="w-5 h-5 text-white"/></div>
            <div><p className="text-base font-bold text-gray-900 dark:text-gray-100 leading-tight">{s.value}</p><p className="text-xs text-gray-500">{s.label}</p></div>
          </div>
        ))}
      </div>

      {/* Filtros */}
      <div className="card">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5"/>
            <input type="text"
              placeholder={activeTab === 'produto' ? 'Buscar produto, código ou IMEI...' : 'Buscar peça, marca ou compatibilidade...'}
              value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
              className="input-field pl-10"/>
          </div>
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4"/>
            <select value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)} className="input-field pl-9 w-full sm:w-48">
              <option value="">Todas categorias</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}
            </select>
          </div>
          <button onClick={() => navigate('/app/stock/categories')}
            className="flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700 text-sm">
            <Tag className="w-4 h-4"/>Categorias
          </button>
        </div>
      </div>

      {/* Alerta estoque baixo */}
      {estoqueBaixo > 0 && (
        <div className="bg-yellow-50 dark:bg-yellow-900/20 border-l-4 border-yellow-500 rounded-lg p-4 flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-yellow-600 flex-shrink-0"/>
          <p className="text-sm text-yellow-800 dark:text-yellow-400 font-medium">
            {estoqueBaixo} {activeTab === 'produto' ? 'produto(s)' : 'peça(s)'} com estoque abaixo do mínimo
          </p>
        </div>
      )}

      {/* Tabela */}
      <div className="card overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700 border-b dark:border-gray-600">
              <tr>
                {activeTab === 'produto'
                  ? ['Produto', 'Categoria', 'Qtd', 'Est. Mín.', 'Custo', 'Venda', 'Margem', 'Vitrine', 'Ações'].map(h => (
                      <th key={h} className={`px-4 py-3 text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider ${h === 'Ações' ? 'text-right' : h === 'Vitrine' ? 'text-center' : 'text-left'}`}>{h}</th>
                    ))
                  : ['Peça', 'Marca / Compat.', 'Qtd', 'Est. Mín.', 'Custo', 'Venda', 'Ações'].map(h => (
                      <th key={h} className={`px-4 py-3 text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider ${h === 'Ações' ? 'text-right' : 'text-left'}`}>{h}</th>
                    ))
                }
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-100 dark:divide-gray-700">
              {filtered.map(p => {
                const baixo = (p.quantidade || 0) < (p.estoque_minimo ?? 5);
                const m = p.preco_unitario > 0 && p.preco_venda > 0
                  ? (((parseFloat(p.preco_venda) - parseFloat(p.preco_unitario)) / parseFloat(p.preco_unitario)) * 100).toFixed(1)
                  : null;
                const ehCelular = isCelular(p);
                return (
                  <tr key={p.id} className={`hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors ${baixo ? 'bg-red-50/30 dark:bg-red-900/10' : ''}`}>
                    {/* Coluna Produto/Peça — inclui tags de celular quando aplicável */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {p.imagem_url
                          ? <img src={p.imagem_url} alt={p.produto} className="w-8 h-8 rounded object-cover flex-shrink-0"/>
                          : <div className="w-8 h-8 rounded bg-gray-100 dark:bg-gray-700 flex items-center justify-center flex-shrink-0">
                              {activeTab === 'produto' ? <Package className="w-4 h-4 text-gray-400"/> : <Wrench className="w-4 h-4 text-gray-400"/>}
                            </div>
                        }
                        <div>
                          <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{p.produto}</p>
                          {/* Tags compactas para campos de celular */}
                          {ehCelular && (
                            <div className="flex flex-wrap gap-1 mt-0.5">
                              {p.cor && <span className="text-xs bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-400 px-1.5 py-0.5 rounded-full">{p.cor}</span>}
                              {p.armazenamento && <span className="text-xs bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400 px-1.5 py-0.5 rounded-full">{p.armazenamento}</span>}
                              {p.imei && <span className="text-xs font-mono bg-gray-100 text-gray-500 dark:bg-gray-700 px-1.5 py-0.5 rounded-full">{p.imei}</span>}
                            </div>
                          )}
                          {p.codigo_barras && !ehCelular && <p className="text-xs text-gray-400">{p.codigo_barras}</p>}
                        </div>
                      </div>
                    </td>

                    {activeTab === 'produto' ? (
                      <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">
                        {categories.find(c => c.id === p.categoria_id)?.nome || '—'}
                      </td>
                    ) : (
                      <td className="px-4 py-3">
                        {p.marca && <p className="text-sm text-gray-600 dark:text-gray-300 font-medium">{p.marca}</p>}
                        {p.compatibilidade && <p className="text-xs text-gray-400 max-w-[150px] truncate" title={p.compatibilidade}>{p.compatibilidade}</p>}
                        {!p.marca && !p.compatibilidade && <span className="text-gray-400 text-sm">—</span>}
                      </td>
                    )}

                    {/* Quantidade */}
                    <td className="px-4 py-3">
                      <span className={`text-sm font-semibold ${baixo ? 'text-red-500' : 'text-gray-900 dark:text-gray-100'}`}>
                        {p.quantidade}
                        {baixo && <span className="ml-1 text-xs">⚠️</span>}
                      </span>
                    </td>

                    {/* Estoque mínimo */}
                    <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">
                      {p.estoque_minimo ?? 5}
                    </td>

                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-300">R$ {fmt(p.preco_unitario)}</td>
                    <td className="px-4 py-3 text-sm font-semibold text-gray-900 dark:text-gray-100">R$ {fmt(p.preco_venda || p.preco_unitario)}</td>

                    {activeTab === 'produto' && (
                      <td className="px-4 py-3">
                        {m !== null && (
                          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${parseFloat(m) >= 0 ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-red-100 text-red-700'}`}>
                            {m}%
                          </span>
                        )}
                      </td>
                    )}

                    {/* Toggle Vitrine — apenas para produtos */}
                    {activeTab === 'produto' && (
                      <td className="px-4 py-3 text-center">
                        <button
                          onClick={() => handleToggleVitrine(p)}
                          title={p.na_vitrine ? 'Remover da vitrine' : 'Publicar na vitrine'}
                          className={`relative inline-flex items-center h-5 w-9 rounded-full transition-colors focus:outline-none
                            ${p.na_vitrine ? 'bg-teal-500' : 'bg-gray-300 dark:bg-gray-600'}`}>
                          <span className={`inline-block w-4 h-4 bg-white rounded-full shadow transform transition-transform
                            ${p.na_vitrine ? 'translate-x-4' : 'translate-x-0.5'}`}/>
                        </button>
                      </td>
                    )}

                    {/* Ações */}
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => setViewItem(p)} title="Visualizar"
                          className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors">
                          <Eye className="w-4 h-4"/>
                        </button>
                        <button onClick={() => setAjusteItem(p)} title="Ajustar quantidade"
                          className="p-1.5 rounded-lg text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 transition-colors">
                          <Settings2 className="w-4 h-4"/>
                        </button>
                        <button onClick={() => navigate(`/app/stock/${p.id}/edit`)} title="Editar"
                          className="p-1.5 rounded-lg text-gray-400 hover:text-yellow-600 hover:bg-yellow-50 dark:hover:bg-yellow-900/30 transition-colors">
                          <Edit className="w-4 h-4"/>
                        </button>
                        <button onClick={() => setDeleteId(p.id)} title="Excluir"
                          className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors">
                          <Trash2 className="w-4 h-4"/>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {filtered.length === 0 && (
        <div className="card text-center py-12">
          {activeTab === 'produto' ? <Package className="w-12 h-12 text-gray-300 mx-auto mb-3"/> : <Wrench className="w-12 h-12 text-gray-300 mx-auto mb-3"/>}
          <p className="text-gray-500">Nenhum {activeTab === 'produto' ? 'produto' : 'peça'} encontrado</p>
          <button onClick={() => navigate(activeTab === 'produto' ? '/app/stock/new' : '/app/stock/new?tipo=peca')}
            className="mt-3 btn-primary text-sm">
            Adicionar {activeTab === 'produto' ? 'Produto' : 'Peça'}
          </button>
        </div>
      )}

      {/* Modal Visualizar */}
      {viewItem && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex justify-between items-start">
              <div className="flex items-center gap-3">
                {viewItem.imagem_url
                  ? <img src={viewItem.imagem_url} className="w-12 h-12 rounded-lg object-cover"/>
                  : <div className="w-12 h-12 rounded-lg bg-gray-100 dark:bg-gray-700 flex items-center justify-center">
                      {viewItem.tipo === 'peca' ? <Wrench className="w-6 h-6 text-gray-400"/> : <Package className="w-6 h-6 text-gray-400"/>}
                    </div>
                }
                <div>
                  <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">{viewItem.produto}</h2>
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${viewItem.tipo === 'peca' ? 'bg-orange-100 text-orange-700' : 'bg-blue-100 text-blue-700'}`}>
                    {viewItem.tipo === 'peca' ? 'Peça' : 'Produto'}
                  </span>
                </div>
              </div>
              <button onClick={() => setViewItem(null)} className="text-gray-400 hover:text-gray-600 text-xl font-bold">✕</button>
            </div>
            <div className="space-y-2 text-sm">
              {viewItem.codigo_barras && <div className="flex justify-between"><span className="text-gray-500">Código</span><span className="font-mono text-xs">{viewItem.codigo_barras}</span></div>}
              {viewItem.categoria_nome && <div className="flex justify-between"><span className="text-gray-500">Categoria</span><span className="font-medium">{viewItem.categoria_nome}</span></div>}
              {viewItem.marca && <div className="flex justify-between"><span className="text-gray-500">Marca</span><span className="font-medium">{viewItem.marca}</span></div>}
              {viewItem.compatibilidade && <div className="flex justify-between"><span className="text-gray-500">Compatibilidade</span><span className="font-medium text-right max-w-[200px]">{viewItem.compatibilidade}</span></div>}
              {/* Campos de celular */}
              {(viewItem.cor || viewItem.armazenamento || viewItem.imei) && (
                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3 space-y-1.5">
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">📱 Dados do Celular</p>
                  {viewItem.cor && <div className="flex justify-between"><span className="text-gray-500">Cor</span><span className="font-medium">{viewItem.cor}</span></div>}
                  {viewItem.armazenamento && <div className="flex justify-between"><span className="text-gray-500">Armazenamento</span><span className="font-medium">{viewItem.armazenamento}</span></div>}
                  {viewItem.imei && <div className="flex justify-between"><span className="text-gray-500">IMEI</span><span className="font-mono text-xs break-all">{viewItem.imei}</span></div>}
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-gray-500">Quantidade</span>
                <span className={`font-bold ${(viewItem.quantidade || 0) < (viewItem.estoque_minimo ?? 5) ? 'text-red-500' : 'text-gray-900 dark:text-gray-100'}`}>
                  {viewItem.quantidade} un {(viewItem.quantidade || 0) < (viewItem.estoque_minimo ?? 5) && '⚠️'}
                  <span className="text-xs text-gray-400 ml-1">(mín: {viewItem.estoque_minimo ?? 5})</span>
                </span>
              </div>
              {viewItem.descricao && <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-2 text-gray-600 dark:text-gray-300 text-xs">{viewItem.descricao}</div>}
              <div className="flex justify-between border-t dark:border-gray-600 pt-2"><span className="text-gray-500">Custo</span><span className="font-medium">R$ {fmt(viewItem.preco_unitario)}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Venda</span><span className="font-bold text-green-600">R$ {fmt(viewItem.preco_venda || viewItem.preco_unitario)}</span></div>
              {viewItem.preco_venda > 0 && viewItem.preco_unitario > 0 && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Margem</span>
                  <span className="font-bold text-blue-600">
                    {(((parseFloat(viewItem.preco_venda) - parseFloat(viewItem.preco_unitario)) / parseFloat(viewItem.preco_unitario)) * 100).toFixed(1)}%
                  </span>
                </div>
              )}
              {/* Status na vitrine */}
              {viewItem.tipo !== 'peca' && (
                <div className="flex justify-between items-center border-t dark:border-gray-600 pt-2">
                  <span className="text-gray-500">Vitrine pública</span>
                  <button
                    onClick={() => handleToggleVitrine(viewItem)}
                    className={`relative inline-flex items-center h-5 w-9 rounded-full transition-colors focus:outline-none
                      ${viewItem.na_vitrine ? 'bg-teal-500' : 'bg-gray-300 dark:bg-gray-600'}`}>
                    <span className={`inline-block w-4 h-4 bg-white rounded-full shadow transform transition-transform
                      ${viewItem.na_vitrine ? 'translate-x-4' : 'translate-x-0.5'}`}/>
                  </button>
                </div>
              )}
            </div>
            <div className="flex gap-2 pt-2">
              <button onClick={() => { setAjusteItem(viewItem); setViewItem(null); }}
                className="flex-1 py-2 rounded-lg border border-indigo-300 text-indigo-600 hover:bg-indigo-50 text-sm font-semibold flex items-center justify-center gap-1">
                <Settings2 className="w-4 h-4"/>Estoque
              </button>
              <button onClick={() => { navigate(`/app/stock/${viewItem.id}/edit`); setViewItem(null); }}
                className="flex-1 py-2 rounded-lg border border-yellow-300 text-yellow-600 hover:bg-yellow-50 text-sm font-semibold flex items-center justify-center gap-1">
                <Edit className="w-4 h-4"/>Editar
              </button>
              <button onClick={() => { setDeleteId(viewItem.id); setViewItem(null); }}
                className="flex-1 py-2 rounded-lg border border-red-300 text-red-600 hover:bg-red-50 text-sm font-semibold flex items-center justify-center gap-1">
                <Trash2 className="w-4 h-4"/>Excluir
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Ajuste de Quantidade */}
      {ajusteItem && (
        <AjusteModal item={ajusteItem} onClose={() => setAjusteItem(null)} onSuccess={handleAjusteSuccess}/>
      )}

      {/* Modal Confirmar Exclusão */}
      {deleteId && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center space-y-4">
            <Trash2 className="w-12 h-12 text-red-500 mx-auto"/>
            <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">Remover do estoque?</h2>
            <p className="text-sm text-gray-500">Esta ação não pode ser desfeita.</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteId(null)} className="flex-1 py-2 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-50 font-semibold text-sm">Cancelar</button>
              <button onClick={() => handleDelete(deleteId)} className="flex-1 py-2 rounded-lg bg-red-500 hover:bg-red-600 text-white font-semibold text-sm">Excluir</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default StockList;