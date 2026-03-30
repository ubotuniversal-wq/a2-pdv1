import { useState, useEffect } from 'react';
import {
  Plus, Trash2, Edit2, Check, X, Calendar,
  DollarSign, AlertTriangle, ArrowDownCircle, Search
} from 'lucide-react';
import api from '../../services/api';
import { toast } from 'react-toastify';

const fmtR$ = (v) => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const fmtDate = (d) => d ? new Date(d + 'T12:00:00').toLocaleDateString('pt-BR') : '-';

const ReceivablesList = () => {
  const [items, setItems]         = useState([]);
  const [clients, setClients]     = useState([]);
  const [loading, setLoading]     = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing]     = useState(null);
  const [activeTab, setActiveTab] = useState('todas');
  const [search, setSearch]       = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [receiveTarget, setReceiveTarget] = useState(null);
  const [receiveForm, setReceiveForm]   = useState({ data_recebimento: '', forma_pagamento: '' });

  const [form, setForm] = useState({
    cliente_id: '', descricao: '', valor: '',
    data_vencimento: '', forma_pagamento: '',
    categoria: 'Receita', observacoes: ''
  });

  const hoje = new Date().toISOString().split('T')[0];

  useEffect(() => { fetchAll(); }, [activeTab]);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [itemsRes, clientsRes] = await Promise.all([
        api.get('/receivables'),
        api.get('/clients'),
      ]);
      setItems(Array.isArray(itemsRes.data) ? itemsRes.data : []);
      setClients(Array.isArray(clientsRes.data) ? clientsRes.data : clientsRes.data?.clientes || []);
    } catch (e) {
      toast.error('Erro ao carregar contas a receber');
    } finally { setLoading(false); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.put(`/receivables/${editing.id}`, form);
        toast.success('Conta atualizada!');
      } else {
        await api.post('/receivables', form);
        toast.success('Conta criada!');
      }
      closeModal(); fetchAll();
    } catch (e) { toast.error(e.response?.data?.error || 'Erro ao salvar conta'); }
  };

  const handleReceive = async () => {
    try {
      await api.put(`/receivables/${receiveTarget.id}/receive`, receiveForm);
      toast.success('Conta marcada como recebida!');
      setReceiveTarget(null); setReceiveForm({ data_recebimento: '', forma_pagamento: '' });
      fetchAll();
    } catch (e) { toast.error('Erro ao marcar como recebida'); }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/receivables/${id}`);
      toast.success('Conta excluída!');
      setDeleteTarget(null); fetchAll();
    } catch (e) { toast.error('Erro ao excluir conta'); }
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({
      cliente_id: item.cliente_id || '', descricao: item.descricao,
      valor: item.valor, data_vencimento: item.data_vencimento || '',
      forma_pagamento: item.forma_pagamento || '',
      categoria: item.categoria || 'Receita', observacoes: item.observacoes || ''
    });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false); setEditing(null);
    setForm({ cliente_id: '', descricao: '', valor: '', data_vencimento: '', forma_pagamento: '', categoria: 'Receita', observacoes: '' });
  };

  const isVencida = (item) => item.status === 'pendente' && item.data_vencimento && item.data_vencimento < hoje;

  const getStatusInfo = (item) => {
    if (item.status === 'recebido') return { label: 'Recebido', cls: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' };
    if (item.status === 'cancelado') return { label: 'Cancelado', cls: 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400' };
    if (isVencida(item)) return { label: 'Vencido', cls: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' };
    return { label: 'Pendente', cls: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' };
  };

  const filtered = items.filter(i => {
    if (activeTab === 'pendentes') return i.status === 'pendente' && !isVencida(i);
    if (activeTab === 'vencidas')  return isVencida(i);
    if (activeTab === 'recebidas') return i.status === 'recebido';
    return true;
  }).filter(i =>
    !search ||
    i.descricao?.toLowerCase().includes(search.toLowerCase()) ||
    i.cliente_nome?.toLowerCase().includes(search.toLowerCase()) ||
    i.origem?.toLowerCase().includes(search.toLowerCase())
  );

  const totalPendente = items.filter(i => i.status === 'pendente').reduce((s, i) => s + Number(i.valor), 0);
  const totalVencido  = items.filter(isVencida).reduce((s, i) => s + Number(i.valor), 0);
  const totalRecebido = items.filter(i => i.status === 'recebido').reduce((s, i) => s + Number(i.valor), 0);

  const tabs = [
    { id: 'todas',     label: 'Todas',     count: items.length },
    { id: 'pendentes', label: 'Pendentes', count: items.filter(i => i.status === 'pendente' && !isVencida(i)).length },
    { id: 'vencidas',  label: 'Vencidas',  count: items.filter(isVencida).length },
    { id: 'recebidas', label: 'Recebidas', count: items.filter(i => i.status === 'recebido').length },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <ArrowDownCircle className="w-7 h-7 text-teal-500"/>Contas a Receber
          </h1>
          <p className="text-gray-500 text-sm mt-0.5">Gerencie valores a receber de clientes e serviços</p>
        </div>
        <button onClick={() => setShowModal(true)} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4"/>Nova Conta
        </button>
      </div>

      {/* Cards de resumo */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-yellow-100 dark:bg-yellow-800 rounded-xl"><DollarSign className="w-5 h-5 text-yellow-600"/></div>
            <div>
              <p className="text-sm text-yellow-700 dark:text-yellow-300">Total Pendente</p>
              <p className="text-2xl font-bold text-yellow-800 dark:text-yellow-200">{fmtR$(totalPendente)}</p>
            </div>
          </div>
        </div>
        <div className="card bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-red-100 dark:bg-red-800 rounded-xl"><AlertTriangle className="w-5 h-5 text-red-600"/></div>
            <div>
              <p className="text-sm text-red-700 dark:text-red-300">Total Vencido</p>
              <p className="text-2xl font-bold text-red-800 dark:text-red-200">{fmtR$(totalVencido)}</p>
            </div>
          </div>
        </div>
        <div className="card bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-green-100 dark:bg-green-800 rounded-xl"><Check className="w-5 h-5 text-green-600"/></div>
            <div>
              <p className="text-sm text-green-700 dark:text-green-300">Total Recebido</p>
              <p className="text-2xl font-bold text-green-800 dark:text-green-200">{fmtR$(totalRecebido)}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="card space-y-4">
        {/* Tabs */}
        <div className="flex flex-wrap gap-2">
          {tabs.map(t => (
            <button key={t.id} onClick={() => setActiveTab(t.id)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
                activeTab === t.id ? 'bg-blue-600 text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
              }`}>
              {t.label} ({t.count})
            </button>
          ))}
        </div>

        {/* Busca */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"/>
          <input type="text" placeholder="Buscar por descrição, cliente ou origem..." value={search}
            onChange={e => setSearch(e.target.value)} className="input-field pl-9 w-full"/>
        </div>

        {/* Tabela */}
        {loading ? (
          <div className="text-center py-10"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-500 mx-auto"/></div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-10 text-gray-400">
            <DollarSign className="w-12 h-12 mx-auto mb-2 opacity-30"/>
            <p>Nenhuma conta encontrada</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-700 text-xs uppercase text-gray-500 dark:text-gray-300">
                <tr>
                  {['Descrição / Origem','Cliente','Vencimento','Valor','Status','Tipo','Ações'].map(h => (
                    <th key={h} className="px-4 py-3 text-left font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {filtered.map(item => {
                  const si = getStatusInfo(item);
                  return (
                    <tr key={item.id} className={`hover:bg-gray-50 dark:hover:bg-gray-700/50 ${isVencida(item) ? 'bg-red-50/30 dark:bg-red-900/10' : ''}`}>
                      <td className="px-4 py-3">
                        <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{item.descricao}</p>
                        {item.origem && <p className="text-xs text-gray-400">{item.origem}</p>}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">{item.cliente_nome || '-'}</td>
                      <td className="px-4 py-3 text-sm">
                        <span className={isVencida(item) ? 'text-red-500 font-semibold' : 'text-gray-500'}>
                          {fmtDate(item.data_vencimento)}
                          {isVencida(item) && ' ⚠️'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm font-semibold text-gray-900 dark:text-gray-100">{fmtR$(item.valor)}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${si.cls}`}>{si.label}</span>
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-500">{item.categoria || '-'}</td>
                      <td className="px-4 py-3">
                        <div className="flex gap-1">
                          {item.status === 'pendente' && (
                            <button onClick={() => { setReceiveTarget(item); setReceiveForm({ data_recebimento: hoje, forma_pagamento: '' }); }}
                              className="p-1.5 text-green-600 hover:bg-green-50 dark:hover:bg-green-900/30 rounded-lg" title="Marcar como recebida">
                              <Check className="w-4 h-4"/>
                            </button>
                          )}
                          <button onClick={() => openEdit(item)}
                            className="p-1.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg" title="Editar">
                            <Edit2 className="w-4 h-4"/>
                          </button>
                          <button onClick={() => setDeleteTarget(item)}
                            className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg" title="Excluir">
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
        )}
      </div>

      {/* Modal Nova/Editar Conta */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6">
            <div className="flex justify-between items-center mb-5">
              <h2 className="text-xl font-bold dark:text-gray-100">{editing ? 'Editar Conta' : 'Nova Conta a Receber'}</h2>
              <button onClick={closeModal}><X className="w-5 h-5 text-gray-500"/></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Descrição *</label>
                <input required value={form.descricao} onChange={e => setForm({...form, descricao: e.target.value})} className="input-field" placeholder="Ex: Pagamento OS #001"/>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Valor *</label>
                  <input required type="number" step="0.01" value={form.valor} onChange={e => setForm({...form, valor: e.target.value})} className="input-field" placeholder="0,00"/>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Vencimento</label>
                  <input type="date" value={form.data_vencimento} onChange={e => setForm({...form, data_vencimento: e.target.value})} className="input-field"/>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Cliente</label>
                <select value={form.cliente_id} onChange={e => setForm({...form, cliente_id: e.target.value})} className="input-field">
                  <option value="">Selecione (opcional)</option>
                  {clients.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Forma de Pagamento</label>
                  <select value={form.forma_pagamento} onChange={e => setForm({...form, forma_pagamento: e.target.value})} className="input-field">
                    <option value="">Selecione</option>
                    {['Dinheiro','PIX','Cartão Débito','Cartão Crédito','Boleto','Outros'].map(f => <option key={f} value={f}>{f}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Categoria</label>
                  <select value={form.categoria} onChange={e => setForm({...form, categoria: e.target.value})} className="input-field">
                    {['Receita','Venda Produto','Serviço OS','Outros'].map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Observações</label>
                <textarea rows={2} value={form.observacoes} onChange={e => setForm({...form, observacoes: e.target.value})} className="input-field resize-none w-full" placeholder="Observações..."/>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="submit" className="btn-primary flex-1">{editing ? 'Atualizar' : 'Criar Conta'}</button>
                <button type="button" onClick={closeModal} className="btn-secondary flex-1">Cancelar</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Marcar Recebida */}
      {receiveTarget && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-sm p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center">
                <Check className="w-5 h-5 text-green-600"/>
              </div>
              <div>
                <h2 className="font-bold text-gray-900 dark:text-gray-100">Marcar como Recebida</h2>
                <p className="text-xs text-gray-500">{receiveTarget.descricao} — {fmtR$(receiveTarget.valor)}</p>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Data de Recebimento</label>
              <input type="date" value={receiveForm.data_recebimento} onChange={e => setReceiveForm({...receiveForm, data_recebimento: e.target.value})} className="input-field w-full"/>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Forma de Pagamento</label>
              <select value={receiveForm.forma_pagamento} onChange={e => setReceiveForm({...receiveForm, forma_pagamento: e.target.value})} className="input-field w-full">
                <option value="">Selecione</option>
                {['Dinheiro','PIX','Cartão Débito','Cartão Crédito','Boleto','Outros'].map(f => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setReceiveTarget(null)} className="flex-1 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 text-sm font-semibold">Cancelar</button>
              <button onClick={handleReceive} className="flex-1 py-2.5 rounded-xl bg-green-500 hover:bg-green-600 text-white text-sm font-semibold">Confirmar</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Excluir */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center space-y-4">
            <Trash2 className="w-12 h-12 text-red-500 mx-auto"/>
            <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">Excluir Conta?</h2>
            <p className="text-sm text-gray-500">{deleteTarget.descricao} — {fmtR$(deleteTarget.valor)}</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteTarget(null)} className="flex-1 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 text-sm font-semibold">Cancelar</button>
              <button onClick={() => handleDelete(deleteTarget.id)} className="flex-1 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 text-white text-sm font-semibold">Excluir</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReceivablesList;
