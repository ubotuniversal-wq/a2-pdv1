import { useState, useEffect } from 'react';
import { Plus, Search, Edit2, Trash2, Wrench, Tag, X, Check } from 'lucide-react';
import api from '../../services/api';
import { toast } from 'react-toastify';

const CATEGORIAS = [
  'Tela / Display', 'Bateria', 'Conector de Carga', 'Câmera', 'Alto-falante / Microfone',
  'Placa / Software', 'Carcaça / Estrutura', 'Botões', 'Sensor', 'Limpeza', 'Diagnóstico', 'Outro'
];

const formatMoney = (v) => `R$ ${Number(v || 0).toFixed(2).replace('.', ',')}`;

const emptyForm = { nome: '', descricao: '', preco: '', categoria: '' };

export default function ServicesList() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  useEffect(() => { fetchServices(); }, []);

  const fetchServices = async () => {
    setLoading(true);
    try {
      const r = await api.get('/services');
      setServices(Array.isArray(r.data) ? r.data : []);
    } catch { toast.error('Erro ao carregar serviços'); }
    finally { setLoading(false); }
  };

  const openNew = () => { setEditing(null); setForm(emptyForm); setShowModal(true); };
  const openEdit = (svc) => {
    setEditing(svc);
    setForm({ nome: svc.nome, descricao: svc.descricao || '', preco: svc.preco?.toString() || '', categoria: svc.categoria || '' });
    setShowModal(true);
  };
  const closeModal = () => { setShowModal(false); setEditing(null); setForm(emptyForm); };

  const handleSave = async () => {
    if (!form.nome.trim()) return toast.warn('Nome é obrigatório');
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/services/${editing.id}`, { ...form, preco: parseFloat(form.preco) || 0 });
        toast.success('Serviço atualizado!');
      } else {
        await api.post('/services', { ...form, preco: parseFloat(form.preco) || 0 });
        toast.success('Serviço cadastrado!');
      }
      closeModal();
      fetchServices();
    } catch (e) { toast.error(e.response?.data?.error || 'Erro ao salvar'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (svc) => {
    if (!confirm(`Remover "${svc.nome}"?`)) return;
    try {
      await api.delete(`/services/${svc.id}`);
      setServices(prev => prev.filter(s => s.id !== svc.id));
      toast.success('Serviço removido!');
    } catch { toast.error('Erro ao remover'); }
  };

  const filtered = services.filter(s => {
    const matchSearch = !search || s.nome?.toLowerCase().includes(search.toLowerCase()) || s.descricao?.toLowerCase().includes(search.toLowerCase());
    const matchCat = !filterCat || s.categoria === filterCat;
    return matchSearch && matchCat;
  });

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  return (
    <div className="p-6 bg-gray-50 dark:bg-gray-900 min-h-screen">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Wrench className="w-6 h-6 text-blue-500" /> Catálogo de Serviços
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Mão de obra disponível para Ordens de Serviço</p>
        </div>
        <button onClick={openNew}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition-all shadow-sm">
          <Plus className="w-4 h-4" /> Novo Serviço
        </button>
      </div>

      {/* Filtros */}
      <div className="flex gap-3 mb-4 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input type="text" placeholder="Buscar serviço..." value={search} onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        <select value={filterCat} onChange={e => setFilterCat(e.target.value)}
          className="px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-700 dark:text-gray-300 outline-none focus:ring-2 focus:ring-blue-500">
          <option value="">Todas as categorias</option>
          {CATEGORIAS.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {/* Tabela */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-20">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20">
            <Wrench className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
            <p className="text-gray-500 dark:text-gray-400 font-medium">Nenhum serviço encontrado</p>
            <button onClick={openNew} className="mt-3 text-sm text-blue-500 hover:underline">Cadastrar o primeiro serviço</button>
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-750">
                <th className="text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide px-5 py-3">Serviço</th>
                <th className="text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide px-5 py-3">Categoria</th>
                <th className="text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide px-5 py-3">Descrição</th>
                <th className="text-right text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide px-5 py-3">Preço</th>
                <th className="px-5 py-3 w-20"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-gray-700">
              {filtered.map(svc => (
                <tr key={svc.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/40 transition-colors group">
                  <td className="px-5 py-3.5">
                    <span className="font-semibold text-sm text-gray-900 dark:text-white">{svc.nome}</span>
                  </td>
                  <td className="px-5 py-3.5">
                    {svc.categoria ? (
                      <span className="inline-flex items-center gap-1 text-xs bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 px-2 py-1 rounded-full font-medium">
                        <Tag className="w-2.5 h-2.5" />{svc.categoria}
                      </span>
                    ) : <span className="text-xs text-gray-400">—</span>}
                  </td>
                  <td className="px-5 py-3.5 max-w-xs">
                    <span className="text-xs text-gray-500 dark:text-gray-400 line-clamp-1">{svc.descricao || '—'}</span>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <span className="font-bold text-blue-600 dark:text-blue-400 text-sm">{formatMoney(svc.preco)}</span>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => openEdit(svc)}
                        className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400 hover:text-blue-500 transition-colors">
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => handleDelete(svc)}
                        className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-gray-400 hover:text-red-500 transition-colors">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Rodapé com contagem */}
      {!loading && filtered.length > 0 && (
        <p className="text-xs text-gray-400 mt-3 text-right">{filtered.length} serviço(s) encontrado(s)</p>
      )}

      {/* Modal Novo/Editar */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-700">
              <h2 className="text-base font-bold text-gray-900 dark:text-white">
                {editing ? 'Editar Serviço' : 'Novo Serviço'}
              </h2>
              <button onClick={closeModal} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-6 py-4 space-y-4">
              <div>
                <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide block mb-1">Nome do Serviço *</label>
                <input type="text" value={form.nome} onChange={e => set('nome', e.target.value)}
                  placeholder="Ex: Troca de Tela iPhone 13"
                  className="w-full border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-2.5 text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500" />
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide block mb-1">Preço (R$)</label>
                <input type="number" step="0.01" min="0" value={form.preco} onChange={e => set('preco', e.target.value)}
                  placeholder="0,00"
                  className="w-full border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-2.5 text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500" />
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide block mb-1">Categoria</label>
                <select value={form.categoria} onChange={e => set('categoria', e.target.value)}
                  className="w-full border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-2.5 text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500">
                  <option value="">Selecione...</option>
                  {CATEGORIAS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide block mb-1">Descrição</label>
                <textarea value={form.descricao} onChange={e => set('descricao', e.target.value)}
                  placeholder="Descrição detalhada do serviço..." rows={2}
                  className="w-full border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-2.5 text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
              </div>
            </div>

            <div className="flex gap-3 px-6 py-4 border-t border-gray-100 dark:border-gray-700">
              <button onClick={closeModal} className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-600 text-sm text-gray-600 dark:text-gray-300 font-semibold hover:bg-gray-50 dark:hover:bg-gray-700">
                Cancelar
              </button>
              <button onClick={handleSave} disabled={saving}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold transition-colors">
                {saving ? <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" /> : <Check className="w-4 h-4" />}
                {editing ? 'Salvar' : 'Cadastrar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
