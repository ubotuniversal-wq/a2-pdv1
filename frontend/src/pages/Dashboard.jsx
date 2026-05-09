import { useState, useEffect, useCallback, useRef } from 'react';
import {
  Package, DollarSign, ShoppingCart, AlertTriangle, Users,
  Wrench, ClipboardList, Monitor, RefreshCw, TrendingUp, TrendingDown, Minus, ShieldAlert
} from 'lucide-react';

import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { toast } from 'react-toastify';
import SalesChart from '../components/Charts/SalesChart';
import StockChart from '../components/Charts/StockChart';
import FinancialChart from '../components/Charts/FinancialChart';

// Skeleton de card reutilizável
const CardSkeleton = () => (
  <div className="card bg-white dark:bg-gray-800 rounded-xl shadow-sm p-4 flex items-center gap-3 border border-gray-100 dark:border-gray-700 animate-pulse">
    <div className="w-9 h-9 rounded-lg bg-gray-200 dark:bg-gray-700 flex-shrink-0" />
    <div className="flex-1 space-y-2">
      <div className="h-5 w-16 bg-gray-200 dark:bg-gray-700 rounded" />
      <div className="h-3 w-24 bg-gray-200 dark:bg-gray-700 rounded" />
    </div>
  </div>
);

// Badge de variação percentual
const VariacaoBadge = ({ valor }) => {
  if (valor === null || valor === undefined) return null;
  const num = parseFloat(valor);
  if (num > 0) return (
    <span className="flex items-center gap-0.5 text-xs font-semibold text-green-600 bg-green-50 dark:bg-green-900/30 dark:text-green-400 px-1.5 py-0.5 rounded-full">
      <TrendingUp className="w-3 h-3" /> +{num}%
    </span>
  );
  if (num < 0) return (
    <span className="flex items-center gap-0.5 text-xs font-semibold text-red-500 bg-red-50 dark:bg-red-900/30 dark:text-red-400 px-1.5 py-0.5 rounded-full">
      <TrendingDown className="w-3 h-3" /> {num}%
    </span>
  );
  return (
    <span className="flex items-center gap-0.5 text-xs font-semibold text-gray-400 bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded-full">
      <Minus className="w-3 h-3" /> 0%
    </span>
  );
};

const POLLING_INTERVAL_MS = 5 * 60 * 1000; // 5 minutos

const Dashboard = () => {
  const navigate = useNavigate();
  const [period, setPeriod] = useState('monthly');
  const [salesData, setSalesData] = useState(null);
  const [stockData, setStockData] = useState(null);
  const [financialData, setFinancialData] = useState(null);
  const [stats, setStats] = useState({
    totalVendas: 0,
    produtosEstoque: 0,
    faturamento: 0,
    estoqueValor: 0,
    totalClientes: 0,
    totalServicos: 0,
    totalOrdens: 0,
    totalGarantias: 0,
    receitaDia: 0,
    despesaDia: 0,
    lucroDia: 0,
    lucroSemana: 0,
    ticketMedioDia: 0,
    ticketMedioSemana: 0,
    variacaoReceita: null,
    variacaoVendas: null,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [userName, setUserName] = useState('');
  const [garantiasVencendo, setGarantiasVencendo] = useState([]);
  const pollingRef = useRef(null);


  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    setUserName(user.nome || user.name || 'Usuário');
  }, []);

  const fetchDashboardData = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      else setRefreshing(true);

      const [salesRes, stockRes, financialRes] = await Promise.all([
        api.get(`/analytics/sales?period=${period}`),
        api.get('/analytics/stock'),
        api.get(`/analytics/financial?period=${period}`),
      ]);

      setSalesData(salesRes.data);
      setStockData(stockRes.data);
      setFinancialData(financialRes.data);

      const fin = financialRes.data;
      const sal = salesRes.data;
      const stk = stockRes.data;

      // Variação de vendas: quantidade atual vs anterior
      const vendasAtual = sal.resumo?.total_vendas || 0;
      const vendasAnterior = sal.resumo_anterior?.total_vendas || 0;
      const variacaoVendas = vendasAnterior > 0
        ? parseFloat(((vendasAtual - vendasAnterior) / vendasAnterior * 100).toFixed(1))
        : null;

      setStats({
        totalVendas: vendasAtual,
        produtosEstoque: stk.estatisticas?.total_produtos || 0,
        faturamento: sal.resumo?.receita_total || 0,
        estoqueValor: stk.estatisticas?.valor_total_estoque || 0,
        totalClientes: fin.total_clientes || 0,
        totalServicos: fin.total_servicos || 0,
        totalOrdens: fin.total_ordens || 0,
        totalGarantias: fin.total_garantias || 0,
        receitaDia: fin.receita_dia || 0,
        despesaDia: fin.despesa_dia || 0,
        lucroDia: fin.lucro_dia || 0,
        lucroSemana: fin.lucro_semana || 0,
        ticketMedioDia: fin.ticket_medio_dia || 0,
        ticketMedioSemana: fin.ticket_medio_semana || 0,
        variacaoReceita: fin.variacao_receita ?? null,
        variacaoVendas,
      });

      setLastUpdate(new Date());

      // Buscar garantias vencendo em até 7 dias
      try {
        const gRes = await api.get('/warranties', { params: { status: 'ativa' } });
        const hoje = new Date();
        const vencendo = (gRes.data || []).filter(g => {
          if (!g.data_fim) return false;
          const dias = Math.ceil((new Date(g.data_fim) - hoje) / 86400000);
          return dias >= 0 && dias <= 7;
        });
        setGarantiasVencendo(vencendo);
      } catch {}
    } catch (error) {

      console.error('Erro ao carregar dashboard:', error);
      toast.error('Erro ao carregar dados do dashboard');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [period]);

  // Carrega ao montar e ao trocar período
  useEffect(() => {
    fetchDashboardData(false);
  }, [fetchDashboardData]);

  // Polling automático a cada 5 minutos
  useEffect(() => {
    pollingRef.current = setInterval(() => {
      fetchDashboardData(true);
    }, POLLING_INTERVAL_MS);
    return () => clearInterval(pollingRef.current);
  }, [fetchDashboardData]);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Bom dia';
    if (hour < 18) return 'Boa tarde';
    return 'Boa noite';
  };

  const formatCurrency = (value) =>
    `R$ ${parseFloat(value || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;

  const formatTime = (date) => date
    ? date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
    : '--:--';

  // Atalhos rápidos — BUG 5 corrigido (sem duplicatas)
  const shortcuts = [
    { label: 'Produtos', icon: Package, color: 'text-yellow-500', bg: 'bg-yellow-50 hover:bg-yellow-100 dark:bg-yellow-900/20 dark:hover:bg-yellow-900/40', path: '/app/stock', key: 'F2' },
    { label: 'Nova Venda', icon: ShoppingCart, color: 'text-red-500', bg: 'bg-red-50 hover:bg-red-100 dark:bg-red-900/20 dark:hover:bg-red-900/40', path: '/app/sales', key: 'F3' },
    { label: 'Ordens de Serviço', icon: ClipboardList, color: 'text-green-600', bg: 'bg-green-50 hover:bg-green-100 dark:bg-green-900/20 dark:hover:bg-green-900/40', path: '/app/service-orders', key: 'F4' },
    { label: 'Clientes', icon: Users, color: 'text-blue-500', bg: 'bg-blue-50 hover:bg-blue-100 dark:bg-blue-900/20 dark:hover:bg-blue-900/40', path: '/app/clients', key: 'F6' },
  ];

  // Cards de estatísticas com variação
  const systemStats = [
    { label: 'Clientes', value: stats.totalClientes, color: 'bg-blue-500', icon: Users, variacao: null },
    { label: 'Produtos em Estoque', value: stats.produtosEstoque, color: 'bg-yellow-500', icon: Package, variacao: null },
    { label: 'Serviços Concluídos', value: stats.totalServicos, color: 'bg-teal-500', icon: Wrench, variacao: null },
    { label: 'Ordens de Serviço', value: stats.totalOrdens, color: 'bg-purple-500', icon: ClipboardList, variacao: null },
    { label: 'Garantias', value: stats.totalGarantias, color: 'bg-gray-600', icon: Monitor, variacao: null },
    { label: 'Vendas no Período', value: stats.totalVendas, color: 'bg-red-400', icon: ShoppingCart, variacao: stats.variacaoVendas },
    { label: 'Receita do Dia', value: formatCurrency(stats.receitaDia), color: 'bg-green-500', icon: DollarSign, variacao: null },
    { label: 'Despesa do Dia', value: formatCurrency(stats.despesaDia), color: 'bg-red-500', icon: DollarSign, variacao: null },
    { label: 'Lucro do Dia', value: formatCurrency(stats.lucroDia), color: stats.lucroDia >= 0 ? 'bg-blue-400' : 'bg-red-400', icon: DollarSign, variacao: null },
    { label: 'Lucro da Semana', value: formatCurrency(stats.lucroSemana), color: stats.lucroSemana >= 0 ? 'bg-teal-400' : 'bg-red-400', icon: DollarSign, variacao: null },
    { label: 'Ticket Médio Dia', value: formatCurrency(stats.ticketMedioDia), color: 'bg-gray-500', icon: DollarSign, variacao: null },
    { label: 'Faturamento Período', value: formatCurrency(stats.faturamento), color: 'bg-indigo-400', icon: DollarSign, variacao: stats.variacaoReceita },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Dashboard</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
            {getGreeting()}, {userName}!
          </p>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="text-xs text-gray-400 dark:text-gray-500 whitespace-nowrap">
            {lastUpdate ? `Atualizado às ${formatTime(lastUpdate)}` : ''}
          </span>
          <button
            onClick={() => fetchDashboardData(true)}
            disabled={refreshing}
            title="Atualizar dados"
            className="p-2 rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 transition-all disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 text-gray-500 dark:text-gray-400 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="input-field w-full sm:w-auto"
          >
            <option value="daily">Diário</option>
            <option value="weekly">Semanal</option>
            <option value="monthly">Mensal</option>
          </select>
        </div>
      </div>

      {/* Atalhos Rápidos */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {shortcuts.map((s) => (
          <button
            key={s.label}
            onClick={() => navigate(s.path)}
            className={`${s.bg} rounded-xl p-5 flex flex-col items-center gap-3 transition-all shadow-sm hover:shadow-md border border-gray-100 dark:border-gray-700`}
          >
            <s.icon className={`w-10 h-10 ${s.color}`} />
            <span className={`font-semibold text-sm ${s.color}`}>{s.label}</span>
            <span className="text-xs text-gray-400">{s.key}</span>
          </button>
        ))}
      </div>

      {/* Alerta de Garantias vencendo */}
      {garantiasVencendo.length > 0 && (
        <div className="card bg-amber-50 dark:bg-amber-900/20 border-l-4 border-amber-500 cursor-pointer hover:bg-amber-100 dark:hover:bg-amber-900/30 transition-colors"
          onClick={() => navigate('/app/garantias')}>
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" />
            <div className="flex-1">
              <h3 className="font-semibold text-amber-800 dark:text-amber-300">⚠️ Garantias vencendo em breve</h3>
              <p className="text-sm text-amber-700 dark:text-amber-400 mt-1">
                <strong>{garantiasVencendo.length}</strong> garantia(s) vencem nos próximos 7 dias
              </p>
              <ul className="mt-2 space-y-1">
                {garantiasVencendo.slice(0, 3).map((g, i) => {
                  const dias = Math.ceil((new Date(g.data_fim) - new Date()) / 86400000);
                  return (
                    <li key={i} className="text-sm text-amber-700 dark:text-amber-400">
                      • <strong>{g.numero_garantia}</strong> {g.cliente_nome ? `— ${g.cliente_nome}` : ''}: vence em <strong>{dias} dia(s)</strong>
                    </li>
                  );
                })}
              </ul>
              <p className="text-xs text-amber-600 dark:text-amber-500 mt-2 font-semibold">Clique para gerenciar garantias →</p>
            </div>
          </div>
        </div>
      )}

      {/* Alerta Estoque Baixo */}

      {stockData?.estoque_baixo && stockData.estoque_baixo.length > 0 && (
        <div className="card bg-yellow-50 dark:bg-yellow-900/20 border-l-4 border-yellow-500">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-yellow-600 mt-0.5 flex-shrink-0" />
            <div>
              <h3 className="font-semibold text-yellow-800 dark:text-yellow-300">Alerta de Estoque Baixo</h3>
              <p className="text-sm text-yellow-700 dark:text-yellow-400 mt-1">
                {stockData.estoque_baixo.length} produto(s) com estoque baixo (menos de 5 unidades)
              </p>
              <ul className="mt-2 space-y-1">
                {stockData.estoque_baixo.slice(0, 3).map((produto, index) => (
                  <li key={index} className="text-sm text-yellow-700 dark:text-yellow-400">
                    • {produto.produto}: <strong>{produto.quantidade}</strong> unidade(s)
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Estatísticas do Sistema */}
      <div>
        <h2 className="text-lg font-semibold text-gray-700 dark:text-gray-300 mb-3">Estatísticas do Sistema</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {loading
            ? Array.from({ length: 12 }).map((_, i) => <CardSkeleton key={i} />)
            : systemStats.map((stat) => (
              <div
                key={stat.label}
                className="card bg-white dark:bg-gray-800 rounded-xl shadow-sm p-4 flex items-center gap-3 border border-gray-100 dark:border-gray-700"
              >
                <div className={`${stat.color} rounded-lg p-2 flex-shrink-0`}>
                  <stat.icon className="w-5 h-5 text-white" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <p className="text-lg font-bold text-gray-900 dark:text-gray-100 leading-tight truncate">
                      {stat.value}
                    </p>
                    {stat.variacao !== null && <VariacaoBadge valor={stat.variacao} />}
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 leading-tight">{stat.label}</p>
                </div>
              </div>
            ))
          }
        </div>
      </div>

      {/* Gráficos */}
      <div>
        <h2 className="text-lg font-semibold text-gray-700 dark:text-gray-300 mb-3">Gráficos</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card">
            {loading
              ? <div className="h-[300px] bg-gray-100 dark:bg-gray-700 rounded-lg animate-pulse" />
              : <SalesChart data={salesData} />
            }
          </div>
          <div className="card">
            {loading
              ? <div className="h-[300px] bg-gray-100 dark:bg-gray-700 rounded-lg animate-pulse" />
              : <StockChart data={stockData} />
            }
          </div>
          <div className="card lg:col-span-2">
            {loading
              ? <div className="h-[300px] bg-gray-100 dark:bg-gray-700 rounded-lg animate-pulse" />
              : <FinancialChart data={financialData} />
            }
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
