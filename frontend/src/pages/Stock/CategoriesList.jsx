import { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, FolderTree, Tag, X, Search, AlertTriangle, ChevronDown, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { toast } from 'react-toastify';

const CategoriesList = () => {
  const [categories, setCategories]           = useState([]);
  const [loading, setLoading]                 = useState(true);
  const [showModal, setShowModal]             = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [deleteId, setDeleteId]               = useState(null);
  const [deleteName, setDeleteName]           = useState('');
  const [searchTerm, setSearchTerm]           = useState('');
  const [expanded, setExpanded]               = useState({});
  const [formData, setFormData] = useState({ nome: '', descricao: '', categoria_pai_id: '' });
  const navigate = useNavigate();

  useEffect(() => { fetchCategories(); }, []);

  const fetchCategories = async () => {
    try {
      const r = await api.get('/categories');
      setCategories(Array.isArray(r.data) ? r.data : []);
    } catch { toast.error('Erro ao carregar categorias'); }
    finally { setLoading(false); }
  };

  const openNew = (pai_id = '') => {
    setEditingCategory(null);
    setFormData({ nome: '', descricao: '', categoria_pai_id: pai_id });
    setShowModal(true);
  };

  const openEdit = (cat) => {
    setEditingCategory(cat);
    setFormData({ nome: cat.nome, descricao: cat.descricao || '', categoria_pai_id: cat.categoria_pai_id || '' });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingCategory(null);
    setFormData({ nome: '', descricao: '', categoria_pai_id: '' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingCategory) {
        await api.put(`/categories/${editingCategory.id}`, formData);
        toast.success('Categoria atualizada!');
      } else {
        await api.post('/categories', formData);
        toast.success('Categoria criada!');
      }
      closeModal();
      fetchCategories();
    } catch (err) { toast.error(err.response?.data?.error || 'Erro ao salvar categoria'); }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/categories/${deleteId}`);
      setCategories(prev => prev.filter(c => c.id !== deleteId));
      toast.success('Categoria removida!');
    } catch (err) { toast.error(err.response?.data?.error || 'Erro ao remover categoria'); }
    finally { setDeleteId(null); setDeleteName(''); }
  };

  const confirmDelete = (cat) => { setDeleteId(cat.id); setDeleteName(cat.nome); };

  const toggleExpand = (id) => setExpanded(prev => ({ ...prev, [id]: !prev[id] }));

  const parentCategories = categories.filter(c => !c.categoria_pai_id);

  const filtered = parentCategories.filter(c => {
    if (!searchTerm) return true;
    const t = searchTerm.toLowerCase();
    const subs = categories.filter(s => s.categoria_pai_id === c.id);
    return c.nome.toLowerCase().includes(t) || (c.descricao || '').toLowerCase().includes(t)
      || subs.some(s => s.nome.toLowerCase().includes(t));
  });

  if (loading) return (
    <div className="flex items-center justify-center h-96">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"/>
    </div>
  );

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Categorias</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Organize seus produtos em categorias</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => navigate('/app/stock')}
            className="flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700 text-sm">
            ← Voltar ao Estoque
          </button>
          <button onClick={() => openNew()} className="btn-primary flex items-center gap-2">
            <Plus className="w-5 h-5"/>Nova Categoria
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Total',        value: categories.length,                          icon: FolderTree, color: 'bg-primary-500' },
          { label: 'Principais',   value: parentCategories.length,                    icon: FolderTree, color: 'bg-green-500' },
          { label: 'Subcategorias',value: categories.length - parentCategories.length, icon: Tag,        color: 'bg-blue-500' },
        ].map(s => (
          <div key={s.label} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm p-4 flex items-center gap-3">
            <div className={`${s.color} rounded-lg p-2`}><s.icon className="w-5 h-5 text-white"/></div>
            <div>
              <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{s.value}</p>
              <p className="text-xs text-gray-500">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Busca */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5"/>
          <input type="text" placeholder="Buscar categoria..."
            value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
            className="input-field pl-10"/>
        </div>
      </div>

      {/* Tabela */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50">
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Categoria</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Descrição</th>
              <th className="px-6 py-3 text-center text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Produtos</th>
              <th className="px-6 py-3 text-center text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Subcategorias</th>
              <th className="px-6 py-3 text-right text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50 dark:divide-gray-700">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center">
                  <FolderTree className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-3"/>
                  <p className="text-gray-500 dark:text-gray-400 mb-3">Nenhuma categoria encontrada</p>
                  <button onClick={() => openNew()} className="btn-primary text-sm">Criar Categoria</button>
                </td>
              </tr>
            ) : filtered.map(cat => {
              const subcats = categories.filter(c => c.categoria_pai_id === cat.id);
              const isOpen = expanded[cat.id];
              return (
                <>
                  {/* Linha principal */}
                  <tr key={cat.id}
                    className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors cursor-pointer"
                    onClick={() => subcats.length > 0 && toggleExpand(cat.id)}>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        {/* Chevron para expandir */}
                        <button type="button" onClick={(e) => { e.stopPropagation(); toggleExpand(cat.id); }}
                          className={`w-5 h-5 flex items-center justify-center text-gray-400 transition-transform ${subcats.length === 0 ? 'invisible' : ''}`}>
                          {isOpen ? <ChevronDown className="w-4 h-4"/> : <ChevronRight className="w-4 h-4"/>}
                        </button>
                        <div className="w-9 h-9 bg-primary-100 dark:bg-primary-900/30 rounded-lg flex items-center justify-center flex-shrink-0">
                          <FolderTree className="w-4 h-4 text-primary-600 dark:text-primary-400"/>
                        </div>
                        <span className="font-semibold text-gray-900 dark:text-gray-100">{cat.nome}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400">
                      {cat.descricao || <span className="italic text-gray-300 dark:text-gray-600">—</span>}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="inline-block bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 text-xs px-2.5 py-1 rounded-full font-medium">
                        {cat.produtos_count || 0}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className={`inline-block text-xs px-2.5 py-1 rounded-full font-medium ${
                        subcats.length > 0
                          ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400'
                          : 'bg-gray-100 dark:bg-gray-700 text-gray-400'
                      }`}>
                        {subcats.length}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right" onClick={e => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1">
                        {/* + Subcategoria */}
                        <button onClick={() => openNew(cat.id)}
                          title="Adicionar subcategoria"
                          className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors">
                          <Plus className="w-4 h-4"/>
                        </button>
                        {/* Editar */}
                        <button onClick={() => openEdit(cat)}
                          title="Editar categoria"
                          className="p-1.5 rounded-lg text-gray-400 hover:text-yellow-600 hover:bg-yellow-50 dark:hover:bg-yellow-900/30 transition-colors">
                          <Edit className="w-4 h-4"/>
                        </button>
                        {/* Excluir */}
                        <button onClick={() => confirmDelete(cat)}
                          title="Excluir categoria"
                          className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors">
                          <Trash2 className="w-4 h-4"/>
                        </button>
                      </div>
                    </td>
                  </tr>

                  {/* Subcategorias expandidas */}
                  {isOpen && subcats.map(sub => (
                    <tr key={sub.id} className="bg-gray-50/60 dark:bg-gray-900/20 hover:bg-gray-100/60 dark:hover:bg-gray-700/20 transition-colors">
                      <td className="px-6 py-3">
                        <div className="flex items-center gap-3 pl-8">
                          <div className="w-1 h-5 bg-gray-200 dark:bg-gray-600 rounded-full"/>
                          <Tag className="w-3.5 h-3.5 text-gray-400"/>
                          <span className="text-sm text-gray-700 dark:text-gray-300 font-medium">{sub.nome}</span>
                          <span className="text-xs text-gray-400 bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded-full">subcategoria</span>
                        </div>
                      </td>
                      <td className="px-6 py-3 text-sm text-gray-400">{sub.descricao || '—'}</td>
                      <td className="px-6 py-3 text-center">
                        <span className="inline-block bg-gray-100 dark:bg-gray-700 text-gray-500 text-xs px-2.5 py-1 rounded-full">
                          {sub.produtos_count || 0}
                        </span>
                      </td>
                      <td className="px-6 py-3 text-center">
                        <span className="text-xs text-gray-300 dark:text-gray-600">—</span>
                      </td>
                      <td className="px-6 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button onClick={() => openEdit(sub)} title="Editar"
                            className="p-1.5 rounded-lg text-gray-400 hover:text-yellow-600 hover:bg-yellow-50 dark:hover:bg-yellow-900/30 transition-colors">
                            <Edit className="w-3.5 h-3.5"/>
                          </button>
                          <button onClick={() => confirmDelete(sub)} title="Excluir"
                            className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors">
                            <Trash2 className="w-3.5 h-3.5"/>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Modal Criar/Editar */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-md p-6">
            <div className="flex justify-between items-center mb-5">
              <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">
                {editingCategory ? 'Editar Categoria' : formData.categoria_pai_id ? 'Nova Subcategoria' : 'Nova Categoria'}
              </h2>
              <button onClick={closeModal} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
                <X className="w-5 h-5"/>
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Nome <span className="text-red-500">*</span>
                </label>
                <input required type="text" value={formData.nome}
                  onChange={e => setFormData({ ...formData, nome: e.target.value })}
                  className="input-field" placeholder="Ex: Smartphones"/>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Descrição</label>
                <textarea value={formData.descricao}
                  onChange={e => setFormData({ ...formData, descricao: e.target.value })}
                  className="input-field resize-none" rows={3} placeholder="Descrição da categoria"/>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Categoria Pai</label>
                <select value={formData.categoria_pai_id}
                  onChange={e => setFormData({ ...formData, categoria_pai_id: e.target.value })}
                  className="input-field">
                  <option value="">Nenhuma (Categoria Principal)</option>
                  {parentCategories
                    .filter(c => c.id !== editingCategory?.id)
                    .map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}
                </select>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="submit" className="btn-primary flex-1">
                  {editingCategory ? 'Salvar' : 'Criar'}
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
      {deleteId && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">
            <div className="bg-red-50 dark:bg-red-900/20 p-6 flex flex-col items-center text-center">
              <div className="w-14 h-14 bg-red-100 dark:bg-red-900/40 rounded-full flex items-center justify-center mb-3">
                <AlertTriangle className="w-7 h-7 text-red-500"/>
              </div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1">Excluir categoria?</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                <strong className="text-gray-700 dark:text-gray-200">{deleteName}</strong> será removida.<br/>
                Os produtos vinculados não serão afetados.
              </p>
            </div>
            <div className="p-4 flex gap-3">
              <button onClick={() => { setDeleteId(null); setDeleteName(''); }}
                className="flex-1 border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 py-2.5 rounded-xl font-semibold text-sm hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                Cancelar
              </button>
              <button onClick={handleDelete}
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

export default CategoriesList;
