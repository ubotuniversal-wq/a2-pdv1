import { useState, useEffect } from 'react';
import { Plus, Search, Edit, Trash2, Smartphone, AlertTriangle, Eye, X, Monitor } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { toast } from 'react-toastify';

const DeviceList = () => {
  const [devices, setDevices]       = useState([]);
  const [filtered, setFiltered]     = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading]       = useState(true);
  const [viewDevice, setViewDevice] = useState(null);   // modal visualizar
  const [confirmDelete, setConfirmDelete] = useState(null); // { id, nome }
  const navigate = useNavigate();

  const fmt = (v) => parseFloat(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 });

  useEffect(() => { fetchDevices(); }, []);

  useEffect(() => {
    const f = devices.filter(d =>
      !searchTerm ||
      d.modelo?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      d.marca?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      d.imei?.includes(searchTerm)
    );
    setFiltered(f);
  }, [searchTerm, devices]);

  const fetchDevices = async () => {
    try {
      const r = await api.get('/devices');
      const data = r.data.aparelhos || r.data || [];
      setDevices(data);
      setFiltered(data);
    } catch { toast.error('Erro ao carregar aparelhos'); }
    finally { setLoading(false); }
  };

  const handleDeleteConfirm = async () => {
    if (!confirmDelete) return;
    try {
      await api.delete(`/devices/${confirmDelete.id}`);
      toast.success('Aparelho removido!');
      setConfirmDelete(null);
      fetchDevices();
    } catch { toast.error('Erro ao deletar aparelho'); setConfirmDelete(null); }
  };

  const handleToggleVitrine = async (d, e) => {
    e.stopPropagation();
    try {
      const r = await api.patch(`/devices/${d.id}/vitrine`);
      const novoValor = r.data.na_vitrine;
      // Atualiza estado local sem recarregar tudo
      setDevices(prev => prev.map(x => x.id === d.id ? { ...x, na_vitrine: novoValor } : x));
      if (viewDevice?.id === d.id) setViewDevice(prev => ({ ...prev, na_vitrine: novoValor }));
      toast.success(novoValor ? '✅ Aparelho adicionado à vitrine!' : 'Aparelho removido da vitrine');
    } catch { toast.error('Erro ao atualizar vitrine'); }
  };

  const totalInvestido = devices.reduce((s, d) => s + (parseFloat(d.preco_compra) || 0), 0);
  const totalVenda     = devices.reduce((s, d) => s + (parseFloat(d.preco_venda) || 0), 0);
  const lucroTotal     = totalVenda - totalInvestido;

  if (loading) return (
    <div className="flex items-center justify-center h-96">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"/>
    </div>
  );

  return (
    <div className="space-y-4">

      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <Smartphone className="w-6 h-6 text-teal-500"/>Aparelhos
          </h1>
          <p className="text-gray-500 text-sm">Estoque de aparelhos cadastrados</p>
        </div>
        <button onClick={() => navigate('/app/devices/new')} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4"/>Lançar Aparelho
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <div className="card p-4 text-center">
          <p className="text-xs text-gray-500 mb-1">Aparelhos Cadastrados</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{devices.length}</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-xs text-gray-500 mb-1">Total Investido</p>
          <p className="text-xl font-bold text-red-500">R$ {fmt(totalInvestido)}</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-xs text-gray-500 mb-1">Lucro Previsto</p>
          <p className={`text-xl font-bold ${lucroTotal >= 0 ? 'text-teal-500' : 'text-red-500'}`}>R$ {fmt(lucroTotal)}</p>
        </div>
      </div>

      {/* Busca */}
      <div className="card p-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"/>
          <input type="text" placeholder="Buscar por modelo, marca ou IMEI..."
            value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
            className="input-field pl-9 text-sm"/>
        </div>
      </div>

      {/* Tabela */}
      <div className="card overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700 border-b dark:border-gray-600">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Aparelho</th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase">Condição</th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase">Bateria</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase">Compra</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase">Venda</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase">Margem</th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase">Status</th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase">Vitrine</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase">Ações</th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-100 dark:divide-gray-700">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-gray-400">
                    <Smartphone className="w-10 h-10 mx-auto mb-2 opacity-30"/>
                    <p className="text-sm">Nenhum aparelho cadastrado</p>
                    <button onClick={() => navigate('/app/devices/new')} className="mt-3 text-primary-600 text-sm hover:underline">
                      + Lançar primeiro aparelho
                    </button>
                  </td>
                </tr>
              ) : filtered.map(d => {
                const compra  = parseFloat(d.preco_compra) || 0;
                const venda   = parseFloat(d.preco_venda) || 0;
                const margem  = compra > 0 ? (((venda - compra) / compra) * 100).toFixed(1) : null;
                const bateria = parseInt(d.saude_bateria);

                return (
                  <tr key={d.id}
                    className="hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer transition-colors"
                    onClick={() => setViewDevice(d)}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {/* Mini-foto */}
                        <div className="w-10 h-10 rounded-lg overflow-hidden flex-shrink-0 bg-gray-100 dark:bg-gray-700 flex items-center justify-center border border-gray-200 dark:border-gray-600">
                          {d.imagem_url
                            ? <img src={d.imagem_url} alt={`${d.marca} ${d.modelo}`} className="w-full h-full object-cover"/>
                            : <Smartphone className="w-5 h-5 text-gray-400"/>}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{d.marca} {d.modelo}</p>
                          <p className="text-xs text-gray-400">
                            {[d.armazenamento, d.ram, d.cor].filter(Boolean).join(' · ')}
                            {d.imei && <span className="ml-1">· IMEI: {d.imei}</span>}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${d.condicao === 'NOVO' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>
                        {d.condicao || '—'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      {bateria ? (
                        <span className={`text-xs font-semibold ${bateria >= 80 ? 'text-green-600' : bateria >= 60 ? 'text-yellow-600' : 'text-red-500'}`}>
                          {bateria}%
                        </span>
                      ) : <span className="text-gray-400 text-xs">—</span>}
                    </td>
                    <td className="px-4 py-3 text-right text-sm text-gray-700 dark:text-gray-300">R$ {fmt(compra)}</td>
                    <td className="px-4 py-3 text-right text-sm font-medium text-teal-600">R$ {fmt(venda)}</td>
                    <td className="px-4 py-3 text-right">
                      {margem !== null && (
                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${parseFloat(margem) >= 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                          {margem}%
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-green-100 text-green-700">ATIVO</span>
                    </td>
                    {/* Toggle Vitrine */}
                    <td className="px-4 py-3 text-center" onClick={e => e.stopPropagation()}>
                      <button
                        onClick={(e) => handleToggleVitrine(d, e)}
                        title={d.na_vitrine ? 'Remover da vitrine' : 'Publicar na vitrine'}
                        className={`relative inline-flex items-center h-5 w-9 rounded-full transition-colors focus:outline-none
                          ${d.na_vitrine ? 'bg-teal-500' : 'bg-gray-300 dark:bg-gray-600'}`}>
                        <span className={`inline-block w-4 h-4 bg-white rounded-full shadow transform transition-transform
                          ${d.na_vitrine ? 'translate-x-4' : 'translate-x-0.5'}`}/>
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right" onClick={e => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1">
                        {/* 👁️ Visualizar */}
                        <button onClick={() => setViewDevice(d)} title="Ver detalhes"
                          className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors">
                          <Eye className="w-4 h-4"/>
                        </button>
                        {/* ✏️ Editar */}
                        <button onClick={() => navigate(`/app/devices/${d.id}/edit`)} title="Editar"
                          className="p-1.5 rounded-lg text-gray-400 hover:text-yellow-600 hover:bg-yellow-50 dark:hover:bg-yellow-900/30 transition-colors">
                          <Edit className="w-4 h-4"/>
                        </button>
                        {/* 🗑️ Excluir */}
                        <button onClick={() => setConfirmDelete({ id: d.id, nome: `${d.marca} ${d.modelo}` })} title="Excluir"
                          className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors">
                          <Trash2 className="w-4 h-4"/>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ══ MODAL VISUALIZAR ══ */}
      {viewDevice && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
            {/* Header */}
            <div className="bg-gradient-to-br from-teal-600 to-teal-700 p-6 flex items-center gap-4">
              {/* Foto ou ícone */}
              <div className="w-16 h-16 rounded-xl overflow-hidden flex-shrink-0 bg-white/20 flex items-center justify-center border-2 border-white/30">
                {viewDevice.imagem_url
                  ? <img src={viewDevice.imagem_url} alt={`${viewDevice.marca} ${viewDevice.modelo}`} className="w-full h-full object-cover"/>
                  : <Smartphone className="w-8 h-8 text-white"/>}
              </div>
              <div className="flex-1">
                <h2 className="text-xl font-bold text-white">{viewDevice.marca} {viewDevice.modelo}</h2>
                <div className="flex items-center gap-2 mt-1">
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${viewDevice.condicao === 'NOVO' ? 'bg-green-200 text-green-800' : 'bg-orange-200 text-orange-800'}`}>
                    {viewDevice.condicao || '—'}
                  </span>
                  <span className="text-teal-200 text-xs">ATIVO</span>
                </div>
              </div>
              <button onClick={() => setViewDevice(null)} className="text-white/70 hover:text-white">
                <X className="w-5 h-5"/>
              </button>
            </div>
            {/* Foto grande se existir */}
            {viewDevice.imagem_url && (
              <div className="px-6 pt-4">
                <img src={viewDevice.imagem_url} alt={`${viewDevice.marca} ${viewDevice.modelo}`}
                  className="w-full h-40 object-contain rounded-xl border border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-900"/>
              </div>
            )}

            {/* Corpo */}
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                {viewDevice.armazenamento && (
                  <div><p className="text-xs text-gray-400 mb-0.5">Armazenamento</p>
                    <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">{viewDevice.armazenamento}</p></div>
                )}
                {viewDevice.ram && (
                  <div><p className="text-xs text-gray-400 mb-0.5">RAM</p>
                    <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">{viewDevice.ram}</p></div>
                )}
                {viewDevice.cor && (
                  <div><p className="text-xs text-gray-400 mb-0.5">Cor</p>
                    <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">{viewDevice.cor}</p></div>
                )}
                {viewDevice.saude_bateria && (
                  <div><p className="text-xs text-gray-400 mb-0.5">Saúde da Bateria</p>
                    <p className={`text-sm font-semibold ${parseInt(viewDevice.saude_bateria) >= 80 ? 'text-green-600' : parseInt(viewDevice.saude_bateria) >= 60 ? 'text-yellow-600' : 'text-red-500'}`}>
                      {viewDevice.saude_bateria}%
                    </p></div>
                )}
                {viewDevice.imei && (
                  <div className="col-span-2"><p className="text-xs text-gray-400 mb-0.5">IMEI</p>
                    <p className="text-sm font-mono text-gray-800 dark:text-gray-200">{viewDevice.imei}</p></div>
                )}
              </div>

              {/* Financeiro */}
              <div className="bg-gray-50 dark:bg-gray-700/40 rounded-xl p-4 grid grid-cols-3 gap-3 text-center">
                <div>
                  <p className="text-xs text-gray-400 mb-0.5">Compra</p>
                  <p className="text-sm font-bold text-gray-700 dark:text-gray-200">R$ {fmt(viewDevice.preco_compra)}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400 mb-0.5">Venda</p>
                  <p className="text-sm font-bold text-teal-600">R$ {fmt(viewDevice.preco_venda)}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400 mb-0.5">Margem</p>
                  {(() => {
                    const c = parseFloat(viewDevice.preco_compra) || 0;
                    const v = parseFloat(viewDevice.preco_venda) || 0;
                    const m = c > 0 ? (((v - c) / c) * 100).toFixed(1) : null;
                    return m ? (
                      <p className={`text-sm font-bold ${parseFloat(m) >= 0 ? 'text-green-600' : 'text-red-500'}`}>{m}%</p>
                    ) : <p className="text-sm text-gray-400">—</p>;
                  })()}
                </div>
              </div>

              {viewDevice.observacoes && (
                <div className="bg-gray-50 dark:bg-gray-700/40 rounded-lg p-3">
                  <p className="text-xs text-gray-400 mb-0.5">Observações</p>
                  <p className="text-sm text-gray-700 dark:text-gray-300">{viewDevice.observacoes}</p>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t dark:border-gray-700 flex gap-3">
              <button onClick={() => { setViewDevice(null); navigate(`/app/devices/${viewDevice.id}/edit`); }}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-semibold text-sm border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                <Edit className="w-4 h-4"/> Editar
              </button>
              <button onClick={() => setViewDevice(null)}
                className="px-5 py-2.5 rounded-xl font-semibold text-sm text-gray-400 hover:text-gray-600 transition-colors">
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══ MODAL CONFIRMAR EXCLUSÃO ══ */}
      {confirmDelete && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">
            <div className="bg-red-50 dark:bg-red-900/20 p-6 flex flex-col items-center text-center">
              <div className="w-14 h-14 bg-red-100 dark:bg-red-900/40 rounded-full flex items-center justify-center mb-3">
                <AlertTriangle className="w-7 h-7 text-red-500"/>
              </div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1">Excluir aparelho?</h3>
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

export default DeviceList;
