import { useState, useEffect, useCallback } from 'react';
import { Plus, Search, Edit, Trash2, Mail, Phone, User, TrendingUp, ShoppingBag, Eye, AlertTriangle, MapPin, Loader2, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { toast } from 'react-toastify';
import useCep from '../../hooks/useCep';

const ClientsList = () => {
  const [clients, setClients] = useState([]);
  const [filteredClients, setFilteredClients] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingClient, setEditingClient] = useState(null);
  const [selectedClient, setSelectedClient] = useState(null);
  const navigate = useNavigate();
  const [confirmDelete, setConfirmDelete] = useState(null); // { id, nome }

  const [formData, setFormData] = useState({
    nome: '',
    email: '',
    telefone: '',
    cpf: '',
    endereco: '',
    numero: '',
    complemento: '',
    bairro: '',
    cidade: '',
    estado: '',
    cep: '',
    data_nascimento: '',
    observacoes: ''
  });

  // Hook de busca automática por CEP
  const onCepSuccess = useCallback((addr) => {
    setFormData(f => ({ ...f, endereco: addr.endereco, bairro: addr.bairro, cidade: addr.cidade, estado: addr.estado }));
    toast.success('Endereço preenchido automaticamente!');
  }, []);
  const { buscandoCep, cepErro, buscarCep } = useCep(onCepSuccess);

  useEffect(() => {
    fetchClients();
  }, []);

  useEffect(() => {
    const filtered = clients.filter(client =>
      client.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
      client.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      client.telefone?.includes(searchTerm) ||
      client.cpf?.includes(searchTerm)
    );
    setFilteredClients(filtered);
  }, [searchTerm, clients]);

  const fetchClients = async () => {
    try {
      const response = await api.get('/clients');
      const clientsData = response.data.clientes || response.data;
      setClients(clientsData);
      setFilteredClients(clientsData);
    } catch (error) {
      console.error('Erro ao carregar clientes:', error);
      toast.error('Erro ao carregar clientes');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingClient) {
        await api.put(`/clients/${editingClient.id}`, formData);
        toast.success('Cliente atualizado com sucesso');
      } else {
        await api.post('/clients', formData);
        toast.success('Cliente cadastrado com sucesso');
      }
      setShowModal(false);
      setEditingClient(null);
      resetForm();
      fetchClients();
    } catch (error) {
      console.error('Erro ao salvar cliente:', error);
      console.error('Resposta do servidor:', error.response?.data);

      // Extrai mensagem de erro real do backend (Joi retorna { error, details: [...] })
      const responseData = error.response?.data;
      let mensagem = 'Erro desconhecido';

      if (responseData?.details && responseData.details.length > 0) {
        // Erros de validação do Joi: mostrar o primeiro campo com erro
        mensagem = responseData.details.map(d => d.message).join('; ');
      } else if (responseData?.error) {
        mensagem = responseData.error;
      } else if (responseData?.message) {
        mensagem = responseData.message;
      } else if (error.message) {
        mensagem = error.message;
      }

      toast.error(`Erro ao cadastrar cliente: ${mensagem}`);
    }
  };


  const resetForm = () => {
    setFormData({
      nome: '',
      email: '',
      telefone: '',
      cpf: '',
      endereco: '',
      cidade: '',
      estado: '',
      cep: '',
      data_nascimento: '',
      observacoes: ''
    });
  };

  const handleEdit = (client) => {
    setEditingClient(client);
    setFormData({
      nome: client.nome,
      email: client.email || '',
      telefone: client.telefone || '',
      cpf: client.cpf || '',
      endereco: client.endereco || '',
      cidade: client.cidade || '',
      estado: client.estado || '',
      cep: client.cep || '',
      data_nascimento: client.data_nascimento || '',
      observacoes: client.observacoes || ''
    });
    setShowModal(true);
  };

  const handleDelete = (id, nome) => {
    setConfirmDelete({ id, nome });
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    try {
      await api.delete(`/clients/${confirmDelete.id}`);
      toast.success('Cliente removido com sucesso');
      setConfirmDelete(null);
      fetchClients();
    } catch (error) {
      console.error('Erro ao deletar cliente:', error);
      toast.error(error.response?.data?.error || 'Erro ao remover cliente');
      setConfirmDelete(null);
    }
  };

  const openWhatsApp = (client) => {
    const tel = client.telefone ? '55' + client.telefone.replace(/\D/g, '') : null;
    const nome = client.nome.split(' ')[0];
    if (!tel) { toast.warn('Cliente sem telefone cadastrado'); return; }
    const msg = encodeURIComponent(`Olá ${nome}! 👋 Tudo bem? Entramos em contato da nossa assistência técnica. Como podemos te ajudar?`);
    window.open(`https://wa.me/${tel}?text=${msg}`, '_blank');
  };

  const viewClientDetails = async (client) => {
    try {
      const response = await api.get(`/clients/${client.id}`);
      setSelectedClient(response.data);
    } catch (error) {
      console.error('Erro ao carregar detalhes:', error);
      toast.error('Erro ao carregar detalhes do cliente');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Meus Clientes</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Gerencie seus clientes</p>
        </div>
        <button
          onClick={() => {
            setEditingClient(null);
            resetForm();
            setShowModal(true);
          }}
          className="btn-primary flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          Novo Cliente
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="card">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center">
              <User className="w-6 h-6 text-primary-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">Total de Clientes</p>
              <p className="text-2xl font-bold text-gray-900">{clients.length}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="card">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Buscar por nome, email, telefone ou CPF..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input-field pl-10"
          />
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700 border-b dark:border-gray-600">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Cliente
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Contato
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Localização
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Cadastro
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Ações
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {filteredClients.map((client) => (
                <tr key={client.id} className="hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer" onClick={() => viewClientDetails(client)}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-primary-100 dark:bg-primary-900 rounded-full flex items-center justify-center">
                        <User className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                      </div>
                      <div>
                        <div className="text-sm font-medium text-gray-900 dark:text-gray-100">{client.nome}</div>
                        {client.cpf && <div className="text-sm text-gray-500 dark:text-gray-400">CPF: {client.cpf}</div>}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="space-y-1">
                      {client.email && (
                        <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                          <Mail className="w-4 h-4" />
                          {client.email}
                        </div>
                      )}
                      {client.telefone && (
                        <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                          <Phone className="w-4 h-4" />
                          {client.telefone}
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                    {client.cidade && client.estado ? `${client.cidade} - ${client.estado}` : 'Não informado'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                    {new Date(client.created_at).toLocaleDateString('pt-BR')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-1">
                      {/* 👁️ Visualizar */}
                      <button onClick={(e) => { e.stopPropagation(); viewClientDetails(client); }} title="Ver detalhes"
                        className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors">
                        <Eye className="w-4 h-4" />
                      </button>
                      {/* 📲 WhatsApp Logo Oficial */}
                      <button
                        onClick={(e) => { e.stopPropagation(); openWhatsApp(client); }}
                        title={client.telefone ? `WhatsApp: ${client.telefone}` : 'Sem telefone'}
                        className={`p-1.5 rounded-lg transition-colors ${
                          client.telefone
                            ? 'hover:bg-green-50 dark:hover:bg-green-900/30'
                            : 'opacity-30 cursor-not-allowed'
                        }`}>
                        <svg viewBox="0 0 24 24" className="w-4 h-4" fill={client.telefone ? '#25D366' : '#9ca3af'}>
                          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
                          <path d="M12 0C5.373 0 0 5.373 0 12c0 2.127.558 4.122 1.532 5.853L.054 23.453a.75.75 0 0 0 .916.916l5.623-1.475A11.94 11.94 0 0 0 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.75a9.72 9.72 0 0 1-4.952-1.353l-.353-.21-3.668.962.98-3.582-.228-.37A9.718 9.718 0 0 1 2.25 12C2.25 6.615 6.615 2.25 12 2.25S21.75 6.615 21.75 12 17.385 21.75 12 21.75z"/>
                        </svg>
                      </button>
                      {/* ✏️ Editar */}
                      <button onClick={(e) => { e.stopPropagation(); handleEdit(client); }} title="Editar cliente"
                        className="p-1.5 rounded-lg text-gray-400 hover:text-yellow-600 hover:bg-yellow-50 dark:hover:bg-yellow-900/30 transition-colors">
                        <Edit className="w-4 h-4" />
                      </button>
                      {/* 🗑️ Excluir */}
                      <button onClick={(e) => { e.stopPropagation(); handleDelete(client.id, client.nome); }} title="Excluir cliente"
                        className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {filteredClients.length === 0 && (
        <div className="card text-center py-12">
          <User className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-500">Nenhum cliente encontrado</p>
        </div>
      )}

      {/* Modal de Cadastro/Edição */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white dark:bg-gray-800 rounded-lg max-w-2xl w-full p-6 my-8">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-6">
              {editingClient ? 'Editar Cliente' : 'Novo Cliente'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                {/* 1º — Nome (obrigatório) */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Nome Completo <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="name"
                    required
                    value={formData.nome}
                    onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                    className="input-field"
                    placeholder="João Silva"
                  />
                </div>

                {/* 2º — CPF (obrigatório) */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    CPF <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.cpf}
                    onChange={(e) => setFormData({ ...formData, cpf: e.target.value })}
                    className="input-field"
                    placeholder="000.000.000-00"
                  />
                </div>

                {/* 3º — Telefone (obrigatório) */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Telefone <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={formData.telefone}
                    onChange={(e) => setFormData({ ...formData, telefone: e.target.value })}
                    className="input-field"
                    placeholder="(84) 99999-9999"
                  />
                </div>

                {/* 4º — Email */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Email
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="input-field"
                    placeholder="joao@email.com"
                  />
                </div>



                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Data de Nascimento
                  </label>
                  <input
                    type="date"
                    value={formData.data_nascimento}
                    onChange={(e) => setFormData({ ...formData, data_nascimento: e.target.value })}
                    className="input-field"
                  />
                </div>

                {/* ─── Bloco de endereço com CEP primeiro ─── */}
                <div className="md:col-span-2">
                  <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-4 space-y-3">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-blue-600" />
                      <span className="text-sm font-semibold text-blue-700 dark:text-blue-400">Endereço — digite o CEP para preencher automaticamente</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {/* CEP */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">CEP</label>
                        <div className="relative">
                          <input
                            type="text"
                            value={formData.cep}
                            onChange={(e) => {
                              setFormData({ ...formData, cep: e.target.value });
                              buscarCep(e.target.value);
                            }}
                            className={`input-field pr-9 ${cepErro ? 'border-red-400' : ''}`}
                            placeholder="00000-000"
                            maxLength={9}
                          />
                          {buscandoCep && <Loader2 className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-500 animate-spin" />}
                        </div>
                        {cepErro && <p className="text-xs text-red-500 mt-1">{cepErro}</p>}
                      </div>

                      {/* Cidade */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Cidade</label>
                        <input type="text" value={formData.cidade}
                          onChange={(e) => setFormData({ ...formData, cidade: e.target.value })}
                          className="input-field" placeholder="Natal" />
                      </div>

                      {/* Estado */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Estado (UF)</label>
                        <input type="text" value={formData.estado}
                          onChange={(e) => setFormData({ ...formData, estado: e.target.value })}
                          className="input-field" placeholder="RN" maxLength="2" />
                      </div>
                    </div>

                    {/* Logradouro + Número */}
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <div className="sm:col-span-3">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Logradouro</label>
                        <input type="text" value={formData.endereco}
                          onChange={(e) => setFormData({ ...formData, endereco: e.target.value })}
                          className="input-field" placeholder="Rua, Avenida..." />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Número</label>
                        <input type="text" value={formData.numero}
                          onChange={(e) => setFormData({ ...formData, numero: e.target.value })}
                          className="input-field" placeholder="Ex: 10" />
                      </div>
                    </div>

                    {/* Bairro + Complemento */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Bairro</label>
                        <input type="text" value={formData.bairro}
                          onChange={(e) => setFormData({ ...formData, bairro: e.target.value })}
                          className="input-field" placeholder="Bairro" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Complemento</label>
                        <input type="text" value={formData.complemento}
                          onChange={(e) => setFormData({ ...formData, complemento: e.target.value })}
                          className="input-field" placeholder="Próximo a..., Apto..." />
                      </div>
                    </div>

                  </div>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Observações
                  </label>
                  <textarea
                    value={formData.observacoes}
                    onChange={(e) => setFormData({ ...formData, observacoes: e.target.value })}
                    className="input-field"
                    rows="3"
                    placeholder="Observações sobre o cliente..."
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button type="submit" className="btn-primary flex-1">
                  {editingClient ? 'Atualizar' : 'Cadastrar'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    setEditingClient(null);
                    resetForm();
                  }}
                  className="btn-secondary flex-1"
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Visualizar Cliente */}
      {selectedClient && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
            {/* Header gradiente */}
            <div className="bg-gradient-to-br from-primary-600 to-primary-700 p-6 flex items-center gap-4">
              <div className="w-14 h-14 bg-white/20 rounded-xl flex items-center justify-center">
                <User className="w-7 h-7 text-white"/>
              </div>
              <div className="flex-1">
                <h2 className="text-xl font-bold text-white">{selectedClient.nome}</h2>
                {selectedClient.cpf && <p className="text-primary-200 text-sm">CPF: {selectedClient.cpf}</p>}
              </div>
              <button onClick={() => setSelectedClient(null)} className="text-white/70 hover:text-white">
                <X className="w-5 h-5"/>
              </button>
            </div>

            {/* Campos */}
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                {selectedClient.email && (
                  <div>
                    <p className="text-xs text-gray-400 mb-0.5">Email</p>
                    <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{selectedClient.email}</p>
                  </div>
                )}
                {selectedClient.telefone && (
                  <div>
                    <p className="text-xs text-gray-400 mb-0.5">Telefone</p>
                    <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{selectedClient.telefone}</p>
                  </div>
                )}
                {selectedClient.data_nascimento && (
                  <div>
                    <p className="text-xs text-gray-400 mb-0.5">Nascimento</p>
                    <p className="text-sm font-medium text-gray-800 dark:text-gray-200">
                      {new Date(selectedClient.data_nascimento).toLocaleDateString('pt-BR')}
                    </p>
                  </div>
                )}
                {selectedClient.cidade && (
                  <div>
                    <p className="text-xs text-gray-400 mb-0.5">Localização</p>
                    <p className="text-sm font-medium text-gray-800 dark:text-gray-200">
                      {selectedClient.cidade}{selectedClient.estado ? ` - ${selectedClient.estado}` : ''}
                    </p>
                  </div>
                )}
                {selectedClient.cep && (
                  <div>
                    <p className="text-xs text-gray-400 mb-0.5">CEP</p>
                    <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{selectedClient.cep}</p>
                  </div>
                )}
                {selectedClient.created_at && (
                  <div>
                    <p className="text-xs text-gray-400 mb-0.5">Cadastrado em</p>
                    <p className="text-sm font-medium text-gray-800 dark:text-gray-200">
                      {new Date(selectedClient.created_at).toLocaleDateString('pt-BR')}
                    </p>
                  </div>
                )}
              </div>
              {selectedClient.endereco && (
                <div>
                  <p className="text-xs text-gray-400 mb-0.5">Endereço</p>
                  <p className="text-sm text-gray-700 dark:text-gray-300">{selectedClient.endereco}</p>
                </div>
              )}
              {selectedClient.observacoes && (
                <div className="bg-gray-50 dark:bg-gray-700/40 rounded-lg p-3">
                  <p className="text-xs text-gray-400 mb-0.5">Observações</p>
                  <p className="text-sm text-gray-700 dark:text-gray-300">{selectedClient.observacoes}</p>
                </div>
              )}
              {/* Histórico de vendas */}
              {selectedClient.historico_vendas && selectedClient.historico_vendas.length > 0 && (
                <div>
                  <p className="text-xs text-gray-400 mb-2">Histórico de Compras</p>
                  <div className="space-y-1.5 max-h-32 overflow-y-auto">
                    {selectedClient.historico_vendas.map((v) => (
                      <div key={v.id} className="flex justify-between items-center px-3 py-2 bg-gray-50 dark:bg-gray-700/40 rounded-lg text-sm">
                        <span className="text-gray-500 dark:text-gray-400">Venda #{v.id} — {new Date(v.data_venda).toLocaleDateString('pt-BR')}</span>
                        <span className="font-semibold text-primary-600 dark:text-primary-400">R$ {parseFloat(v.valor_total).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Botões */}
            <div className="p-4 border-t dark:border-gray-700 flex gap-3">
              <button onClick={() => { setSelectedClient(null); openWhatsApp(selectedClient); }}
                disabled={!selectedClient.telefone}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-semibold text-sm bg-green-500 hover:bg-green-600 text-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
                <svg viewBox="0 0 24 24" className="w-4 h-4" fill="white">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
                  <path d="M12 0C5.373 0 0 5.373 0 12c0 2.127.558 4.122 1.532 5.853L.054 23.453a.75.75 0 0 0 .916.916l5.623-1.475A11.94 11.94 0 0 0 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.75a9.72 9.72 0 0 1-4.952-1.353l-.353-.21-3.668.962.98-3.582-.228-.37A9.718 9.718 0 0 1 2.25 12C2.25 6.615 6.615 2.25 12 2.25S21.75 6.615 21.75 12 17.385 21.75 12 21.75z"/>
                </svg>
                WhatsApp
              </button>
              <button onClick={() => { setSelectedClient(null); handleEdit(selectedClient); }}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-semibold text-sm border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                <Edit className="w-4 h-4"/> Editar
              </button>
              <button onClick={() => setSelectedClient(null)}
                className="px-4 py-2.5 rounded-xl font-semibold text-sm text-gray-400 hover:text-gray-600 transition-colors">
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Confirmação de Exclusão */}
      {confirmDelete && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">
            <div className="bg-red-50 dark:bg-red-900/20 p-6 flex flex-col items-center text-center">
              <div className="w-14 h-14 bg-red-100 dark:bg-red-900/40 rounded-full flex items-center justify-center mb-3">
                <AlertTriangle className="w-7 h-7 text-red-500" />
              </div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1">Excluir cliente?</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Você está prestes a excluir <strong className="text-gray-700 dark:text-gray-200">{confirmDelete.nome}</strong>.
                Esta ação não pode ser desfeita.
              </p>
            </div>
            <div className="p-4 flex gap-3">
              <button
                onClick={() => setConfirmDelete(null)}
                className="flex-1 border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 py-2.5 rounded-xl font-semibold text-sm hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                Cancelar
              </button>
              <button
                onClick={handleConfirmDelete}
                className="flex-1 bg-red-500 hover:bg-red-600 text-white py-2.5 rounded-xl font-semibold text-sm transition-colors flex items-center justify-center gap-2">
                <Trash2 className="w-4 h-4" /> Excluir
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ClientsList;
