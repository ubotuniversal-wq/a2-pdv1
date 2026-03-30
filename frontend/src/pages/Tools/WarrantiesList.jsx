import { useState, useEffect } from 'react';
import { Plus, Shield, X, Edit2, Trash2, Check, AlertTriangle, Search } from 'lucide-react';
import api from '../../services/api';
import { toast } from 'react-toastify';

const fmtDate = (d) => d ? new Date(d + 'T12:00:00').toLocaleDateString('pt-BR') : '-';

const WarrantiesList = () => {
  const [warranties, setWarranties] = useState([]);
  const [clients, setClients] = useState([]);
  const [serviceOrders, setServiceOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingWarranty, setEditingWarranty] = useState(null);
  const [filter, setFilter] = useState('');
  const [search, setSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [formData, setFormData] = useState({
    cliente_id: '', ordem_servico_id: '', tipo: 'servico',
    descricao: '', dias_garantia: 90,
    data_inicio: new Date().toISOString().split('T')[0],
    observacoes: ''
  });

  const hoje = new Date().toISOString().split('T')[0];

  useEffect(() => { fetchAll(); }, [filter]);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const params = filter ? `?status=${filter}` : '';
      const [gRes, cRes, osRes] = await Promise.all([
        api.get(`/warranties${params}`),
        api.get('/clients'),
        api.get('/service-orders'),
      ]);
      setWarranties(Array.isArray(gRes.data) ? gRes.data : []);
      setClients(cRes.data.clientes || cRes.data || []);
      setServiceOrders(Array.isArray(osRes.data) ? osRes.data : []);
    } catch (e) {
      toast.error('Erro ao carregar garantias');
    } finally { setLoading(false); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingWarranty) {
        await api.put(`/warranties/${editingWarranty.id}`, formData);
        toast.success('Garantia atualizada!');
      } else {
        await api.post('/warranties', formData);
        toast.success('Garantia criada!');
      }
      fetchAll(); closeModal();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Erro ao salvar garantia');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/warranties/${id}`);
      toast.success('Garantia excluída!');
      setDeleteTarget(null); fetchAll();
    } catch (e) { toast.error('Erro ao excluir garantia'); }
  };

  const handleStatusChange = async (id, status) => {
    try {
      await api.put(`/warranties/${id}`, { status });
      toast.success('Status atualizado!'); fetchAll();
    } catch (e) { toast.error('Erro ao atualizar status'); }
  };

  const openEditModal = (w) => {
    setEditingWarranty(w);
    setFormData({
      cliente_id: w.cliente_id || '', ordem_servico_id: w.ordem_servico_id || '',
      tipo: w.tipo, descricao: w.descricao, dias_garantia: w.dias_garantia,
      data_inicio: w.data_inicio, observacoes: w.observacoes || ''
    });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false); setEditingWarranty(null);
    setFormData({ cliente_id: '', ordem_servico_id: '', tipo: 'servico', descricao: '', dias_garantia: 90, data_inicio: new Date().toISOString().split('T')[0], observacoes: '' });
  };

  const isExpirada = (w) => w.data_fim < hoje && !['cancelada','utilizada'].includes(w.status);
  const getDaysRemaining = (d) => Math.ceil((new Date(d + 'T00:00:00') - new Date()) / (1000 * 60 * 60 * 24));

  const getStatusInfo = (w) => {
    if (w.status === 'utilizada') return { label: 'Utilizada',  cls: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300' };
    if (w.status === 'cancelada') return { label: 'Cancelada',  cls: 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300' };
    if (isExpirada(w))            return { label: 'Expirada',   cls: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' };
    return { label: 'Ativa', cls: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' };
  };

  const filtered = warranties.filter(w =>
    !search ||
    w.descricao?.toLowerCase().includes(search.toLowerCase()) ||
    w.cliente_nome?.toLowerCase().includes(search.toLowerCase()) ||
    w.numero_os?.toLowerCase().includes(search.toLowerCase())
  );

  // Cards de resumo
  const qtdAtivas    = warranties.filter(w => !isExpirada(w) && !['cancelada','utilizada'].includes(w.status)).length;
  const qtdExpiradas = warranties.filter(isExpirada).length;
  const qtdVencendo  = warranties.filter(w => {
    const dias = getDaysRemaining(w.data_fim);
    return dias > 0 && dias <= 30 && !['cancelada','utilizada'].includes(w.status);
  }).length;

  const tabs = [
    { id: '', label: 'Todas', count: warranties.length },
    { id: 'ativa', label: 'Ativas', count: qtdAtivas },
    { id: 'expirada', label: 'Expiradas', count: qtdExpiradas },
    { id: 'utilizada', label: 'Utilizadas', count: warranties.filter(w => w.status === 'utilizada').length },
    { id: 'cancelada', label: 'Canceladas', count: warranties.filter(w => w.status === 'cancelada').length },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <Shield className="w-7 h-7 text-blue-500"/>Garantias
          </h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-0.5">Gerencie garantias de serviços e produtos</p>
        </div>
        <button onClick={() => setShowModal(true)} className="btn-primary flex items-center gap-2">
          <Plus className="w-5 h-5"/>Nova Garantia
        </button>
      </div>

      {/* Alerta de garantias vencendo */}
      {qtdVencendo > 0 && (
        <div className="flex items-center gap-3 bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-xl p-4">
          <AlertTriangle className="w-5 h-5 text-orange-500 flex-shrink-0"/>
          <p className="text-sm text-orange-700 dark:text-orange-300">
            <span className="font-bold">{qtdVencendo} garantia(s)</span> vencendo nos próximos 30 dias — verifique com os clientes.
          </p>
        </div>
      )}

      {/* Cards */}
      <div className="grid grid-cols-3 gap-4">
        <div className="card bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800">
          <p className="text-sm text-green-700 dark:text-green-300">Ativas</p>
          <p className="text-3xl font-bold text-green-800 dark:text-green-200">{qtdAtivas}</p>
        </div>
        <div className="card bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-800">
          <p className="text-sm text-orange-700 dark:text-orange-300">Vencendo ≤30d</p>
          <p className="text-3xl font-bold text-orange-800 dark:text-orange-200">{qtdVencendo}</p>
        </div>
        <div className="card bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800">
          <p className="text-sm text-red-700 dark:text-red-300">Expiradas</p>
          <p className="text-3xl font-bold text-red-800 dark:text-red-200">{qtdExpiradas}</p>
        </div>
      </div>

      <div className="card space-y-4">
        {/* Tabs */}
        <div className="flex flex-wrap gap-2">
          {tabs.map(t => (
            <button key={t.id} onClick={() => setFilter(t.id)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
                filter === t.id ? 'bg-blue-600 text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
              }`}>
              {t.label} ({t.count})
            </button>
          ))}
        </div>

        {/* Busca */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"/>
          <input type="text" placeholder="Buscar por descrição, cliente ou número OS..." value={search}
            onChange={e => setSearch(e.target.value)} className="input-field pl-9 w-full"/>
        </div>

        {loading ? (
          <div className="text-center py-10"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto"/></div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-10 text-gray-400">
            <Shield className="w-12 h-12 mx-auto mb-2 opacity-30"/>
            <p>Nenhuma garantia encontrada</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-700 text-xs uppercase text-gray-500 dark:text-gray-300">
                <tr>
                  {['Cliente', 'OS', 'Tipo', 'Descrição', 'Início', 'Vencimento', 'Status', 'Ações'].map(h => (
                    <th key={h} className="px-4 py-3 text-left font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {filtered.map(w => {
                  const si = getStatusInfo(w);
                  const days = getDaysRemaining(w.data_fim);
                  const expiring = days > 0 && days <= 30 && !['cancelada','utilizada'].includes(w.status);
                  return (
                    <tr key={w.id} className={`hover:bg-gray-50 dark:hover:bg-gray-700/50 ${isExpirada(w) ? 'bg-red-50/30 dark:bg-red-900/10' : ''}`}>
                      <td className="px-4 py-3 text-sm text-gray-900 dark:text-gray-100">{w.cliente_nome || '-'}</td>
                      <td className="px-4 py-3 text-sm text-blue-600 font-medium">{w.numero_os || '-'}</td>
                      <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400 capitalize">{w.tipo}</td>
                      <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400 max-w-xs truncate">{w.descricao}</td>
                      <td className="px-4 py-3 text-sm text-gray-500">{fmtDate(w.data_inicio)}</td>
                      <td className="px-4 py-3 text-sm">
                        <span className={isExpirada(w) ? 'text-red-500 font-semibold' : expiring ? 'text-orange-500 font-semibold' : 'text-gray-700 dark:text-gray-300'}>
                          {fmtDate(w.data_fim)}
                        </span>
                        {!isExpirada(w) && !['cancelada','utilizada'].includes(w.status) && (
                          <div className={`text-xs ${days <= 7 ? 'text-red-500' : days <= 30 ? 'text-orange-500' : 'text-gray-400'}`}>
                            {days > 0 ? `${days}d restantes` : 'Vencida hoje'}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${si.cls}`}>{si.label}</span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-1">
                          {w.status !== 'utilizada' && w.status !== 'cancelada' && !isExpirada(w) && (
                            <button onClick={() => handleStatusChange(w.id, 'utilizada')}
                              className="p-1.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg" title="Marcar como utilizada">
                              <Check className="w-4 h-4"/>
                            </button>
                          )}
                          <button onClick={() => openEditModal(w)}
                            className="p-1.5 text-green-600 hover:bg-green-50 dark:hover:bg-green-900/30 rounded-lg" title="Editar">
                            <Edit2 className="w-4 h-4"/>
                          </button>
                          <button onClick={() => setDeleteTarget(w)}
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

      {/* Modal Nova/Editar */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-5">
              <h2 className="text-xl font-bold dark:text-gray-100">{editingWarranty ? 'Editar Garantia' : 'Nova Garantia'}</h2>
              <button onClick={closeModal}><X className="w-5 h-5 text-gray-500"/></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Cliente</label>
                <select value={formData.cliente_id} onChange={e => setFormData({...formData, cliente_id: e.target.value})} className="input-field">
                  <option value="">Selecione (opcional)</option>
                  {clients.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Ordem de Serviço</label>
                <select value={formData.ordem_servico_id} onChange={e => setFormData({...formData, ordem_servico_id: e.target.value})} className="input-field">
                  <option value="">Selecione (opcional)</option>
                  {serviceOrders.map(os => (
                    <option key={os.id} value={os.id}>{os.numero_os} - {os.equipamento || os.defeito_relatado?.substring(0,30)}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Tipo *</label>
                  <select required value={formData.tipo} onChange={e => setFormData({...formData, tipo: e.target.value})} className="input-field">
                    <option value="servico">Serviço</option>
                    <option value="produto">Produto</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Dias de Garantia *</label>
                  <input type="number" required min="1" value={formData.dias_garantia}
                    onChange={e => setFormData({...formData, dias_garantia: parseInt(e.target.value)})} className="input-field"/>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Data de Início</label>
                <input type="date" value={formData.data_inicio}
                  onChange={e => setFormData({...formData, data_inicio: e.target.value})} className="input-field"/>
                <p className="text-xs text-gray-400 mt-0.5">
                  Vencimento: {(() => {
                    try {
                      const d = new Date(formData.data_inicio + 'T00:00:00');
                      d.setDate(d.getDate() + (parseInt(formData.dias_garantia) || 0));
                      return d.toLocaleDateString('pt-BR');
                    } catch { return '-'; }
                  })()}
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Descrição *</label>
                <textarea required rows={3} value={formData.descricao}
                  onChange={e => setFormData({...formData, descricao: e.target.value})}
                  className="input-field resize-none w-full" placeholder="Descrição do serviço ou produto em garantia"/>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Observações</label>
                <textarea rows={2} value={formData.observacoes}
                  onChange={e => setFormData({...formData, observacoes: e.target.value})}
                  className="input-field resize-none w-full"/>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="submit" className="btn-primary flex-1">{editingWarranty ? 'Atualizar' : 'Criar Garantia'}</button>
                <button type="button" onClick={closeModal} className="btn-secondary flex-1">Cancelar</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Excluir */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center space-y-4">
            <Trash2 className="w-12 h-12 text-red-500 mx-auto"/>
            <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">Excluir Garantia?</h2>
            <p className="text-sm text-gray-500">{deleteTarget.descricao}</p>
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

export default WarrantiesList;
