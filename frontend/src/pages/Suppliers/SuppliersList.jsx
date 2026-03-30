import { useState, useEffect, useCallback } from 'react';
import { Plus, Search, Edit, Trash2, Mail, Phone, Building2, MapPin, Eye, AlertTriangle, X, Loader2 } from 'lucide-react';
import api from '../../services/api';
import { toast } from 'react-toastify';
import useCep from '../../hooks/useCep';

const SuppliersList = () => {
  const [suppliers, setSuppliers]               = useState([]);
  const [filteredSuppliers, setFilteredSuppliers] = useState([]);
  const [searchTerm, setSearchTerm]             = useState('');
  const [loading, setLoading]                   = useState(true);
  const [showModal, setShowModal]               = useState(false);
  const [editingSupplier, setEditingSupplier]   = useState(null);
  const [selectedSupplier, setSelectedSupplier] = useState(null); // modal de visualização
  const [confirmDelete, setConfirmDelete]       = useState(null); // { id, nome }

  const [formData, setFormData] = useState({
    nome: '', cnpj: '', email: '', telefone: '',
    endereco: '', numero: '', complemento: '', bairro: '',
    cidade: '', estado: '', cep: '',
    contato_nome: '', contato_telefone: '', observacoes: ''
  });

  // Hook CEP automático
  const onCepSuccess = useCallback((addr) => {
    setFormData(f => ({ ...f, endereco: addr.endereco, bairro: addr.bairro, cidade: addr.cidade, estado: addr.estado }));
    toast.success('Endereço preenchido automaticamente!');
  }, []);
  const { buscandoCep, cepErro, buscarCep } = useCep(onCepSuccess);

  useEffect(() => { fetchSuppliers(); }, []);
  useEffect(() => {
    const t = searchTerm.toLowerCase();
    setFilteredSuppliers(suppliers.filter(s =>
      s.nome.toLowerCase().includes(t) ||
      s.cnpj?.includes(searchTerm) ||
      s.email?.toLowerCase().includes(t) ||
      s.cidade?.toLowerCase().includes(t)
    ));
  }, [searchTerm, suppliers]);

  const fetchSuppliers = async () => {
    try {
      const r = await api.get('/suppliers');
      const data = r.data || [];
      setSuppliers(data);
      setFilteredSuppliers(data);
    } catch { toast.error('Erro ao carregar fornecedores'); }
    finally { setLoading(false); }
  };

  const resetForm = () => setFormData({
    nome: '', cnpj: '', email: '', telefone: '',
    endereco: '', numero: '', complemento: '', bairro: '',
    cidade: '', estado: '', cep: '',
    contato_nome: '', contato_telefone: '', observacoes: ''
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingSupplier) {
        await api.put(`/suppliers/${editingSupplier.id}`, formData);
        toast.success('Fornecedor atualizado com sucesso');
      } else {
        await api.post('/suppliers', formData);
        toast.success('Fornecedor cadastrado com sucesso');
      }
      setShowModal(false); setEditingSupplier(null); resetForm(); fetchSuppliers();
    } catch (err) { toast.error(err.response?.data?.error || 'Erro ao salvar fornecedor'); }
  };

  const handleEdit = (s) => {
    setEditingSupplier(s);
    setFormData({
      nome: s.nome || '', cnpj: s.cnpj || '', email: s.email || '', telefone: s.telefone || '',
      endereco: s.endereco || '', numero: s.numero || '', complemento: s.complemento || '',
      bairro: s.bairro || '', cidade: s.cidade || '', estado: s.estado || '', cep: s.cep || '',
      contato_nome: s.contato_nome || '', contato_telefone: s.contato_telefone || '', observacoes: s.observacoes || ''
    });
    setShowModal(true);
  };

  const handleDeleteConfirm = async () => {
    if (!confirmDelete) return;
    try {
      await api.delete(`/suppliers/${confirmDelete.id}`);
      toast.success('Fornecedor removido com sucesso');
      setConfirmDelete(null);
      fetchSuppliers();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erro ao remover fornecedor');
      setConfirmDelete(null);
    }
  };

  const openWhatsApp = (s) => {
    const tel = s.telefone ? '55' + s.telefone.replace(/\D/g, '') : null;
    const nome = s.nome.split(' ')[0];
    if (!tel) { toast.warn('Fornecedor sem telefone cadastrado'); return; }
    const msg = encodeURIComponent(`Olá ${nome}! 👋 Entramos em contato da nossa assistência técnica A2 Tech.`);
    window.open(`https://wa.me/${tel}?text=${msg}`, '_blank');
  };

  if (loading) return (
    <div className="flex items-center justify-center h-96">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"/>
    </div>
  );

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Fornecedores</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Gerencie seus fornecedores</p>
        </div>
        <button onClick={() => { setEditingSupplier(null); resetForm(); setShowModal(true); }}
          className="btn-primary flex items-center gap-2">
          <Plus className="w-5 h-5"/>Novo Fornecedor
        </button>
      </div>

      {/* Stat */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm p-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-primary-100 dark:bg-primary-900/30 rounded-lg flex items-center justify-center">
              <Building2 className="w-6 h-6 text-primary-600 dark:text-primary-400"/>
            </div>
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Total de Fornecedores</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{suppliers.length}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Busca */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5"/>
          <input type="text" placeholder="Buscar por nome, CNPJ, email ou cidade..."
            value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
            className="input-field pl-10"/>
        </div>
      </div>

      {/* Tabela */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-900/50 border-b border-gray-100 dark:border-gray-700">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Fornecedor</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Contato</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Localização</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Responsável</th>
                <th className="px-6 py-3 text-right text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-gray-700">
              {filteredSuppliers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center">
                    <Building2 className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-3"/>
                    <p className="text-gray-500 dark:text-gray-400 mb-3">Nenhum fornecedor encontrado</p>
                    <button onClick={() => { setEditingSupplier(null); resetForm(); setShowModal(true); }}
                      className="btn-primary text-sm">Cadastrar Fornecedor</button>
                  </td>
                </tr>
              ) : filteredSuppliers.map(s => (
                <tr key={s.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors cursor-pointer"
                  onClick={() => setSelectedSupplier(s)}>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center flex-shrink-0">
                        <Building2 className="w-5 h-5 text-primary-600 dark:text-primary-400"/>
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">{s.nome}</div>
                        {s.cnpj && <div className="text-xs text-gray-400">CNPJ: {s.cnpj}</div>}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="space-y-1">
                      {s.email && (
                        <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                          <Mail className="w-3.5 h-3.5"/>{s.email}
                        </div>
                      )}
                      {s.telefone && (
                        <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                          <Phone className="w-3.5 h-3.5"/>{s.telefone}
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5"/>
                      {s.cidade && s.estado ? `${s.cidade} - ${s.estado}` : 'Não informado'}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400">
                    {s.contato_nome || <span className="italic text-gray-300 dark:text-gray-600">—</span>}
                  </td>
                  <td className="px-6 py-4 text-right" onClick={e => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-1">
                      {/* 👁️ Visualizar */}
                      <button onClick={() => setSelectedSupplier(s)} title="Ver detalhes"
                        className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors">
                        <Eye className="w-4 h-4"/>
                      </button>
                      {/* 📲 WhatsApp */}
                      <button onClick={() => openWhatsApp(s)}
                        title={s.telefone ? `WhatsApp: ${s.telefone}` : 'Sem telefone'}
                        className={`p-1.5 rounded-lg transition-colors ${s.telefone ? 'hover:bg-green-50 dark:hover:bg-green-900/30' : 'opacity-30 cursor-not-allowed'}`}>
                        <svg viewBox="0 0 24 24" className="w-4 h-4" fill={s.telefone ? '#25D366' : '#9ca3af'}>
                          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
                          <path d="M12 0C5.373 0 0 5.373 0 12c0 2.127.558 4.122 1.532 5.853L.054 23.453a.75.75 0 0 0 .916.916l5.623-1.475A11.94 11.94 0 0 0 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.75a9.72 9.72 0 0 1-4.952-1.353l-.353-.21-3.668.962.98-3.582-.228-.37A9.718 9.718 0 0 1 2.25 12C2.25 6.615 6.615 2.25 12 2.25S21.75 6.615 21.75 12 17.385 21.75 12 21.75z"/>
                        </svg>
                      </button>
                      {/* ✏️ Editar */}
                      <button onClick={() => handleEdit(s)} title="Editar fornecedor"
                        className="p-1.5 rounded-lg text-gray-400 hover:text-yellow-600 hover:bg-yellow-50 dark:hover:bg-yellow-900/30 transition-colors">
                        <Edit className="w-4 h-4"/>
                      </button>
                      {/* 🗑️ Excluir */}
                      <button onClick={() => setConfirmDelete({ id: s.id, nome: s.nome })} title="Excluir fornecedor"
                        className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors">
                        <Trash2 className="w-4 h-4"/>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Visualizar Fornecedor */}
      {selectedSupplier && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="bg-gradient-to-br from-primary-600 to-primary-700 p-6 flex items-center gap-4">
              <div className="w-14 h-14 bg-white/20 rounded-xl flex items-center justify-center">
                <Building2 className="w-7 h-7 text-white"/>
              </div>
              <div className="flex-1">
                <h2 className="text-xl font-bold text-white">{selectedSupplier.nome}</h2>
                {selectedSupplier.cnpj && <p className="text-primary-200 text-sm">CNPJ: {selectedSupplier.cnpj}</p>}
              </div>
              <button onClick={() => setSelectedSupplier(null)} className="text-white/70 hover:text-white">
                <X className="w-5 h-5"/>
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                {selectedSupplier.email && (
                  <div>
                    <p className="text-xs text-gray-400 mb-0.5">Email</p>
                    <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{selectedSupplier.email}</p>
                  </div>
                )}
                {selectedSupplier.telefone && (
                  <div>
                    <p className="text-xs text-gray-400 mb-0.5">Telefone</p>
                    <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{selectedSupplier.telefone}</p>
                  </div>
                )}
                {selectedSupplier.cidade && (
                  <div>
                    <p className="text-xs text-gray-400 mb-0.5">Localização</p>
                    <p className="text-sm font-medium text-gray-800 dark:text-gray-200">
                      {selectedSupplier.cidade} - {selectedSupplier.estado}
                    </p>
                  </div>
                )}
                {selectedSupplier.cep && (
                  <div>
                    <p className="text-xs text-gray-400 mb-0.5">CEP</p>
                    <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{selectedSupplier.cep}</p>
                  </div>
                )}
                {selectedSupplier.contato_nome && (
                  <div>
                    <p className="text-xs text-gray-400 mb-0.5">Responsável</p>
                    <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{selectedSupplier.contato_nome}</p>
                  </div>
                )}
                {selectedSupplier.contato_telefone && (
                  <div>
                    <p className="text-xs text-gray-400 mb-0.5">Tel. Responsável</p>
                    <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{selectedSupplier.contato_telefone}</p>
                  </div>
                )}
              </div>
              {selectedSupplier.endereco && (
                <div>
                  <p className="text-xs text-gray-400 mb-0.5">Endereço</p>
                  <p className="text-sm text-gray-700 dark:text-gray-300">{selectedSupplier.endereco}</p>
                </div>
              )}
              {selectedSupplier.observacoes && (
                <div className="bg-gray-50 dark:bg-gray-700/40 rounded-lg p-3">
                  <p className="text-xs text-gray-400 mb-0.5">Observações</p>
                  <p className="text-sm text-gray-700 dark:text-gray-300">{selectedSupplier.observacoes}</p>
                </div>
              )}
            </div>
            <div className="p-4 border-t dark:border-gray-700 flex gap-3">
              <button onClick={() => { setSelectedSupplier(null); openWhatsApp(selectedSupplier); }}
                disabled={!selectedSupplier.telefone}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-semibold text-sm bg-green-500 hover:bg-green-600 text-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
                <svg viewBox="0 0 24 24" className="w-4 h-4" fill="white">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
                  <path d="M12 0C5.373 0 0 5.373 0 12c0 2.127.558 4.122 1.532 5.853L.054 23.453a.75.75 0 0 0 .916.916l5.623-1.475A11.94 11.94 0 0 0 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.75a9.72 9.72 0 0 1-4.952-1.353l-.353-.21-3.668.962.98-3.582-.228-.37A9.718 9.718 0 0 1 2.25 12C2.25 6.615 6.615 2.25 12 2.25S21.75 6.615 21.75 12 17.385 21.75 12 21.75z"/>
                </svg>
                WhatsApp
              </button>
              <button onClick={() => { setSelectedSupplier(null); handleEdit(selectedSupplier); }}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-semibold text-sm border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                <Edit className="w-4 h-4"/> Editar
              </button>
              <button onClick={() => setSelectedSupplier(null)}
                className="px-4 py-2.5 rounded-xl font-semibold text-sm text-gray-400 hover:text-gray-600 transition-colors">
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Criar/Editar */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-2xl w-full p-6 my-8">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                {editingSupplier ? 'Editar Fornecedor' : 'Novo Fornecedor'}
              </h2>
              <button onClick={() => { setShowModal(false); setEditingSupplier(null); resetForm(); }}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
                <X className="w-5 h-5"/>
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Nome <span className="text-red-500">*</span>
                  </label>
                  <input required type="text" value={formData.nome}
                    onChange={e => setFormData({ ...formData, nome: e.target.value })}
                    className="input-field" placeholder="Nome do fornecedor"/>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">CNPJ</label>
                  <input type="text" value={formData.cnpj}
                    onChange={e => setFormData({ ...formData, cnpj: e.target.value })}
                    className="input-field" placeholder="00.000.000/0000-00"/>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Telefone</label>
                  <input type="text" value={formData.telefone}
                    onChange={e => setFormData({ ...formData, telefone: e.target.value })}
                    className="input-field" placeholder="(00) 00000-0000"/>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Email</label>
                  <input type="email" value={formData.email}
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                    className="input-field" placeholder="email@fornecedor.com"/>
                </div>
                {/* Bloco de Endereço com CEP automático */}
                <div className="md:col-span-2">
                  <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-4 space-y-3">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-blue-600" />
                      <span className="text-sm font-semibold text-blue-700 dark:text-blue-400">Endereço — digite o CEP para preencher automaticamente</span>
                    </div>

                    {/* CEP + Cidade + Estado */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">CEP</label>
                        <div className="relative">
                          <input type="text" value={formData.cep}
                            onChange={e => { setFormData({ ...formData, cep: e.target.value }); buscarCep(e.target.value); }}
                            className={`input-field pr-9 ${cepErro ? 'border-red-400' : ''}`}
                            placeholder="00000-000" maxLength={9}/>
                          {buscandoCep && <Loader2 className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-500 animate-spin"/>}
                        </div>
                        {cepErro && <p className="text-xs text-red-500 mt-1">{cepErro}</p>}
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Cidade</label>
                        <input type="text" value={formData.cidade}
                          onChange={e => setFormData({ ...formData, cidade: e.target.value })}
                          className="input-field" placeholder="Cidade"/>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Estado (UF)</label>
                        <input type="text" value={formData.estado}
                          onChange={e => setFormData({ ...formData, estado: e.target.value })}
                          className="input-field" placeholder="UF" maxLength={2}/>
                      </div>
                    </div>

                    {/* Logradouro + Número */}
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <div className="sm:col-span-3">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Logradouro</label>
                        <input type="text" value={formData.endereco}
                          onChange={e => setFormData({ ...formData, endereco: e.target.value })}
                          className="input-field" placeholder="Rua, Avenida..."/>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Número</label>
                        <input type="text" value={formData.numero}
                          onChange={e => setFormData({ ...formData, numero: e.target.value })}
                          className="input-field" placeholder="Ex: 10"/>
                      </div>
                    </div>

                    {/* Bairro + Complemento */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Bairro</label>
                        <input type="text" value={formData.bairro}
                          onChange={e => setFormData({ ...formData, bairro: e.target.value })}
                          className="input-field" placeholder="Bairro"/>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Complemento</label>
                        <input type="text" value={formData.complemento}
                          onChange={e => setFormData({ ...formData, complemento: e.target.value })}
                          className="input-field" placeholder="Próximo a..., Apto..."/>
                      </div>
                    </div>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Nome do Contato</label>
                  <input type="text" value={formData.contato_nome}
                    onChange={e => setFormData({ ...formData, contato_nome: e.target.value })}
                    className="input-field" placeholder="Nome do responsável"/>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Telefone do Contato</label>
                  <input type="text" value={formData.contato_telefone}
                    onChange={e => setFormData({ ...formData, contato_telefone: e.target.value })}
                    className="input-field" placeholder="(00) 00000-0000"/>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Observações</label>
                  <textarea rows={3} value={formData.observacoes}
                    onChange={e => setFormData({ ...formData, observacoes: e.target.value })}
                    className="input-field resize-none" placeholder="Observações adicionais..."/>
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => { setShowModal(false); setEditingSupplier(null); resetForm(); }}
                  className="btn-secondary">Cancelar</button>
                <button type="submit" className="btn-primary">
                  {editingSupplier ? 'Salvar Alterações' : 'Cadastrar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Confirmar Exclusão */}
      {confirmDelete && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">
            <div className="bg-red-50 dark:bg-red-900/20 p-6 flex flex-col items-center text-center">
              <div className="w-14 h-14 bg-red-100 dark:bg-red-900/40 rounded-full flex items-center justify-center mb-3">
                <AlertTriangle className="w-7 h-7 text-red-500"/>
              </div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1">Excluir fornecedor?</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                <strong className="text-gray-700 dark:text-gray-200">{confirmDelete.nome}</strong> será removido permanentemente.
              </p>
            </div>
            <div className="p-4 flex gap-3">
              <button onClick={() => setConfirmDelete(null)}
                className="flex-1 border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 py-2.5 rounded-xl font-semibold text-sm hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                Cancelar
              </button>
              <button onClick={handleDeleteConfirm}
                className="flex-1 bg-red-500 hover:bg-red-600 text-white py-2.5 rounded-xl font-semibold text-sm transition-colors flex items-center justify-center gap-2">
                <Trash2 className="w-4 h-4"/> Excluir
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default SuppliersList;
