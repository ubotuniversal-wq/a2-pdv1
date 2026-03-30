import { useState, useEffect } from 'react';
import { Search, Award, Star, Plus, Minus, History, X } from 'lucide-react';
import api from '../../services/api';
import { toast } from 'react-toastify';

const LoyaltyCustomers = () => {
  const [customers, setCustomers] = useState([]);
  const [rewards, setRewards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [showPointsModal, setShowPointsModal] = useState(false);
  const [showRedeemModal, setShowRedeemModal] = useState(false);
  const [pointsData, setPointsData] = useState({
    pontos: 0,
    tipo: 'ajuste',
    descricao: ''
  });

  useEffect(() => {
    fetchCustomers();
    fetchRewards();
  }, []);

  const fetchCustomers = async () => {
    try {
      const response = await api.get('/loyalty/customers');
      setCustomers(response.data);
    } catch (error) {
      console.error('Erro ao carregar clientes:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchRewards = async () => {
    try {
      const response = await api.get('/loyalty/rewards');
      setRewards(response.data.filter(r => r.ativo === 1));
    } catch (error) {
      console.error('Erro ao carregar prêmios:', error);
    }
  };

  const fetchCustomerDetails = async (id) => {
    try {
      const response = await api.get(`/loyalty/customers/${id}`);
      setSelectedCustomer(response.data);
    } catch (error) {
      toast.error('Erro ao carregar dados do cliente');
    }
  };

  const handleAddPoints = async () => {
    if (!selectedCustomer) return;
    try {
      await api.post(`/loyalty/customers/${selectedCustomer.id}/points`, pointsData);
      toast.success('Pontos atualizados!');
      fetchCustomers();
      fetchCustomerDetails(selectedCustomer.id);
      setShowPointsModal(false);
      setPointsData({ pontos: 0, tipo: 'ajuste', descricao: '' });
    } catch (error) {
      toast.error(error.response?.data?.error || 'Erro ao atualizar pontos');
    }
  };

  const handleRedeem = async (premioId) => {
    if (!selectedCustomer) return;
    try {
      await api.post(`/loyalty/customers/${selectedCustomer.id}/redeem`, { premio_id: premioId });
      toast.success('Prêmio resgatado com sucesso!');
      fetchCustomers();
      fetchCustomerDetails(selectedCustomer.id);
      setShowRedeemModal(false);
    } catch (error) {
      toast.error(error.response?.data?.error || 'Erro ao resgatar prêmio');
    }
  };

  const filteredCustomers = customers.filter(c =>
    c.nome?.toLowerCase().includes(search.toLowerCase()) ||
    c.email?.toLowerCase().includes(search.toLowerCase()) ||
    c.telefone?.includes(search)
  );

  const getNivelColor = (nivel) => {
    const colors = {
      bronze: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400',
      prata: 'bg-gray-200 text-gray-800 dark:bg-gray-600 dark:text-gray-200',
      ouro: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
      diamante: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400'
    };
    return colors[nivel] || colors.bronze;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Clientes Fidelidade</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">Gerencie os pontos dos seus clientes</p>
      </div>

      <div className="card">
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Buscar por nome, email ou telefone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field pl-10"
          />
        </div>

        {loading ? (
          <div className="text-center py-8">Carregando...</div>
        ) : filteredCustomers.length === 0 ? (
          <div className="text-center py-8 text-gray-500 dark:text-gray-400">
            <Award className="w-12 h-12 mx-auto mb-4 opacity-50" />
            Nenhum cliente encontrado
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-800">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-700 dark:text-gray-300">Cliente</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-700 dark:text-gray-300">Contato</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-700 dark:text-gray-300">Nível</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-700 dark:text-gray-300">Pontos</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-700 dark:text-gray-300">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {filteredCustomers.map((customer) => (
                  <tr key={customer.id} className="hover:bg-gray-50 dark:hover:bg-gray-800">
                    <td className="px-4 py-3 text-sm text-gray-900 dark:text-gray-100 font-medium">
                      {customer.nome}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                      {customer.telefone || customer.email || '-'}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium capitalize ${getNivelColor(customer.nivel)}`}>
                        <Star className="w-3 h-3 inline mr-1" />
                        {customer.nivel}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-lg font-bold text-primary-600">{customer.pontos_disponiveis}</div>
                      <div className="text-xs text-gray-500">de {customer.pontos_acumulados} acumulados</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            fetchCustomerDetails(customer.id);
                            setShowPointsModal(true);
                          }}
                          className="p-1 text-green-600 hover:bg-green-50 dark:hover:bg-green-900/30 rounded"
                          title="Adicionar pontos"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            fetchCustomerDetails(customer.id);
                            setShowRedeemModal(true);
                          }}
                          className="p-1 text-purple-600 hover:bg-purple-50 dark:hover:bg-purple-900/30 rounded"
                          title="Resgatar prêmio"
                        >
                          <Award className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => fetchCustomerDetails(customer.id)}
                          className="p-1 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded"
                          title="Ver histórico"
                        >
                          <History className="w-4 h-4" />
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

      {selectedCustomer && !showPointsModal && !showRedeemModal && (
        <div className="card">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold dark:text-gray-100">
              Histórico de {selectedCustomer.nome}
            </h2>
            <button onClick={() => setSelectedCustomer(null)} className="text-gray-500">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-4 mb-4">
            <div className="bg-green-50 dark:bg-green-900/20 p-3 rounded-lg text-center">
              <p className="text-2xl font-bold text-green-600">{selectedCustomer.pontos_acumulados}</p>
              <p className="text-xs text-green-700 dark:text-green-300">Acumulados</p>
            </div>
            <div className="bg-red-50 dark:bg-red-900/20 p-3 rounded-lg text-center">
              <p className="text-2xl font-bold text-red-600">{selectedCustomer.pontos_utilizados}</p>
              <p className="text-xs text-red-700 dark:text-red-300">Utilizados</p>
            </div>
            <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg text-center">
              <p className="text-2xl font-bold text-blue-600">{selectedCustomer.pontos_disponiveis}</p>
              <p className="text-xs text-blue-700 dark:text-blue-300">Disponíveis</p>
            </div>
          </div>

          {selectedCustomer.historico && selectedCustomer.historico.length > 0 ? (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {selectedCustomer.historico.map((h, i) => (
                <div key={i} className="flex justify-between items-center p-2 bg-gray-50 dark:bg-gray-800 rounded">
                  <div>
                    <p className="text-sm font-medium dark:text-gray-100">{h.descricao || h.tipo}</p>
                    <p className="text-xs text-gray-500">{new Date(h.created_at).toLocaleString('pt-BR')}</p>
                  </div>
                  <span className={`font-bold ${h.pontos >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {h.pontos >= 0 ? '+' : ''}{h.pontos}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center text-gray-500 py-4">Nenhum histórico</p>
          )}
        </div>
      )}

      {showPointsModal && selectedCustomer && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 max-w-md w-full">
            <h2 className="text-xl font-bold mb-4 dark:text-gray-100">
              Gerenciar Pontos - {selectedCustomer.nome}
            </h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Tipo
                </label>
                <select
                  value={pointsData.tipo}
                  onChange={(e) => setPointsData({ ...pointsData, tipo: e.target.value })}
                  className="input-field"
                >
                  <option value="ajuste">Ajuste (Adicionar)</option>
                  <option value="resgate">Resgate (Remover)</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Pontos
                </label>
                <input
                  type="number"
                  min="1"
                  value={pointsData.pontos}
                  onChange={(e) => setPointsData({ ...pointsData, pontos: parseInt(e.target.value) || 0 })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Descrição
                </label>
                <input
                  type="text"
                  value={pointsData.descricao}
                  onChange={(e) => setPointsData({ ...pointsData, descricao: e.target.value })}
                  className="input-field"
                  placeholder="Motivo do ajuste"
                />
              </div>
              <div className="flex gap-3 pt-4">
                <button onClick={handleAddPoints} className="btn-primary flex-1">
                  Confirmar
                </button>
                <button onClick={() => { setShowPointsModal(false); setSelectedCustomer(null); }} className="btn-secondary flex-1">
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showRedeemModal && selectedCustomer && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 max-w-md w-full">
            <h2 className="text-xl font-bold mb-2 dark:text-gray-100">
              Resgatar Prêmio - {selectedCustomer.nome}
            </h2>
            <p className="text-sm text-gray-500 mb-4">
              Pontos disponíveis: <span className="font-bold text-primary-600">{selectedCustomer.pontos_disponiveis}</span>
            </p>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {rewards.filter(r => r.pontos_necessarios <= selectedCustomer.pontos_disponiveis).length === 0 ? (
                <p className="text-center text-gray-500 py-4">Nenhum prêmio disponível com os pontos atuais</p>
              ) : (
                rewards.filter(r => r.pontos_necessarios <= selectedCustomer.pontos_disponiveis).map((r) => (
                  <button
                    key={r.id}
                    onClick={() => handleRedeem(r.id)}
                    className="w-full p-3 border dark:border-gray-700 rounded-lg text-left hover:bg-gray-50 dark:hover:bg-gray-700"
                  >
                    <div className="flex justify-between items-center">
                      <span className="font-medium dark:text-gray-100">{r.nome}</span>
                      <span className="text-primary-600 font-bold">{r.pontos_necessarios} pts</span>
                    </div>
                    {r.descricao && <p className="text-xs text-gray-500 mt-1">{r.descricao}</p>}
                  </button>
                ))
              )}
            </div>
            <button
              onClick={() => { setShowRedeemModal(false); setSelectedCustomer(null); }}
              className="btn-secondary w-full mt-4"
            >
              Fechar
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default LoyaltyCustomers;
