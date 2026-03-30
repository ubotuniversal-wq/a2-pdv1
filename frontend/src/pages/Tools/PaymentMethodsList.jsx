import { useState, useEffect } from 'react';
import { Plus, Search, Edit, Trash2, Wallet, Banknote, CreditCard, QrCode, FileText, ArrowRightLeft, HelpCircle, ToggleLeft, ToggleRight } from 'lucide-react';
import api from '../../services/api';
import { toast } from 'react-toastify';

const PaymentMethodsList = () => {
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [filteredMethods, setFilteredMethods] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingMethod, setEditingMethod] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const tiposValidos = [
    { value: 'dinheiro', label: 'Dinheiro', icon: Banknote },
    { value: 'pix', label: 'PIX', icon: QrCode },
    { value: 'debito', label: 'Débito', icon: CreditCard },
    { value: 'credito', label: 'Crédito', icon: CreditCard },
    { value: 'boleto', label: 'Boleto', icon: FileText },
    { value: 'transferencia', label: 'Transferência', icon: ArrowRightLeft },
    { value: 'outros', label: 'Outros', icon: HelpCircle }
  ];

  const [formData, setFormData] = useState({ nome: '', tipo: 'dinheiro' });

  useEffect(() => { fetchPaymentMethods(); }, []);
  useEffect(() => {
    const filtered = paymentMethods.filter(m =>
      m.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.tipo.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredMethods(filtered);
  }, [searchTerm, paymentMethods]);

  const fetchPaymentMethods = async () => {
    try {
      const response = await api.get('/payment-methods');
      const data = response.data || [];
      setPaymentMethods(data);
      setFilteredMethods(data);
    } catch (e) {
      toast.error('Erro ao carregar formas de pagamento');
    } finally { setLoading(false); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingMethod) {
        await api.put(`/payment-methods/${editingMethod.id}`, formData);
        toast.success('Forma de pagamento atualizada!');
      } else {
        await api.post('/payment-methods', formData);
        toast.success('Forma de pagamento criada!');
      }
      setShowModal(false); setEditingMethod(null); resetForm(); fetchPaymentMethods();
    } catch (e) { toast.error(e.response?.data?.error || 'Erro ao salvar'); }
  };

  const resetForm = () => setFormData({ nome: '', tipo: 'dinheiro' });

  const handleEdit = (m) => {
    setEditingMethod(m);
    setFormData({ nome: m.nome || '', tipo: m.tipo || 'dinheiro' });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/payment-methods/${id}`);
      toast.success('Forma de pagamento excluída!');
      setDeleteTarget(null); fetchPaymentMethods();
    } catch (e) { toast.error('Erro ao excluir'); }
  };

  const handleToggleAtivo = async (m) => {
    try {
      await api.put(`/payment-methods/${m.id}`, { ativo: m.ativo === 1 || m.ativo === true ? 0 : 1 });
      toast.success(`Forma ${m.ativo ? 'desativada' : 'ativada'}!`);
      fetchPaymentMethods();
    } catch (e) { toast.error('Erro ao alterar status'); }
  };

  const getIconForType = (tipo) => {
    const t = tiposValidos.find(x => x.value === tipo);
    const Icon = t?.icon || Wallet;
    return <Icon className="w-5 h-5 text-blue-600 dark:text-blue-400"/>;
  };

  const getLabelForType = (tipo) => tiposValidos.find(t => t.value === tipo)?.label || tipo;

  const getTypeColor = (tipo) => ({
    dinheiro: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
    pix: 'bg-teal-100 text-teal-800 dark:bg-teal-900 dark:text-teal-300',
    debito: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
    credito: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300',
    boleto: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300',
    transferencia: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-300',
    outros: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
  }[tipo] || 'bg-gray-100 text-gray-800');

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"/></div>;

  const ativas = paymentMethods.filter(m => m.ativo !== 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Formas de Pagamento</h1>
          <p className="text-gray-500 text-sm mt-0.5">Gerencie as formas de pagamento aceitas</p>
        </div>
        <button onClick={() => { setEditingMethod(null); resetForm(); setShowModal(true); }} className="btn-primary flex items-center gap-2">
          <Plus className="w-5 h-5"/>Nova Forma
        </button>
      </div>

      {/* Cards resumo */}
      <div className="grid grid-cols-2 gap-4">
        <div className="card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900 rounded-xl flex items-center justify-center"><Wallet className="w-5 h-5 text-blue-600"/></div>
            <div>
              <p className="text-sm text-gray-500">Total Cadastradas</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{paymentMethods.length}</p>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-100 dark:bg-green-900 rounded-xl flex items-center justify-center"><ToggleRight className="w-5 h-5 text-green-600"/></div>
            <div>
              <p className="text-sm text-gray-500">Ativas</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{ativas.length}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="card space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4"/>
          <input type="text" placeholder="Buscar..." value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)} className="input-field pl-9 w-full"/>
        </div>

        {filteredMethods.length === 0 ? (
          <div className="text-center py-10 text-gray-400">
            <Wallet className="w-12 h-12 mx-auto mb-2 opacity-30"/>
            <p>Nenhuma forma de pagamento encontrada</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-700 text-xs uppercase text-gray-500 dark:text-gray-300">
                <tr>
                  {['Forma de Pagamento', 'Tipo', 'Status', 'Ações'].map(h => (
                    <th key={h} className={`px-5 py-3 text-left font-semibold ${h === 'Ações' ? 'text-right' : ''}`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {filteredMethods.map(m => (
                  <tr key={m.id} className={`hover:bg-gray-50 dark:hover:bg-gray-700 ${m.ativo === 0 ? 'opacity-50' : ''}`}>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center">{getIconForType(m.tipo)}</div>
                        <span className="text-sm font-medium text-gray-900 dark:text-gray-100">{m.nome}</span>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span className={`px-3 py-1 text-xs font-medium rounded-full ${getTypeColor(m.tipo)}`}>{getLabelForType(m.tipo)}</span>
                    </td>
                    <td className="px-5 py-4">
                      <button onClick={() => handleToggleAtivo(m)} className="flex items-center gap-1 text-sm" title="Ativar/Desativar">
                        {m.ativo !== 0
                          ? <><ToggleRight className="w-5 h-5 text-green-500"/><span className="text-green-600 text-xs">Ativa</span></>
                          : <><ToggleLeft className="w-5 h-5 text-gray-400"/><span className="text-gray-400 text-xs">Inativa</span></>
                        }
                      </button>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button onClick={() => handleEdit(m)} className="text-blue-600 hover:text-blue-800 mr-3"><Edit className="w-4 h-4"/></button>
                      <button onClick={() => setDeleteTarget(m)} className="text-red-600 hover:text-red-800"><Trash2 className="w-4 h-4"/></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Nova/Editar */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-md w-full p-6">
            <h2 className="text-2xl font-bold dark:text-gray-100 mb-5">{editingMethod ? 'Editar Forma' : 'Nova Forma de Pagamento'}</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Nome *</label>
                <input required type="text" value={formData.nome}
                  onChange={e => setFormData({...formData, nome: e.target.value})}
                  className="input-field" placeholder="Ex: Cartão Visa, PIX Banco X..."/>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Tipo *</label>
                <select required value={formData.tipo}
                  onChange={e => setFormData({...formData, tipo: e.target.value})} className="input-field">
                  {tiposValidos.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </div>
              <div className="flex gap-3 pt-3">
                <button type="submit" className="btn-primary flex-1">{editingMethod ? 'Atualizar' : 'Cadastrar'}</button>
                <button type="button" onClick={() => { setShowModal(false); setEditingMethod(null); resetForm(); }} className="btn-secondary flex-1">Cancelar</button>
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
            <h2 className="text-lg font-bold dark:text-gray-100">Excluir Forma?</h2>
            <p className="text-sm text-gray-500">{deleteTarget.nome}</p>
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

export default PaymentMethodsList;
