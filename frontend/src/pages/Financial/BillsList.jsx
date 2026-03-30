import { useState, useEffect } from 'react';
import { Plus, Trash2, Edit2, Check, X, Search, Filter, Calendar, FileText, DollarSign } from 'lucide-react';
import api from '../../services/api';
import { toast } from 'react-toastify';

const BillsList = () => {
  const [bills, setBills] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingBill, setEditingBill] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [activeTab, setActiveTab] = useState('todas');
  const [filters, setFilters] = useState({
    status: '',
    data_inicio: '',
    data_fim: ''
  });
  const [formData, setFormData] = useState({
    fornecedor_id: '',
    descricao: '',
    valor: '',
    data_vencimento: '',
    categoria: '',
    forma_pagamento: '',
    observacoes: ''
  });

  useEffect(() => {
    fetchBills();
    fetchSuppliers();
  }, [filters]);

  const fetchBills = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.status) params.append('status', filters.status);
      if (filters.data_inicio) params.append('data_inicio', filters.data_inicio);
      if (filters.data_fim) params.append('data_fim', filters.data_fim);

      const response = await api.get(`/bills?${params.toString()}`);
      setBills(response.data);
    } catch (error) {
      console.error('Erro ao carregar contas:', error);
      toast.error('Erro ao carregar contas a pagar');
    } finally {
      setLoading(false);
    }
  };

  const fetchSuppliers = async () => {
    try {
      const response = await api.get('/suppliers');
      setSuppliers(Array.isArray(response.data) ? response.data : response.data.fornecedores || []);
    } catch (error) {
      console.error('Erro ao carregar fornecedores:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingBill) {
        await api.put(`/bills/${editingBill.id}`, formData);
        toast.success('Conta atualizada com sucesso!');
      } else {
        await api.post('/bills', formData);
        toast.success('Conta criada com sucesso!');
      }
      fetchBills();
      closeModal();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Erro ao salvar conta');
    }
  };

  const handlePayBill = async (id) => {
    try {
      await api.put(`/bills/${id}/pay`, {
        data_pagamento: new Date().toISOString().split('T')[0]
      });
      toast.success('Conta marcada como paga!');
      fetchBills();
    } catch (error) {
      toast.error('Erro ao marcar conta como paga');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/bills/${id}`);
      toast.success('Conta excluída com sucesso!');
      setDeleteTarget(null);
      fetchBills();
    } catch (error) {
      toast.error('Erro ao excluir conta');
    }
  };

  const openEditModal = (bill) => {
    setEditingBill(bill);
    setFormData({
      fornecedor_id: bill.fornecedor_id || '',
      descricao: bill.descricao,
      valor: bill.valor,
      data_vencimento: bill.data_vencimento,
      categoria: bill.categoria || '',
      forma_pagamento: bill.forma_pagamento || '',
      observacoes: bill.observacoes || ''
    });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingBill(null);
    setFormData({
      fornecedor_id: '',
      descricao: '',
      valor: '',
      data_vencimento: '',
      categoria: '',
      forma_pagamento: '',
      observacoes: ''
    });
  };

  const filteredBills = bills.filter(bill => {
    if (activeTab === 'pendentes') return bill.status === 'pendente';
    if (activeTab === 'vencidas') {
      const hoje = new Date().toISOString().split('T')[0];
      return bill.status === 'pendente' && bill.data_vencimento < hoje;
    }
    if (activeTab === 'pagas') return bill.status === 'pago';
    return true;
  });

  const tabs = [
    { id: 'todas', label: 'Todas', count: bills.length },
    { id: 'pendentes', label: 'Pendentes', count: bills.filter(b => b.status === 'pendente').length },
    { id: 'vencidas', label: 'Vencidas', count: bills.filter(b => b.status === 'pendente' && b.data_vencimento < new Date().toISOString().split('T')[0]).length },
    { id: 'pagas', label: 'Pagas', count: bills.filter(b => b.status === 'pago').length }
  ];

  const categorias = ['Aluguel', 'Energia', 'Água', 'Internet', 'Telefone', 'Fornecedor', 'Impostos', 'Salários', 'Outros'];

  const totalPendente = bills.filter(b => b.status === 'pendente').reduce((sum, b) => sum + Number(b.valor), 0);
  const totalVencido = bills.filter(b => b.status === 'pendente' && b.data_vencimento < new Date().toISOString().split('T')[0]).reduce((sum, b) => sum + Number(b.valor), 0);

  const getStatusColor = (bill) => {
    const hoje = new Date().toISOString().split('T')[0];
    if (bill.status === 'pago') return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400';
    if (bill.data_vencimento < hoje) return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400';
    return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400';
  };

  const getStatusLabel = (bill) => {
    const hoje = new Date().toISOString().split('T')[0];
    if (bill.status === 'pago') return 'Pago';
    if (bill.data_vencimento < hoje) return 'Vencida';
    return 'Pendente';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Contas a Pagar</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Gerencie suas contas e despesas</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="btn-primary flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          Nova Conta
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-yellow-100 dark:bg-yellow-800 rounded-xl">
              <DollarSign className="w-6 h-6 text-yellow-600 dark:text-yellow-400" />
            </div>
            <div>
              <p className="text-sm text-yellow-700 dark:text-yellow-300">Total Pendente</p>
              <p className="text-2xl font-bold text-yellow-800 dark:text-yellow-200">
                R$ {totalPendente.toFixed(2)}
              </p>
            </div>
          </div>
        </div>
        <div className="card bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-red-100 dark:bg-red-800 rounded-xl">
              <Calendar className="w-6 h-6 text-red-600 dark:text-red-400" />
            </div>
            <div>
              <p className="text-sm text-red-700 dark:text-red-300">Total Vencido</p>
              <p className="text-2xl font-bold text-red-800 dark:text-red-200">
                R$ {totalVencido.toFixed(2)}
              </p>
            </div>
          </div>
        </div>
        <div className="card bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-green-100 dark:bg-green-800 rounded-xl">
              <Check className="w-6 h-6 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <p className="text-sm text-green-700 dark:text-green-300">Pagas Este Mês</p>
              <p className="text-2xl font-bold text-green-800 dark:text-green-200">
                {bills.filter(b => {
                  if (b.status !== 'pago' || !b.data_pagamento) return false;
                  const d = new Date(b.data_pagamento);
                  const n = new Date();
                  return d.getMonth() === n.getMonth() && d.getFullYear() === n.getFullYear();
                }).length}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="flex flex-wrap gap-2 mb-4">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                activeTab === tab.id
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
              }`}
            >
              {tab.label} ({tab.count})
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-4 mb-4">
          <div className="flex-1 min-w-[200px]">
            <input
              type="date"
              placeholder="Data início"
              value={filters.data_inicio}
              onChange={(e) => setFilters({ ...filters, data_inicio: e.target.value })}
              className="input-field"
            />
          </div>
          <div className="flex-1 min-w-[200px]">
            <input
              type="date"
              placeholder="Data fim"
              value={filters.data_fim}
              onChange={(e) => setFilters({ ...filters, data_fim: e.target.value })}
              className="input-field"
            />
          </div>
          {(filters.data_inicio || filters.data_fim) && (
            <button
              onClick={() => setFilters({ status: '', data_inicio: '', data_fim: '' })}
              className="btn-secondary"
            >
              Limpar
            </button>
          )}
        </div>

        {loading ? (
          <div className="text-center py-8">Carregando...</div>
        ) : filteredBills.length === 0 ? (
          <div className="text-center py-8 text-gray-500 dark:text-gray-400">
            <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
            Nenhuma conta encontrada
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-800">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-700 dark:text-gray-300">Descrição</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-700 dark:text-gray-300">Fornecedor</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-700 dark:text-gray-300">Categoria</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-700 dark:text-gray-300">Vencimento</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-700 dark:text-gray-300">Valor</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-700 dark:text-gray-300">Status</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-700 dark:text-gray-300">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {filteredBills.map((bill) => (
                  <tr key={bill.id} className="hover:bg-gray-50 dark:hover:bg-gray-800">
                    <td className="px-4 py-3 text-sm text-gray-900 dark:text-gray-100">{bill.descricao}</td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">{bill.fornecedor_nome || '-'}</td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">{bill.categoria || '-'}</td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                      {new Date(bill.data_vencimento + 'T00:00:00').toLocaleDateString('pt-BR')}
                    </td>
                    <td className="px-4 py-3 text-sm font-medium text-gray-900 dark:text-gray-100">
                      R$ {Number(bill.valor).toFixed(2)}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(bill)}`}>
                        {getStatusLabel(bill)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        {bill.status === 'pendente' && (
                          <button
                            onClick={() => handlePayBill(bill.id)}
                            className="p-1 text-green-600 hover:bg-green-50 dark:hover:bg-green-900/30 rounded"
                            title="Marcar como paga"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          onClick={() => openEditModal(bill)}
                          className="p-1 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded"
                          title="Editar"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(bill)}
                          className="p-1 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded"
                          title="Excluir"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold dark:text-gray-100">
                {editingBill ? 'Editar Conta' : 'Nova Conta a Pagar'}
              </h2>
              <button onClick={closeModal} className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Descrição *
                </label>
                <input
                  type="text"
                  required
                  value={formData.descricao}
                  onChange={(e) => setFormData({ ...formData, descricao: e.target.value })}
                  className="input-field"
                  placeholder="Descrição da conta"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Valor *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={formData.valor}
                    onChange={(e) => setFormData({ ...formData, valor: e.target.value })}
                    className="input-field"
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Data Vencimento *
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.data_vencimento}
                    onChange={(e) => setFormData({ ...formData, data_vencimento: e.target.value })}
                    className="input-field"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Fornecedor
                </label>
                <select
                  value={formData.fornecedor_id}
                  onChange={(e) => setFormData({ ...formData, fornecedor_id: e.target.value })}
                  className="input-field"
                >
                  <option value="">Selecione (opcional)</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>{s.nome}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Categoria
                </label>
                <select
                  value={formData.categoria}
                  onChange={(e) => setFormData({ ...formData, categoria: e.target.value })}
                  className="input-field"
                >
                  <option value="">Selecione uma categoria</option>
                  {categorias.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Observações
                </label>
                <textarea
                  value={formData.observacoes}
                  onChange={(e) => setFormData({ ...formData, observacoes: e.target.value })}
                  className="input-field resize-none"
                  rows={3}
                  placeholder="Observações adicionais..."
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button type="submit" className="btn-primary flex-1">
                  {editingBill ? 'Atualizar' : 'Criar Conta'}
                </button>
                <button type="button" onClick={closeModal} className="btn-secondary flex-1">
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Confirmar Exclusão */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center space-y-4">
            <Trash2 className="w-12 h-12 text-red-500 mx-auto"/>
            <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">Excluir Conta?</h2>
            <p className="text-sm text-gray-500">{deleteTarget.descricao} — R$ {Number(deleteTarget.valor).toFixed(2)}</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteTarget(null)}
                className="flex-1 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 text-sm font-semibold">Cancelar</button>
              <button onClick={() => handleDelete(deleteTarget.id)}
                className="flex-1 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 text-white text-sm font-semibold">Excluir</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BillsList;
