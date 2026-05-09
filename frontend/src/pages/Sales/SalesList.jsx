import { useState, useEffect, useMemo } from 'react';
import { Plus, Search, Printer, Eye, Pencil, Trash2, FileText, TrendingUp, CreditCard } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { toast } from 'react-toastify';
import { usePermissions } from '../../hooks/usePermissions';

const fmt = (v) => `R$ ${parseFloat(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
const fmtDate = (d) => {
  if (!d) return '-';
  const parts = d.split('T')[0].split('-');
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
};

// Badge de status da venda
const StatusBadge = ({ status }) => {
  const map = {
    concluida:  { label: 'Concluída',  cls: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400' },
    pendente:   { label: 'Pendente',   cls: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-400' },
    cancelada:  { label: 'Cancelada',  cls: 'bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-400' },
  };
  const s = map[(status || 'concluida').toLowerCase()] || map.concluida;
  return (
    <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold ${s.cls}`}>
      {s.label}
    </span>
  );
};

// Badge de forma de pagamento
const PagamentoBadge = ({ forma, parcelas }) => {
  if (!forma) return <span className="text-gray-400 text-xs">—</span>;
  const normalizado = (forma || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const colorMap = {
    pix:           'bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-400',
    dinheiro:      'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400',
    debito:        'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400',
    credito:       'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-400',
    fiado:         'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-400',
    transferencia: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-400',
    boleto:        'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300',
  };
  const cls = colorMap[normalizado] || 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300';
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${cls}`}>
      <CreditCard className="w-3 h-3" />
      {forma}{parcelas > 1 ? ` ${parcelas}x` : ''}
    </span>
  );
};

const SalesList = () => {
  const [sales, setSales]           = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [loading, setLoading]       = useState(true);
  const [deleteId, setDeleteId]     = useState(null);
  const [viewSale, setViewSale]     = useState(null);
  const navigate = useNavigate();
  const { podeCancelar } = usePermissions();

  useEffect(() => { fetchSales(); }, []);

  const fetchSales = async () => {
    try {
      const r = await api.get('/sales');
      setSales(Array.isArray(r.data) ? r.data : r.data.vendas || []);
    } catch { toast.error('Erro ao carregar vendas'); }
    finally { setLoading(false); }
  };

  const filteredSales = useMemo(() => {
    return sales.filter(s => {
      const term = searchTerm.toLowerCase();
      const matchText =
        !term ||
        s.cliente_nome?.toLowerCase().includes(term) ||
        String(s.id).includes(term) ||
        s.forma_pagamento?.toLowerCase().includes(term) ||
        s.status?.toLowerCase().includes(term);
      const matchDate = !filterDate || (s.data_venda || '').startsWith(filterDate);
      return matchText && matchDate;
    });
  }, [sales, searchTerm, filterDate]);

  const totalFiltrado = useMemo(() =>
    filteredSales.reduce((t, s) => t + parseFloat(s.valor_total || 0), 0),
  [filteredSales]);

  const handlePrintReceipt = async (id) => {
    try {
      const r = await api.get(`/sales/receipt/${id}`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([r.data], { type: 'application/pdf' }));
      const win = window.open(url, '_blank');
      if (win) {
        win.onload = () => win.print();
      } else {
        const a = document.createElement('a');
        a.href = url;
        a.download = `recibo-${id}.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
      toast.success('Recibo aberto para impressão!');
    } catch { toast.error('Erro ao gerar recibo'); }
  };

  const [managerPassword, setManagerPassword] = useState('');

  const handleDelete = async (id) => {
    if (!managerPassword) {
      toast.error('A senha de autorização é obrigatória.');
      return;
    }
    try {
      await api.delete(`/sales/${id}`, { data: { manager_password: managerPassword } });
      setSales(prev => prev.filter(s => s.id !== id));
      toast.success('Venda excluída!');
      setDeleteId(null);
      setManagerPassword('');
    } catch (e) {
      toast.error(e.response?.data?.error || 'Erro ao excluir venda');
    }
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
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Vendas</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Gerencie suas vendas</p>
        </div>
        <button onClick={() => navigate('/app/sales/new')} className="btn-primary flex items-center gap-2">
          <Plus className="w-5 h-5"/>Nova Venda
        </button>
      </div>

      {/* Cards resumo */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm p-4 flex items-center gap-3">
          <div className="bg-green-500 rounded-lg p-2"><TrendingUp className="w-5 h-5 text-white"/></div>
          <div>
            <p className="text-lg font-bold text-gray-900 dark:text-gray-100">{fmt(totalFiltrado)}</p>
            <p className="text-xs text-gray-500">Total filtrado</p>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm p-4 flex items-center gap-3">
          <div className="bg-blue-500 rounded-lg p-2"><FileText className="w-5 h-5 text-white"/></div>
          <div>
            <p className="text-lg font-bold text-gray-900 dark:text-gray-100">{filteredSales.length}</p>
            <p className="text-xs text-gray-500">Vendas</p>
          </div>
        </div>
      </div>

      {/* Filtros */}
      <div className="card">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5"/>
            <input type="text" placeholder="Buscar por ID, cliente, pagamento ou status..."
              value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
              className="input-field pl-10"/>
          </div>
          <input type="date" value={filterDate} onChange={e => setFilterDate(e.target.value)}
            className="input-field w-full sm:w-48"/>
          {(searchTerm || filterDate) && (
            <button onClick={() => { setSearchTerm(''); setFilterDate(''); }}
              className="text-sm text-gray-500 hover:text-red-500 px-3 py-2 rounded-lg border border-gray-200 hover:border-red-300 transition-colors">
              Limpar
            </button>
          )}
        </div>
      </div>

      {/* Tabela */}
      <div className="card overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700 border-b dark:border-gray-600">
              <tr>
                {['ID', 'Cliente', 'Status', 'Pagamento', 'Total', 'Data', 'Ações'].map(h => (
                  <th key={h} className={`px-4 py-3 text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider ${h === 'Ações' ? 'text-right' : 'text-left'}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-100 dark:divide-gray-700">
              {filteredSales.map(sale => (
                <tr key={sale.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                  <td className="px-4 py-3 text-sm font-bold text-blue-600 dark:text-blue-400">#{sale.id}</td>
                  <td className="px-4 py-3">
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{sale.cliente_nome || 'Consumidor Final'}</p>
                    {sale.funcionario_nome && <p className="text-xs text-gray-400">{sale.funcionario_nome}</p>}
                  </td>
                  <td className="px-4 py-3"><StatusBadge status={sale.status} /></td>
                  <td className="px-4 py-3">
                    <PagamentoBadge forma={sale.forma_pagamento} parcelas={sale.parcelas} />
                    {sale.desconto > 0 && <span className="text-xs text-green-600 block mt-0.5">desc. {fmt(sale.desconto)}</span>}
                  </td>
                  <td className="px-4 py-3 text-sm font-semibold text-gray-900 dark:text-gray-100">{fmt(sale.valor_total)}</td>
                  <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">{fmtDate(sale.data_venda)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => setViewSale(sale)} title="Visualizar detalhes"
                        className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors">
                        <Eye className="w-4 h-4"/>
                      </button>
                      <button onClick={() => handlePrintReceipt(sale.id)} title="Imprimir recibo"
                        className="p-1.5 rounded-lg text-gray-400 hover:text-green-600 hover:bg-green-50 dark:hover:bg-green-900/30 transition-colors">
                        <Printer className="w-4 h-4"/>
                      </button>
                      {podeCancelar && (
                        <button onClick={() => navigate(`/app/sales/${sale.id}/edit`)} title="Editar venda"
                          className="p-1.5 rounded-lg text-gray-400 hover:text-yellow-600 hover:bg-yellow-50 dark:hover:bg-yellow-900/30 transition-colors">
                          <Pencil className="w-4 h-4"/>
                        </button>
                      )}
                      {podeCancelar && (
                        <button onClick={() => setDeleteId(sale.id)} title="Excluir venda"
                          className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors">
                          <Trash2 className="w-4 h-4"/>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {filteredSales.length === 0 && (
        <div className="card text-center py-12">
          <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4"/>
          <p className="text-gray-500">Nenhuma venda encontrada</p>
        </div>
      )}

      {/* Modal Visualizar */}
      {viewSale && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex justify-between items-start">
              <div>
                <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">Venda #{viewSale.id}</h2>
                <p className="text-sm text-gray-400">{fmtDate(viewSale.data_venda)}</p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={viewSale.status} />
                <button onClick={() => setViewSale(null)} className="text-gray-400 hover:text-gray-600 text-xl font-bold">✕</button>
              </div>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-gray-500">Cliente</span><span className="font-medium">{viewSale.cliente_nome || 'Consumidor Final'}</span></div>
              {viewSale.funcionario_nome && <div className="flex justify-between"><span className="text-gray-500">Vendedor</span><span className="font-medium">{viewSale.funcionario_nome}</span></div>}
              <div className="flex justify-between items-center">
                <span className="text-gray-500">Pagamento</span>
                <PagamentoBadge forma={viewSale.forma_pagamento} parcelas={viewSale.parcelas} />
              </div>
              {viewSale.desconto > 0 && <div className="flex justify-between"><span className="text-gray-500">Desconto</span><span className="font-medium text-green-600">- {fmt(viewSale.desconto)}</span></div>}
              <div className="flex justify-between font-bold text-base border-t dark:border-gray-600 pt-2 mt-2">
                <span>Total</span><span className="text-green-600">{fmt(viewSale.valor_total)}</span>
              </div>
              {viewSale.observacoes && (
                <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3 text-gray-600 dark:text-gray-300 text-xs">{viewSale.observacoes}</div>
              )}
            </div>
            <div className="flex gap-2 pt-2">
              <button onClick={() => { navigate(`/app/sales/${viewSale.id}/edit`); setViewSale(null); }}
                className="flex-1 py-2 rounded-lg border border-yellow-300 text-yellow-600 hover:bg-yellow-50 text-sm font-semibold flex items-center justify-center gap-1">
                <Pencil className="w-4 h-4"/>Editar
              </button>
              <button onClick={() => handlePrintReceipt(viewSale.id)}
                className="flex-1 py-2 rounded-lg border border-green-300 text-green-600 hover:bg-green-50 text-sm font-semibold flex items-center justify-center gap-1">
                <Printer className="w-4 h-4"/>Imprimir
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Exclusão */}
      {deleteId && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center space-y-4">
            <Trash2 className="w-12 h-12 text-red-500 mx-auto"/>
            <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">Excluir venda #{deleteId}?</h2>
            <p className="text-sm text-gray-500">
              Esta ação não pode ser desfeita. Por segurança, digite a senha de um gerente ou do proprietário para confirmar.
            </p>
            <input
              type="password"
              placeholder="Senha de autorização"
              className="input-field mt-3 text-center"
              value={managerPassword}
              onChange={e => setManagerPassword(e.target.value)}
            />
            <div className="flex gap-3 pt-2">
              <button onClick={() => { setDeleteId(null); setManagerPassword(''); }} className="flex-1 py-2 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-50 font-semibold text-sm">Cancelar</button>
              <button onClick={() => handleDelete(deleteId)} className="flex-1 py-2 rounded-lg bg-red-500 hover:bg-red-600 text-white font-semibold text-sm">Excluir</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default SalesList;
