import { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, X, Award, Gift, Percent, Package } from 'lucide-react';
import api from '../../services/api';
import { toast } from 'react-toastify';

const LoyaltyRewards = () => {
  const [rewards, setRewards] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingReward, setEditingReward] = useState(null);
  const [formData, setFormData] = useState({
    nome: '',
    descricao: '',
    pontos_necessarios: 100,
    tipo: 'desconto_percentual',
    valor_desconto: 10,
    produto_id: ''
  });

  useEffect(() => {
    fetchRewards();
    fetchProducts();
  }, []);

  const fetchRewards = async () => {
    try {
      const response = await api.get('/loyalty/rewards');
      setRewards(response.data);
    } catch (error) {
      console.error('Erro ao carregar prêmios:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchProducts = async () => {
    try {
      const response = await api.get('/stock?limit=1000');
      setProducts(response.data.produtos || response.data || []);
    } catch (error) {
      console.error('Erro ao carregar produtos:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingReward) {
        await api.put(`/loyalty/rewards/${editingReward.id}`, formData);
        toast.success('Prêmio atualizado!');
      } else {
        await api.post('/loyalty/rewards', formData);
        toast.success('Prêmio criado!');
      }
      fetchRewards();
      closeModal();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Erro ao salvar prêmio');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Deseja excluir este prêmio?')) return;
    try {
      await api.delete(`/loyalty/rewards/${id}`);
      toast.success('Prêmio excluído!');
      fetchRewards();
    } catch (error) {
      toast.error('Erro ao excluir prêmio');
    }
  };

  const handleToggleActive = async (reward) => {
    try {
      await api.put(`/loyalty/rewards/${reward.id}`, { ativo: reward.ativo ? 0 : 1 });
      toast.success('Status atualizado!');
      fetchRewards();
    } catch (error) {
      toast.error('Erro ao atualizar status');
    }
  };

  const openEditModal = (reward) => {
    setEditingReward(reward);
    setFormData({
      nome: reward.nome,
      descricao: reward.descricao || '',
      pontos_necessarios: reward.pontos_necessarios,
      tipo: reward.tipo,
      valor_desconto: reward.valor_desconto || 0,
      produto_id: reward.produto_id || ''
    });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingReward(null);
    setFormData({
      nome: '',
      descricao: '',
      pontos_necessarios: 100,
      tipo: 'desconto_percentual',
      valor_desconto: 10,
      produto_id: ''
    });
  };

  const tipoLabels = {
    desconto_percentual: { label: 'Desconto %', icon: Percent, color: 'text-green-600' },
    desconto_fixo: { label: 'Desconto R$', icon: Gift, color: 'text-blue-600' },
    produto: { label: 'Produto Grátis', icon: Package, color: 'text-purple-600' },
    servico: { label: 'Serviço Grátis', icon: Award, color: 'text-orange-600' }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Prêmios de Fidelidade</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Configure os prêmios disponíveis para resgate</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="btn-primary flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          Novo Prêmio
        </button>
      </div>

      {loading ? (
        <div className="text-center py-8">Carregando...</div>
      ) : rewards.length === 0 ? (
        <div className="card text-center py-12">
          <Award className="w-12 h-12 mx-auto mb-4 text-gray-400" />
          <p className="text-gray-500 dark:text-gray-400">Nenhum prêmio cadastrado</p>
          <button
            onClick={() => setShowModal(true)}
            className="btn-primary mt-4"
          >
            Criar primeiro prêmio
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {rewards.map((reward) => {
            const tipo = tipoLabels[reward.tipo] || tipoLabels.desconto_percentual;
            return (
              <div key={reward.id} className={`card relative ${reward.ativo === 0 ? 'opacity-60' : ''}`}>
                <div className="absolute top-3 right-3 flex gap-2">
                  <button
                    onClick={() => openEditModal(reward)}
                    className="p-1 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(reward.id)}
                    className="p-1 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-start gap-3">
                  <div className={`p-3 bg-gray-100 dark:bg-gray-700 rounded-xl ${tipo.color}`}>
                    <tipo.icon className="w-6 h-6" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold dark:text-gray-100">{reward.nome}</h3>
                    {reward.descricao && (
                      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{reward.descricao}</p>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl font-bold text-primary-600">{reward.pontos_necessarios}</span>
                    <span className="text-sm text-gray-500">pontos</span>
                  </div>
                  <span className={`px-2 py-1 text-xs font-medium rounded-full ${tipo.color} bg-opacity-10`}>
                    {tipo.label}
                    {reward.tipo === 'desconto_percentual' && ` (${reward.valor_desconto}%)`}
                    {reward.tipo === 'desconto_fixo' && ` (R$ ${reward.valor_desconto})`}
                  </span>
                </div>

                <div className="mt-4 pt-4 border-t dark:border-gray-700">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={reward.ativo === 1}
                      onChange={() => handleToggleActive(reward)}
                      className="w-4 h-4 rounded border-gray-300"
                    />
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                      {reward.ativo === 1 ? 'Ativo' : 'Desativado'}
                    </span>
                  </label>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold dark:text-gray-100">
                {editingReward ? 'Editar Prêmio' : 'Novo Prêmio'}
              </h2>
              <button onClick={closeModal} className="text-gray-500 hover:text-gray-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Nome do Prêmio *
                </label>
                <input
                  type="text"
                  required
                  value={formData.nome}
                  onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                  className="input-field"
                  placeholder="Ex: 10% de desconto"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Descrição
                </label>
                <textarea
                  value={formData.descricao}
                  onChange={(e) => setFormData({ ...formData, descricao: e.target.value })}
                  className="input-field resize-none"
                  rows={2}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Pontos Necessários *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={formData.pontos_necessarios}
                    onChange={(e) => setFormData({ ...formData, pontos_necessarios: parseInt(e.target.value) })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Tipo *
                  </label>
                  <select
                    required
                    value={formData.tipo}
                    onChange={(e) => setFormData({ ...formData, tipo: e.target.value })}
                    className="input-field"
                  >
                    <option value="desconto_percentual">Desconto Percentual</option>
                    <option value="desconto_fixo">Desconto Fixo (R$)</option>
                    <option value="produto">Produto Grátis</option>
                    <option value="servico">Serviço Grátis</option>
                  </select>
                </div>
              </div>

              {(formData.tipo === 'desconto_percentual' || formData.tipo === 'desconto_fixo') && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Valor do Desconto {formData.tipo === 'desconto_percentual' ? '(%)' : '(R$)'}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step={formData.tipo === 'desconto_fixo' ? '0.01' : '1'}
                    value={formData.valor_desconto}
                    onChange={(e) => setFormData({ ...formData, valor_desconto: parseFloat(e.target.value) })}
                    className="input-field"
                  />
                </div>
              )}

              {formData.tipo === 'produto' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Produto
                  </label>
                  <select
                    value={formData.produto_id}
                    onChange={(e) => setFormData({ ...formData, produto_id: e.target.value })}
                    className="input-field"
                  >
                    <option value="">Selecione um produto</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>{p.produto}</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex gap-3 pt-4">
                <button type="submit" className="btn-primary flex-1">
                  {editingReward ? 'Atualizar' : 'Criar Prêmio'}
                </button>
                <button type="button" onClick={closeModal} className="btn-secondary flex-1">
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default LoyaltyRewards;
