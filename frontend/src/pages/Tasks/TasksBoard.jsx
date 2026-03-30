import { useState, useEffect, useCallback } from 'react';
import { Plus, CalendarCheck, Clock, User, Link2, AlertTriangle, Trash2, Edit, X, CheckCircle2, Circle, Loader2 } from 'lucide-react';
import api from '../../services/api';
import { toast } from 'react-toastify';

const COLUNAS = [
  { id: 'pendente',     label: 'Pendente',     color: 'bg-gray-100 dark:bg-gray-700/50',  dot: 'bg-gray-400',    accent: 'border-t-gray-400' },
  { id: 'em_andamento', label: 'Em Andamento', color: 'bg-blue-50 dark:bg-blue-900/20',   dot: 'bg-blue-500',    accent: 'border-t-blue-500' },
  { id: 'concluida',   label: 'Concluída',    color: 'bg-green-50 dark:bg-green-900/20', dot: 'bg-green-500',   accent: 'border-t-green-500' },
];

const PRIORIDADES = {
  urgente: { label: 'Urgente', cls: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' },
  alta:    { label: 'Alta',    cls: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400' },
  normal:  { label: 'Normal',  cls: 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400' },
  baixa:   { label: 'Baixa',   cls: 'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400' },
};

const emptyForm = { titulo: '', descricao: '', atribuido_a: '', os_id: '', status: 'pendente', prioridade: 'normal', data_vencimento: '' };

const TasksBoard = () => {
  const [tarefas, setTarefas] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [filterUser, setFilterUser] = useState('');

  const fetchTarefas = useCallback(async () => {
    try {
      const params = {};
      if (filterUser) params.atribuido_a = filterUser;
      const r = await api.get('/tasks', { params });
      setTarefas(r.data || []);
    } catch { toast.error('Erro ao carregar tarefas'); }
    finally { setLoading(false); }
  }, [filterUser]);

  const fetchEmployees = async () => {
    try { const r = await api.get('/employees'); setEmployees(r.data.funcionarios || r.data || []); } catch {}
  };

  useEffect(() => { fetchTarefas(); fetchEmployees(); }, [fetchTarefas]);

  const openNew = () => { setEditingTask(null); setForm(emptyForm); setShowModal(true); };
  const openEdit = (t) => {
    setEditingTask(t);
    setForm({
      titulo: t.titulo || '', descricao: t.descricao || '', atribuido_a: t.atribuido_a || '',
      os_id: t.os_id || '', status: t.status || 'pendente', prioridade: t.prioridade || 'normal',
      data_vencimento: t.data_vencimento || '',
    });
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, atribuido_a: form.atribuido_a || null, os_id: form.os_id || null, data_vencimento: form.data_vencimento || null };
      if (editingTask) {
        await api.put(`/tasks/${editingTask.id}`, payload);
        toast.success('Tarefa atualizada!');
      } else {
        await api.post('/tasks', payload);
        toast.success('Tarefa criada!');
      }
      setShowModal(false);
      fetchTarefas();
    } catch (err) { toast.error(err.response?.data?.error || 'Erro ao salvar'); }
    finally { setSaving(false); }
  };

  const handleStatusChange = async (taskId, newStatus) => {
    try {
      await api.patch(`/tasks/${taskId}/status`, { status: newStatus });
      setTarefas(prev => prev.map(t => t.id === taskId ? { ...t, status: newStatus } : t));
    } catch { toast.error('Erro ao atualizar status'); }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    try {
      await api.delete(`/tasks/${confirmDelete.id}`);
      toast.success('Tarefa removida');
      setConfirmDelete(null);
      fetchTarefas();
    } catch { toast.error('Erro ao excluir'); }
  };

  const isOverdue = (t) => t.data_vencimento && new Date(t.data_vencimento + 'T23:59') < new Date() && t.status !== 'concluida';

  const inp = "w-full border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white outline-none focus:border-blue-500 transition-colors";
  const lbl = "block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1";

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
    </div>
  );

  return (
    <div className="p-5 min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <CalendarCheck className="w-7 h-7 text-blue-500" />
            Agenda de Tarefas
          </h1>
          <p className="text-sm text-gray-400 mt-0.5">Gerencie as tarefas dos colaboradores</p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={filterUser} onChange={e => setFilterUser(e.target.value)}
            className="border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-white outline-none focus:border-blue-500"
          >
            <option value="">Todos os colaboradores</option>
            {employees.map(e => <option key={e.id} value={e.id}>{e.nome}</option>)}
          </select>
          <button onClick={openNew}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl font-semibold text-sm transition-colors">
            <Plus className="w-4 h-4" /> Nova Tarefa
          </button>
        </div>
      </div>

      {/* Totais rápidos */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {COLUNAS.map(col => (
          <div key={col.id} className={`rounded-xl p-4 border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800 flex items-center justify-between`}>
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">{col.label}</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-0.5">
                {tarefas.filter(t => t.status === col.id).length}
              </p>
            </div>
            <div className={`w-3 h-3 rounded-full ${col.dot}`} />
          </div>
        ))}
      </div>

      {/* Kanban */}
      <div className="grid grid-cols-3 gap-5">
        {COLUNAS.map(col => {
          const items = tarefas.filter(t => t.status === col.id);
          return (
            <div key={col.id} className={`rounded-2xl border-t-4 ${col.accent} bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 shadow-sm`}>
              <div className={`p-4 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between`}>
                <div className="flex items-center gap-2">
                  <div className={`w-2.5 h-2.5 rounded-full ${col.dot}`} />
                  <span className="font-semibold text-sm text-gray-800 dark:text-white">{col.label}</span>
                  <span className="text-xs bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 px-2 py-0.5 rounded-full">{items.length}</span>
                </div>
              </div>
              <div className="p-3 space-y-3 min-h-[200px]">
                {items.length === 0 && (
                  <div className="flex flex-col items-center justify-center h-20 text-gray-300 dark:text-gray-600">
                    <Circle className="w-6 h-6 mb-1" />
                    <p className="text-xs">Nenhuma tarefa</p>
                  </div>
                )}
                {items.map(task => (
                  <div key={task.id} className={`bg-gray-50 dark:bg-gray-700/50 rounded-xl p-3.5 border border-gray-100 dark:border-gray-600 hover:border-blue-300 dark:hover:border-blue-600 transition-all cursor-pointer group ${isOverdue(task) ? 'border-red-200 dark:border-red-700 bg-red-50/30 dark:bg-red-900/10' : ''}`}>
                    {/* Título + ações */}
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <p className={`text-sm font-semibold text-gray-800 dark:text-white leading-tight flex-1 ${task.status === 'concluida' ? 'line-through text-gray-400' : ''}`}>
                        {task.titulo}
                      </p>
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                        <button onClick={() => openEdit(task)} className="p-1 hover:bg-blue-100 dark:hover:bg-blue-900/40 rounded text-gray-400 hover:text-blue-600 transition-colors"><Edit className="w-3.5 h-3.5" /></button>
                        <button onClick={() => setConfirmDelete(task)} className="p-1 hover:bg-red-100 dark:hover:bg-red-900/40 rounded text-gray-400 hover:text-red-500 transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    </div>

                    {/* Descrição */}
                    {task.descricao && <p className="text-xs text-gray-400 dark:text-gray-500 mb-2 line-clamp-2">{task.descricao}</p>}

                    {/* Tags */}
                    <div className="flex items-center flex-wrap gap-1.5 mb-2">
                      {task.prioridade && task.prioridade !== 'normal' && (
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${PRIORIDADES[task.prioridade]?.cls || ''}`}>
                          {PRIORIDADES[task.prioridade]?.label}
                        </span>
                      )}
                      {task.os_id && (
                        <span className="text-[10px] font-medium flex items-center gap-0.5 text-blue-500 bg-blue-50 dark:bg-blue-900/30 px-2 py-0.5 rounded-full">
                          <Link2 className="w-2.5 h-2.5" /> {task.numero_os || `OS #${task.os_id}`}
                        </span>
                      )}
                      {isOverdue(task) && (
                        <span className="text-[10px] font-bold flex items-center gap-0.5 text-red-500 bg-red-50 dark:bg-red-900/30 px-2 py-0.5 rounded-full">
                          <AlertTriangle className="w-2.5 h-2.5" /> Atrasada
                        </span>
                      )}
                    </div>

                    {/* Footer */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-xs text-gray-400">
                        {task.atribuido_nome && (
                          <span className="flex items-center gap-1"><User className="w-3 h-3" />{task.atribuido_nome.split(' ')[0]}</span>
                        )}
                        {task.data_vencimento && (
                          <span className={`flex items-center gap-1 ${isOverdue(task) ? 'text-red-500 font-semibold' : ''}`}>
                            <Clock className="w-3 h-3" />
                            {new Date(task.data_vencimento + 'T00:00').toLocaleDateString('pt-BR')}
                          </span>
                        )}
                      </div>
                      {/* Botões de mover */}
                      <div className="flex items-center gap-1">
                        {COLUNAS.filter(c => c.id !== col.id).map(c => (
                          <button key={c.id} title={`Mover para ${c.label}`}
                            onClick={() => handleStatusChange(task.id, c.id)}
                            className={`text-[9px] rounded-md px-1.5 py-0.5 font-bold transition-colors ${c.color} text-gray-600 dark:text-gray-300 hover:opacity-80 border border-gray-200 dark:border-gray-600`}>
                            {c.label === 'Em Andamento' ? 'Iniciar' : c.label === 'Concluída' ? '✓' : '↩'}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal criar/editar tarefa */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-5 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-white">{editingTask ? 'Editar Tarefa' : 'Nova Tarefa'}</h3>
                <p className="text-blue-200 text-xs mt-0.5">{editingTask ? 'Altere os dados da tarefa' : 'Adicione uma nova tarefa à agenda'}</p>
              </div>
              <button onClick={() => setShowModal(false)} className="p-2 text-white/80 hover:text-white hover:bg-white/10 rounded-xl transition-colors"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSave} className="p-5 space-y-4">
              <div>
                <label className={lbl}>Título *</label>
                <input value={form.titulo} onChange={e => setForm(f => ({...f, titulo: e.target.value}))} required placeholder="Descreva a tarefa..." className={inp} />
              </div>
              <div>
                <label className={lbl}>Descrição</label>
                <textarea value={form.descricao} onChange={e => setForm(f => ({...f, descricao: e.target.value}))} rows={2} placeholder="Detalhes opcionais..." className={inp} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={lbl}>Responsável</label>
                  <select value={form.atribuido_a} onChange={e => setForm(f => ({...f, atribuido_a: e.target.value}))} className={inp}>
                    <option value="">Sem responsável</option>
                    {employees.map(e => <option key={e.id} value={e.id}>{e.nome}</option>)}
                  </select>
                </div>
                <div>
                  <label className={lbl}>Vencimento</label>
                  <input type="date" value={form.data_vencimento} onChange={e => setForm(f => ({...f, data_vencimento: e.target.value}))} className={inp} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={lbl}>Prioridade</label>
                  <select value={form.prioridade} onChange={e => setForm(f => ({...f, prioridade: e.target.value}))} className={inp}>
                    <option value="baixa">Baixa</option>
                    <option value="normal">Normal</option>
                    <option value="alta">Alta</option>
                    <option value="urgente">Urgente</option>
                  </select>
                </div>
                <div>
                  <label className={lbl}>Status</label>
                  <select value={form.status} onChange={e => setForm(f => ({...f, status: e.target.value}))} className={inp}>
                    <option value="pendente">Pendente</option>
                    <option value="em_andamento">Em Andamento</option>
                    <option value="concluida">Concluída</option>
                  </select>
                </div>
              </div>
              <div>
                <label className={lbl}>OS Associada (ID)</label>
                <input type="number" value={form.os_id} onChange={e => setForm(f => ({...f, os_id: e.target.value}))} placeholder="Ex: 42 (opcional)" className={inp} />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300 py-2.5 rounded-xl font-semibold text-sm hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                  Cancelar
                </button>
                <button type="submit" disabled={saving} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-xl font-semibold text-sm transition-colors flex items-center justify-center gap-2">
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                  {editingTask ? 'Salvar' : 'Criar Tarefa'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal confirmação de exclusão */}
      {confirmDelete && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[110] p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center">
            <div className="w-14 h-14 bg-red-100 dark:bg-red-900/40 rounded-full flex items-center justify-center mx-auto mb-3">
              <Trash2 className="w-7 h-7 text-red-500" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1">Excluir tarefa?</h3>
            <p className="text-sm text-gray-400 mb-4">Será removida permanentemente: <strong className="text-gray-700 dark:text-gray-200">"{confirmDelete.titulo}"</strong></p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmDelete(null)} className="flex-1 border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 py-2.5 rounded-xl font-semibold text-sm hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">Cancelar</button>
              <button onClick={handleDelete} className="flex-1 bg-red-500 hover:bg-red-600 text-white py-2.5 rounded-xl font-semibold text-sm transition-colors flex items-center justify-center gap-2">
                <Trash2 className="w-4 h-4" /> Excluir
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TasksBoard;
