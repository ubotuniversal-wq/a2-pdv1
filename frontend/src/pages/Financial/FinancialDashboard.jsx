import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  TrendingUp, TrendingDown, DollarSign, AlertTriangle,
  Clock, CheckCircle, Plus, ArrowRight, ChevronLeft, ChevronRight
} from 'lucide-react';
import api from '../../services/api';
import { toast } from 'react-toastify';

const fmtR$ = (v) => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const MESES = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];

const SummaryCard = ({ icon: Icon, title, value, sub, color, bg }) => (
  <div className={`rounded-2xl p-5 ${bg} border`}>
    <div className="flex items-center justify-between mb-3">
      <div className={`w-10 h-10 rounded-xl ${color} flex items-center justify-center`}>
        <Icon className="w-5 h-5 text-white"/>
      </div>
    </div>
    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{title}</p>
    <p className="text-2xl font-bold text-gray-900 dark:text-gray-100 mt-0.5">{fmtR$(value)}</p>
    {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
  </div>
);

const FinancialDashboard = () => {
  const navigate = useNavigate();
  const now = new Date();
  const [mes, setMes]     = useState(String(now.getMonth() + 1).padStart(2, '0'));
  const [ano, setAno]     = useState(String(now.getFullYear()));
  const [summary, setSummary]       = useState(null);
  const [chart, setChart]           = useState([]);
  const [cashFlow, setCashFlow]     = useState([]);
  const [loading, setLoading]       = useState(true);
  const [showQuickLaunch, setShowQuickLaunch] = useState(false);
  const [quickForm, setQuickForm]   = useState({ tipo: 'despesa', descricao: '', valor: '', data_vencimento: '' });

  useEffect(() => { fetchAll(); }, [mes, ano]);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [sumRes, chartRes, flowRes] = await Promise.all([
        api.get(`/financial/summary?mes=${mes}&ano=${ano}`),
        api.get('/financial/chart'),
        api.get(`/financial/cash-flow?mes=${mes}&ano=${ano}`),
      ]);
      setSummary(sumRes.data);
      setChart(chartRes.data);
      setCashFlow(flowRes.data.fluxo || []);
    } catch (e) {
      toast.error('Erro ao carregar dados financeiros');
    } finally {
      setLoading(false);
    }
  };

  const navMes = (dir) => {
    const d = new Date(parseInt(ano), parseInt(mes) - 1 + dir, 1);
    setMes(String(d.getMonth() + 1).padStart(2, '0'));
    setAno(String(d.getFullYear()));
  };

  const handleQuickSave = async (e) => {
    e.preventDefault();
    try {
      if (quickForm.tipo === 'despesa') {
        await api.post('/bills', {
          descricao: quickForm.descricao,
          valor: quickForm.valor,
          data_vencimento: quickForm.data_vencimento || new Date().toISOString().split('T')[0],
        });
      } else {
        await api.post('/receivables', {
          descricao: quickForm.descricao,
          valor: quickForm.valor,
          data_vencimento: quickForm.data_vencimento || new Date().toISOString().split('T')[0],
          categoria: 'Receita',
        });
      }
      toast.success('Lançamento criado!');
      setShowQuickLaunch(false);
      setQuickForm({ tipo: 'despesa', descricao: '', valor: '', data_vencimento: '' });
      fetchAll();
    } catch (e) {
      toast.error('Erro ao salvar lançamento');
    }
  };

  const mesLabel = `${MESES[parseInt(mes) - 1]}/${ano}`;
  const chartMax  = Math.max(...chart.map(m => Math.max(m.receita, m.despesa)), 1);

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-500"/>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <DollarSign className="w-7 h-7 text-green-500"/>Financeiro
          </h1>
          <p className="text-gray-500 text-sm mt-0.5">Controle completo de receitas e despesas</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-xl px-3 py-2">
            <button onClick={() => navMes(-1)} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg">
              <ChevronLeft className="w-4 h-4 text-gray-500"/>
            </button>
            <span className="text-sm font-semibold text-gray-700 dark:text-gray-300 w-20 text-center">{mesLabel}</span>
            <button onClick={() => navMes(1)} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg">
              <ChevronRight className="w-4 h-4 text-gray-500"/>
            </button>
          </div>
          <button onClick={() => setShowQuickLaunch(true)} className="btn-primary flex items-center gap-2">
            <Plus className="w-4 h-4"/>Lançamento Rápido
          </button>
        </div>
      </div>

      {/* Alertas de vencimento */}
      {summary?.vencidos?.qtd > 0 && (
        <div className="flex items-center gap-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4">
          <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0"/>
          <p className="text-sm text-red-700 dark:text-red-300">
            <span className="font-bold">{summary.vencidos.qtd} conta(s) vencida(s)</span>
            {' '} totalizando {fmtR$(summary.vencidos.total)} — requer atenção imediata.
          </p>
        </div>
      )}

      {/* 6 Cards de resumo */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <SummaryCard icon={TrendingUp}    title="Entradas do Mês"  value={summary?.entradas}          color="bg-green-500"  bg="bg-green-50 dark:bg-green-900/20 border-green-100 dark:border-green-900"/>
        <SummaryCard icon={TrendingDown}  title="Saídas do Mês"   value={summary?.saidas}            color="bg-red-500"    bg="bg-red-50 dark:bg-red-900/20 border-red-100 dark:border-red-900"/>
        <SummaryCard icon={DollarSign}    title="Saldo do Período" value={summary?.saldo}             color="bg-blue-500"   bg="bg-blue-50 dark:bg-blue-900/20 border-blue-100 dark:border-blue-900"/>
        <SummaryCard icon={Clock}         title="A Receber"        value={summary?.a_receber?.total}  color="bg-teal-500"   bg="bg-teal-50 dark:bg-teal-900/20 border-teal-100 dark:border-teal-900"  sub={`${summary?.a_receber?.qtd || 0} conta(s) pendente(s)`}/>
        <SummaryCard icon={AlertTriangle} title="A Pagar"          value={summary?.a_pagar?.total}    color="bg-orange-500" bg="bg-orange-50 dark:bg-orange-900/20 border-orange-100 dark:border-orange-900" sub={`${summary?.a_pagar?.qtd || 0} conta(s) pendente(s)`}/>
        <SummaryCard icon={CheckCircle}   title="Vencidos"         value={summary?.vencidos?.total}   color="bg-red-600"    bg="bg-red-50 dark:bg-red-900/20 border-red-100 dark:border-red-900" sub={`${summary?.vencidos?.qtd || 0} item(s)`}/>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Gráfico de barras: últimos 6 meses */}
        <div className="card">
          <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-4">Receitas × Despesas (6 meses)</h3>
          <div className="space-y-3">
            {chart.map((m, i) => (
              <div key={i} className="space-y-1">
                <div className="flex justify-between items-center text-xs text-gray-500">
                  <span>{m.label}</span>
                  <span className={m.lucro >= 0 ? 'text-green-600 font-semibold' : 'text-red-500 font-semibold'}>
                    {m.lucro >= 0 ? '+' : ''}{fmtR$(m.lucro)}
                  </span>
                </div>
                <div className="flex gap-1 h-3">
                  <div className="bg-green-400 rounded-sm" style={{ width: `${(m.receita / chartMax) * 100}%`, minWidth: m.receita > 0 ? '2px' : 0 }} title={`Receita: ${fmtR$(m.receita)}`}/>
                  <div className="bg-red-400 rounded-sm"   style={{ width: `${(m.despesa / chartMax) * 100}%`, minWidth: m.despesa > 0 ? '2px' : 0 }} title={`Despesa: ${fmtR$(m.despesa)}`}/>
                </div>
              </div>
            ))}
            <div className="flex gap-4 pt-2 text-xs text-gray-400">
              <span className="flex items-center gap-1"><span className="w-3 h-2 bg-green-400 rounded-sm inline-block"/>Receitas</span>
              <span className="flex items-center gap-1"><span className="w-3 h-2 bg-red-400 rounded-sm inline-block"/>Despesas</span>
            </div>
          </div>
        </div>

        {/* Extrato do mês */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">Extrato de {mesLabel}</h3>
            <span className="text-xs text-gray-400">{cashFlow.length} movimentações</span>
          </div>
          {cashFlow.length === 0 ? (
            <div className="text-center py-8 text-gray-400 text-sm">Nenhuma movimentação neste mês</div>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {cashFlow.slice(-10).map((m, i) => (
                <div key={i} className="flex items-center justify-between p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50">
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${m.tipo === 'entrada' ? 'bg-green-500' : 'bg-red-500'}`}/>
                    <div>
                      <p className="text-xs font-medium text-gray-700 dark:text-gray-300 truncate max-w-[140px]">{m.descricao}</p>
                      <p className="text-xs text-gray-400">{new Date(m.data + 'T12:00:00').toLocaleDateString('pt-BR')}</p>
                    </div>
                  </div>
                  <span className={`text-xs font-semibold ${m.tipo === 'entrada' ? 'text-green-600' : 'text-red-500'}`}>
                    {m.tipo === 'entrada' ? '+' : '-'}{fmtR$(m.valor)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Acesso rápido às seções */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: 'Contas a Receber', desc: `${summary?.a_receber?.qtd || 0} pendentes`, path: '/app/financial/receivables', color: 'border-teal-300 hover:border-teal-500 hover:bg-teal-50 dark:hover:bg-teal-900/20' },
          { label: 'Contas a Pagar',   desc: `${summary?.a_pagar?.qtd || 0} pendentes`,   path: '/app/financial/bills',       color: 'border-orange-300 hover:border-orange-500 hover:bg-orange-50 dark:hover:bg-orange-900/20' },
          { label: 'Fechamento de Caixa', desc: 'Controle diário',                          path: '/app/financial/cash-closing',color: 'border-blue-300 hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20' },
        ].map(({ label, desc, path, color }) => (
          <button key={path} onClick={() => navigate(path)}
            className={`card text-left border-2 transition-all ${color} group`}>
            <p className="font-semibold text-gray-800 dark:text-gray-200">{label}</p>
            <p className="text-sm text-gray-500 mt-0.5">{desc}</p>
            <ArrowRight className="w-4 h-4 text-gray-400 group-hover:translate-x-1 transition-transform mt-2"/>
          </button>
        ))}
      </div>

      {/* ── Modal Lançamento Rápido ── */}
      {showQuickLaunch && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-sm p-6 space-y-4">
            <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">Lançamento Rápido</h2>
            <form onSubmit={handleQuickSave} className="space-y-4">
              <div className="flex gap-2">
                {['despesa','receita'].map(t => (
                  <button key={t} type="button" onClick={() => setQuickForm(f => ({...f, tipo: t}))}
                    className={`flex-1 py-2 rounded-xl text-sm font-semibold border transition-all ${
                      quickForm.tipo === t
                        ? t === 'despesa' ? 'bg-red-500 text-white border-red-500' : 'bg-green-500 text-white border-green-500'
                        : 'border-gray-300 text-gray-600 dark:text-gray-300 dark:border-gray-600'
                    }`}>
                    {t === 'despesa' ? '🔴 Despesa' : '🟢 Receita'}
                  </button>
                ))}
              </div>
              <input required placeholder="Descrição *" value={quickForm.descricao}
                onChange={e => setQuickForm(f => ({...f, descricao: e.target.value}))}
                className="input-field w-full"/>
              <input required type="number" step="0.01" placeholder="Valor *" value={quickForm.valor}
                onChange={e => setQuickForm(f => ({...f, valor: e.target.value}))}
                className="input-field w-full"/>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Data vencimento</label>
                <input type="date" value={quickForm.data_vencimento}
                  onChange={e => setQuickForm(f => ({...f, data_vencimento: e.target.value}))}
                  className="input-field w-full"/>
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setShowQuickLaunch(false)}
                  className="flex-1 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 text-sm font-semibold">
                  Cancelar
                </button>
                <button type="submit" className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold">
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default FinancialDashboard;
