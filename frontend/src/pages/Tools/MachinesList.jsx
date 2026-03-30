import { useState, useEffect } from 'react';
import { Plus, Search, Edit, Trash2, CreditCard, Percent, Calculator, ToggleLeft, ToggleRight } from 'lucide-react';
import api from '../../services/api';
import { toast } from 'react-toastify';

const MachinesList = () => {
  const [machines, setMachines] = useState([]);
  const [filteredMachines, setFilteredMachines] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingMachine, setEditingMachine] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [showCalc, setShowCalc] = useState(false);
  const [calcMachine, setCalcMachine] = useState('');
  const [calcValor, setCalcValor] = useState('');
  const [calcModalidade, setCalcModalidade] = useState('debito');
  const [calcParcelas, setCalcParcelas] = useState(1);

  const initialFormData = {
    nome: '',
    taxa_debito: 0, taxa_credito_vista: 0,
    taxa_credito_2x: 0, taxa_credito_3x: 0, taxa_credito_4x: 0,
    taxa_credito_5x: 0, taxa_credito_6x: 0, taxa_credito_7x: 0,
    taxa_credito_8x: 0, taxa_credito_9x: 0, taxa_credito_10x: 0,
    taxa_credito_11x: 0, taxa_credito_12x: 0,
  };
  const [formData, setFormData] = useState(initialFormData);

  useEffect(() => { fetchMachines(); }, []);
  useEffect(() => {
    setFilteredMachines(machines.filter(m => m.nome.toLowerCase().includes(searchTerm.toLowerCase())));
  }, [searchTerm, machines]);

  const fetchMachines = async () => {
    try {
      const r = await api.get('/machines');
      setMachines(r.data || []);
      setFilteredMachines(r.data || []);
    } catch (e) { toast.error('Erro ao carregar maquininhas'); } finally { setLoading(false); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingMachine) { await api.put(`/machines/${editingMachine.id}`, formData); toast.success('Maquininha atualizada!'); }
      else { await api.post('/machines', formData); toast.success('Maquininha cadastrada!'); }
      setShowModal(false); setEditingMachine(null); setFormData(initialFormData); fetchMachines();
    } catch (e) { toast.error(e.response?.data?.error || 'Erro ao salvar'); }
  };

  const handleEdit = (m) => {
    setEditingMachine(m);
    setFormData({ nome: m.nome||'', taxa_debito: m.taxa_debito||0, taxa_credito_vista: m.taxa_credito_vista||0,
      taxa_credito_2x: m.taxa_credito_2x||0, taxa_credito_3x: m.taxa_credito_3x||0, taxa_credito_4x: m.taxa_credito_4x||0,
      taxa_credito_5x: m.taxa_credito_5x||0, taxa_credito_6x: m.taxa_credito_6x||0, taxa_credito_7x: m.taxa_credito_7x||0,
      taxa_credito_8x: m.taxa_credito_8x||0, taxa_credito_9x: m.taxa_credito_9x||0, taxa_credito_10x: m.taxa_credito_10x||0,
      taxa_credito_11x: m.taxa_credito_11x||0, taxa_credito_12x: m.taxa_credito_12x||0,
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    try { await api.delete(`/machines/${id}`); toast.success('Maquininha excluída!'); setDeleteTarget(null); fetchMachines(); }
    catch (e) { toast.error('Erro ao excluir'); }
  };

  const handleToggleAtivo = async (m) => {
    try { await api.put(`/machines/${m.id}`, { ativo: m.ativo === 1 || m.ativo === true ? 0 : 1 }); fetchMachines(); }
    catch (e) { toast.error('Erro ao alterar status'); }
  };

  const handleInputChange = (field, value) => setFormData({ ...formData, [field]: parseFloat(value) || 0 });

  // Calculadora de taxa
  const calcTaxa = () => {
    if (!calcMachine || !calcValor) return null;
    const m = machines.find(x => x.id === parseInt(calcMachine));
    if (!m) return null;
    const valor = parseFloat(calcValor);
    let taxa = 0;
    if (calcModalidade === 'debito') taxa = m.taxa_debito || 0;
    else if (calcModalidade === 'credito_vista') taxa = m.taxa_credito_vista || 0;
    else taxa = m[`taxa_credito_${calcParcelas}x`] || 0;
    const valorTaxa  = valor * (taxa / 100);
    const valorLiq   = valor - valorTaxa;
    const parcela    = calcModalidade.startsWith('credito_parc') ? valorLiq / calcParcelas : null;
    return { taxa, valorTaxa, valorLiq, parcela };
  };
  const calc = calcTaxa();

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"/></div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Maquininhas</h1>
          <p className="text-gray-500 text-sm mt-0.5">Cadastre e gerencie suas maquininhas de cartão</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setShowCalc(true)} className="btn-secondary flex items-center gap-2 text-sm">
            <Calculator className="w-4 h-4"/>Calculadora de Taxa
          </button>
          <button onClick={() => { setEditingMachine(null); setFormData(initialFormData); setShowModal(true); }} className="btn-primary flex items-center gap-2">
            <Plus className="w-5 h-5"/>Nova Maquininha
          </button>
        </div>
      </div>

      {/* Card resumo */}
      <div className="card">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900 rounded-xl flex items-center justify-center">
            <CreditCard className="w-6 h-6 text-blue-600"/>
          </div>
          <div>
            <p className="text-sm text-gray-500">Total de Maquininhas</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{machines.length}</p>
          </div>
        </div>
      </div>

      <div className="card space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4"/>
          <input type="text" placeholder="Buscar maquininha..." value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)} className="input-field pl-9 w-full"/>
        </div>

        {filteredMachines.length === 0 ? (
          <div className="text-center py-10 text-gray-400">
            <CreditCard className="w-12 h-12 mx-auto mb-2 opacity-30"/>
            <p>Nenhuma maquininha encontrada</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-700 text-xs uppercase text-gray-500 dark:text-gray-300">
                <tr>
                  {['Maquininha','Débito','Créd. à Vista','2x-6x','7x-12x','Status','Ações'].map(h => (
                    <th key={h} className={`px-4 py-3 text-left font-semibold ${h === 'Ações' ? 'text-right' : ''}`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {filteredMachines.map(m => (
                  <tr key={m.id} className={`hover:bg-gray-50 dark:hover:bg-gray-700 ${m.ativo === 0 ? 'opacity-50' : ''}`}>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center">
                          <CreditCard className="w-4 h-4 text-blue-600 dark:text-blue-400"/>
                        </div>
                        <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">{m.nome}</span>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-sm text-gray-600 dark:text-gray-400">{m.taxa_debito}%</td>
                    <td className="px-4 py-4 text-sm text-gray-600 dark:text-gray-400">{m.taxa_credito_vista}%</td>
                    <td className="px-4 py-4 text-xs text-gray-500 dark:text-gray-400">
                      <div>2x:{m.taxa_credito_2x}% | 3x:{m.taxa_credito_3x}% | 4x:{m.taxa_credito_4x}%</div>
                      <div>5x:{m.taxa_credito_5x}% | 6x:{m.taxa_credito_6x}%</div>
                    </td>
                    <td className="px-4 py-4 text-xs text-gray-500 dark:text-gray-400">
                      <div>7x:{m.taxa_credito_7x}% | 8x:{m.taxa_credito_8x}% | 9x:{m.taxa_credito_9x}%</div>
                      <div>10x:{m.taxa_credito_10x}% | 11x:{m.taxa_credito_11x}% | 12x:{m.taxa_credito_12x}%</div>
                    </td>
                    <td className="px-4 py-4">
                      <button onClick={() => handleToggleAtivo(m)} className="flex items-center gap-1 text-sm" title="Ativar/Desativar">
                        {m.ativo !== 0
                          ? <><ToggleRight className="w-5 h-5 text-green-500"/><span className="text-green-600 text-xs">Ativa</span></>
                          : <><ToggleLeft className="w-5 h-5 text-gray-400"/><span className="text-gray-400 text-xs">Inativa</span></>
                        }
                      </button>
                    </td>
                    <td className="px-4 py-4 text-right">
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

      {/* Modal Calculadora */}
      {showCalc && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-bold dark:text-gray-100 flex items-center gap-2"><Calculator className="w-5 h-5 text-blue-500"/>Calculadora de Taxa</h2>
              <button onClick={() => setShowCalc(false)}><Percent className="w-4 h-4 text-gray-400"/></button>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Maquininha</label>
              <select value={calcMachine} onChange={e => setCalcMachine(e.target.value)} className="input-field">
                <option value="">Selecione...</option>
                {machines.map(m => <option key={m.id} value={m.id}>{m.nome}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Valor da Venda (R$)</label>
              <input type="number" min="0" step="0.01" value={calcValor} onChange={e => setCalcValor(e.target.value)}
                className="input-field" placeholder="0,00"/>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Modalidade</label>
              <select value={calcModalidade} onChange={e => { setCalcModalidade(e.target.value); setCalcParcelas(2); }} className="input-field">
                <option value="debito">Débito</option>
                <option value="credito_vista">Crédito à Vista</option>
                <option value="credito_parc">Crédito Parcelado</option>
              </select>
            </div>
            {calcModalidade === 'credito_parc' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Nº de Parcelas</label>
                <select value={calcParcelas} onChange={e => setCalcParcelas(parseInt(e.target.value))} className="input-field">
                  {[2,3,4,5,6,7,8,9,10,11,12].map(p => <option key={p} value={p}>{p}x</option>)}
                </select>
              </div>
            )}
            {calc && calcValor && (
              <div className="bg-gray-50 dark:bg-gray-700 rounded-xl p-4 space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-gray-500">Taxa aplicada:</span><span className="font-semibold">{calc.taxa}%</span></div>
                <div className="flex justify-between"><span className="text-gray-500">Valor da taxa:</span><span className="font-semibold text-red-500">- R$ {calc.valorTaxa.toFixed(2)}</span></div>
                <div className="flex justify-between border-t dark:border-gray-600 pt-2">
                  <span className="text-gray-700 dark:text-gray-200 font-semibold">Você recebe:</span>
                  <span className="text-green-600 font-bold text-lg">R$ {calc.valorLiq.toFixed(2)}</span>
                </div>
                {calc.parcela && (
                  <div className="flex justify-between text-xs text-gray-400">
                    <span>Por parcela:</span><span>R$ {calc.parcela.toFixed(2)}/mês</span>
                  </div>
                )}
              </div>
            )}
            <button onClick={() => setShowCalc(false)} className="w-full py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 text-sm font-medium text-gray-600 dark:text-gray-300">Fechar</button>
          </div>
        </div>
      )}

      {/* Modal Nova/Editar (inline) */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-3xl w-full p-6 my-8">
            <h2 className="text-2xl font-bold dark:text-gray-100 mb-5">{editingMachine ? 'Editar Maquininha' : 'Nova Maquininha'}</h2>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Nome da Maquininha *</label>
                <input type="text" required value={formData.nome}
                  onChange={e => setFormData({...formData, nome: e.target.value})} className="input-field" placeholder="Ex: Stone, PagSeguro, Cielo..."/>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"><Percent className="w-3 h-3 inline mr-1"/>Taxa Débito (%)</label>
                  <input type="number" step="0.01" min="0" value={formData.taxa_debito} onChange={e => handleInputChange('taxa_debito', e.target.value)} className="input-field"/>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"><Percent className="w-3 h-3 inline mr-1"/>Taxa Créd. à Vista (%)</label>
                  <input type="number" step="0.01" min="0" value={formData.taxa_credito_vista} onChange={e => handleInputChange('taxa_credito_vista', e.target.value)} className="input-field"/>
                </div>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 border-b dark:border-gray-600 pb-1">Taxas Crédito Parcelado</h3>
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
                  {[2,3,4,5,6,7,8,9,10,11,12].map(p => (
                    <div key={p}>
                      <label className="block text-xs text-gray-500 mb-0.5">{p}x (%)</label>
                      <input type="number" step="0.01" min="0"
                        value={formData[`taxa_credito_${p}x`]}
                        onChange={e => handleInputChange(`taxa_credito_${p}x`, e.target.value)}
                        className="input-field text-sm"/>
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="submit" className="btn-primary flex-1">{editingMachine ? 'Atualizar' : 'Cadastrar'}</button>
                <button type="button" onClick={() => { setShowModal(false); setEditingMachine(null); setFormData(initialFormData); }} className="btn-secondary flex-1">Cancelar</button>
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
            <h2 className="text-lg font-bold dark:text-gray-100">Excluir Maquininha?</h2>
            <p className="text-sm text-gray-500">{deleteTarget.nome}</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteTarget(null)} className="flex-1 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 text-sm font-semibold text-gray-600 dark:text-gray-300">Cancelar</button>
              <button onClick={() => handleDelete(deleteTarget.id)} className="flex-1 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 text-white text-sm font-semibold">Excluir</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MachinesList;
