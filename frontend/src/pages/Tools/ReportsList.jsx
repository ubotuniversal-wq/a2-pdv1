import { useState, useEffect, useCallback } from 'react';
import { FileText, Download, BarChart3, TrendingUp, DollarSign, Package, Users,
         ChevronLeft, ChevronRight, FileDown } from 'lucide-react';
import api from '../../services/api';
import { toast } from 'react-toastify';

// ─── Helpers ────────────────────────────────────────────────────────────────
const fmtBRL = (v) => `R$ ${Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
const fmtDate = (d) => d ? new Date(d + 'T12:00:00').toLocaleDateString('pt-BR') : '-';

// Obter range de datas de uma semana ISO (ex: 2026-W11)
const getWeekRange = (weekStr) => {
  const [year, wPart] = weekStr.split('-W');
  const week = parseInt(wPart);
  const jan4 = new Date(parseInt(year), 0, 4);
  const dayOfWeek = jan4.getDay() || 7;
  const firstMonday = new Date(jan4);
  firstMonday.setDate(jan4.getDate() - dayOfWeek + 1 + (week - 1) * 7);
  const sunday = new Date(firstMonday);
  sunday.setDate(firstMonday.getDate() + 6);
  const fmt = (d) => d.toISOString().split('T')[0];
  return { inicio: fmt(firstMonday), fim: fmt(sunday), mon: firstMonday, sun: sunday };
};

// Obter semana ISO atual
const getCurrentWeek = () => {
  const d = new Date();
  const day = d.getDay() || 7;
  d.setDate(d.getDate() - day + 1);
  const jan4 = new Date(d.getFullYear(), 0, 4);
  const dayJan4 = jan4.getDay() || 7;
  const firstMonday = new Date(jan4);
  firstMonday.setDate(jan4.getDate() - dayJan4 + 1);
  const week = Math.ceil((d - firstMonday) / (7 * 86400000)) + 1;
  return `${d.getFullYear()}-W${String(week).padStart(2, '0')}`;
};

const shiftWeek = (weekStr, delta) => {
  const { mon } = getWeekRange(weekStr);
  mon.setDate(mon.getDate() + delta * 7);
  const day = mon.getDay() || 7;
  const jan4 = new Date(mon.getFullYear(), 0, 4);
  const dayJan4 = jan4.getDay() || 7;
  const firstMondayOfYear = new Date(jan4);
  firstMondayOfYear.setDate(jan4.getDate() - dayJan4 + 1);
  const week = Math.ceil((mon - firstMondayOfYear) / (7 * 86400000)) + 1;
  return `${mon.getFullYear()}-W${String(week).padStart(2, '0')}`;
};

// ─── Configurações de colunas por tipo ───────────────────────────────────────
const COLS = {
  vendas:    ['Data', 'Cliente', 'Itens', 'Valor', 'Desconto', 'Líquido', 'Pagamento', 'Status'],
  estoque:   ['Produto', 'Categoria', 'Qtd Atual', 'Custo Unit.', 'Valor Total', 'Mínimo', 'Status'],
  clientes:  ['Nome', 'CPF/CNPJ', 'Telefone', 'Cidade', 'Cadastro'],
  servicos:  ['Nº OS', 'Cliente', 'Equipamento', 'Valor', 'Pagamento', 'Status'],
  financeiro:['Tipo', 'Descrição', 'Data', 'Valor', 'Categoria', 'Status'],
};

const renderRow = (item, type) => {
  switch(type) {
    case 'vendas': return <><td className="px-4 py-2 text-xs text-gray-600 dark:text-gray-400">{fmtDate(item.data_venda?.split('T')[0])}</td><td className="px-4 py-2 text-xs text-gray-900 dark:text-gray-100">{item.cliente_nome||'Consumidor Final'}</td><td className="px-4 py-2 text-xs text-center">{Array.isArray(item.produtos)?item.produtos.length:'-'}</td><td className="px-4 py-2 text-xs font-medium">{fmtBRL(item.valor_total)}</td><td className="px-4 py-2 text-xs text-red-500">{fmtBRL(item.desconto)}</td><td className="px-4 py-2 text-xs font-bold text-green-600">{fmtBRL(Number(item.valor_total||0)-Number(item.desconto||0))}</td><td className="px-4 py-2 text-xs">{item.forma_pagamento||'-'}</td><td className="px-4 py-2 text-xs"><span className={`px-2 py-0.5 rounded-full ${item.status==='pago'?'bg-green-100 text-green-700':'bg-yellow-100 text-yellow-700'}`}>{item.status||'-'}</span></td></>;
    case 'estoque': return <><td className="px-4 py-2 text-xs text-gray-900 dark:text-gray-100">{item.nome||item.name}</td><td className="px-4 py-2 text-xs">{item.categoria||'-'}</td><td className="px-4 py-2 text-xs text-center font-bold">{item.quantidade}</td><td className="px-4 py-2 text-xs">{fmtBRL(item.preco_custo||item.preco_unitario)}</td><td className="px-4 py-2 text-xs font-medium">{fmtBRL(Number(item.quantidade||0)*Number(item.preco_custo||item.preco_unitario||0))}</td><td className="px-4 py-2 text-xs text-center">{item.estoque_minimo||'-'}</td><td className="px-4 py-2 text-xs"><span className={`px-2 py-0.5 rounded-full ${Number(item.quantidade)===0?'bg-red-100 text-red-700':Number(item.quantidade)<=(item.estoque_minimo||5)?'bg-orange-100 text-orange-700':'bg-green-100 text-green-700'}`}>{Number(item.quantidade)===0?'Zerado':Number(item.quantidade)<=(item.estoque_minimo||5)?'Baixo':'OK'}</span></td></>;
    case 'clientes': return <><td className="px-4 py-2 text-xs font-medium text-gray-900 dark:text-gray-100">{item.nome}</td><td className="px-4 py-2 text-xs text-gray-500">{item.cpf_cnpj||'-'}</td><td className="px-4 py-2 text-xs">{item.telefone||'-'}</td><td className="px-4 py-2 text-xs">{item.cidade||'-'}</td><td className="px-4 py-2 text-xs">{item.created_at?fmtDate(item.created_at.split('T')[0]):'-'}</td></>;
    case 'servicos': return <><td className="px-4 py-2 text-xs font-medium text-blue-600">{item.numero_os}</td><td className="px-4 py-2 text-xs">{item.cliente_nome||'-'}</td><td className="px-4 py-2 text-xs">{item.equipamento||'-'}</td><td className="px-4 py-2 text-xs font-medium">{fmtBRL(item.valor_total)}</td><td className="px-4 py-2 text-xs">{item.forma_pagamento||'-'}</td><td className="px-4 py-2 text-xs"><span className={`px-2 py-0.5 rounded-full ${item.status==='entregue'?'bg-green-100 text-green-700':item.status==='cancelado'?'bg-red-100 text-red-700':'bg-yellow-100 text-yellow-700'}`}>{item.status}</span></td></>;
    default: return null;
  }
};

// ─── Gráfico Inline (barras simples) ─────────────────────────────────────────
const BarChart = ({ data, color = '#3b82f6' }) => {
  if (!data || data.length === 0) return null;
  const max = Math.max(...data.map(d => d.value), 1);
  return (
    <div className="flex items-end gap-1 h-24 mt-2">
      {data.map((d, i) => (
        <div key={i} className="flex-1 flex flex-col items-center gap-0.5">
          <div className="w-full rounded-t-sm transition-all" style={{ height: `${(d.value / max) * 96}px`, backgroundColor: color }}/>
          <span className="text-xs text-gray-500 truncate w-full text-center">{d.label}</span>
        </div>
      ))}
    </div>
  );
};

// ─── Exportação CSV com BOM ───────────────────────────────────────────────────
const exportCSV = (items, tipo) => {
  if (!items || items.length === 0) { toast.error('Sem dados para exportar'); return; }
  const BOM = '\uFEFF';
  const headers = Object.keys(items[0]).join(';');
  const rows = items.map(item =>
    Object.values(item).map(v =>
      typeof v === 'string' ? `"${v.replace(/"/g, '""')}"` :
      typeof v === 'object' ? `"${JSON.stringify(v)}"` : (v ?? '')
    ).join(';')
  ).join('\n');
  const blob = new Blob([BOM + headers + '\n' + rows], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url;
  a.download = `relatorio_${tipo}_${new Date().toISOString().split('T')[0]}.csv`;
  a.click(); URL.revokeObjectURL(url);
  toast.success('CSV exportado!');
};

// ─── Exportação PDF ───────────────────────────────────────────────────────────
const exportPDF = async (reportData, tipo) => {
  try {
    const { jsPDF } = await import('jspdf');
    const { default: autoTable } = await import('jspdf-autotable');
    const doc = new jsPDF();
    doc.setFontSize(18); doc.text(reportData.titulo, 14, 20);
    doc.setFontSize(11); doc.setTextColor(100);
    if (reportData.periodo) doc.text(`Período: ${reportData.periodo}`, 14, 30);
    doc.text(`Gerado em: ${new Date().toLocaleString('pt-BR')}`, 14, 37);

    const cols = COLS[tipo] || [];
    if (cols.length && reportData.items?.length) {
      const rows = reportData.items.slice(0, 100).map(item => {
        if (tipo === 'vendas')   return [fmtDate(item.data_venda?.split('T')[0]), item.cliente_nome||'Consumidor Final', Array.isArray(item.produtos)?item.produtos.length:'-', fmtBRL(item.valor_total), fmtBRL(item.desconto), fmtBRL(Number(item.valor_total||0)-Number(item.desconto||0)), item.forma_pagamento||'-', item.status||'-'];
        if (tipo === 'estoque')  return [item.nome||item.name, item.categoria||'-', item.quantidade, fmtBRL(item.preco_custo||item.preco_unitario), fmtBRL(Number(item.quantidade||0)*Number(item.preco_custo||item.preco_unitario||0)), item.estoque_minimo||'-', Number(item.quantidade)===0?'Zerado':Number(item.quantidade)<=5?'Baixo':'OK'];
        if (tipo === 'clientes') return [item.nome, item.cpf_cnpj||'-', item.telefone||'-', item.cidade||'-'];
        if (tipo === 'servicos') return [item.numero_os, item.cliente_nome||'-', item.equipamento||'-', fmtBRL(item.valor_total), item.forma_pagamento||'-', item.status];
        return Object.values(item).map(v => String(v ?? '-'));
      });
      autoTable(doc, { head: [cols], body: rows, startY: 45, styles: { fontSize: 8 } });
    }
    doc.save(`relatorio_${tipo}_${new Date().toISOString().split('T')[0]}.pdf`);
    toast.success('PDF exportado!');
  } catch (e) {
    console.error(e);
    toast.error('Erro ao gerar PDF. Verifique se jspdf está instalado.');
  }
};

// ─── Exportação Excel (via ExcelJS — sem vulnerabilidades) ────────────────────
const exportExcel = async (reportData, tipo) => {
  try {
    const ExcelJS = (await import('exceljs')).default;
    const wb = new ExcelJS.Workbook();

    // Aba Dados
    const ws = wb.addWorksheet('Dados');
    const items = reportData.items || [];
    if (items.length > 0) {
      ws.columns = Object.keys(items[0]).map(key => ({ header: key, key, width: 20 }));
      items.forEach(item => ws.addRow(item));
    }

    // Aba Resumo
    const wsRes = wb.addWorksheet('Resumo');
    wsRes.addRow(['Relatório:', reportData.titulo]);
    wsRes.addRow(['Período:', reportData.periodo || '-']);
    wsRes.addRow(['Total registros:', items.length]);
    if (reportData.valorTotal !== undefined)
      wsRes.addRow(['Valor Total:', `R$ ${Number(reportData.valorTotal).toFixed(2)}`]);

    const buffer = await wb.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `relatorio_${tipo}_${new Date().toISOString().split('T')[0]}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Excel exportado!');
  } catch (e) {
    console.error(e);
    toast.error('Erro ao gerar Excel.');
  }
};

// ─── Componente Principal ─────────────────────────────────────────────────────
const ReportsList = () => {
  const [loading, setLoading] = useState(false);
  const [reportType, setReportType] = useState('vendas');
  const [periodoMode, setPeriodoMode] = useState('semanal'); // semanal | mensal | personalizado
  const [currentWeek, setCurrentWeek] = useState(getCurrentWeek());
  const [currentMonth, setCurrentMonth] = useState(new Date().toISOString().slice(0, 7));
  const [dateRange, setDateRange] = useState({
    inicio: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
    fim: new Date().toISOString().split('T')[0]
  });
  const [reportData, setReportData] = useState(null);

  const reportTypes = [
    { id: 'vendas',    label: 'Vendas',            icon: TrendingUp, color: 'bg-green-500'  },
    { id: 'financeiro',label: 'Financeiro',         icon: DollarSign, color: 'bg-blue-500'   },
    { id: 'estoque',   label: 'Estoque',            icon: Package,    color: 'bg-orange-500' },
    { id: 'clientes',  label: 'Clientes',           icon: Users,      color: 'bg-purple-500' },
    { id: 'servicos',  label: 'Ordens de Serviço',  icon: FileText,   color: 'bg-yellow-500' },
  ];

  // Calcula range com base no modo
  const getRange = useCallback(() => {
    if (periodoMode === 'semanal') {
      const { inicio, fim } = getWeekRange(currentWeek);
      return { inicio, fim };
    } else if (periodoMode === 'mensal') {
      const [y, m] = currentMonth.split('-').map(Number);
      const lastDay = new Date(y, m, 0).getDate();
      return { inicio: `${currentMonth}-01`, fim: `${currentMonth}-${String(lastDay).padStart(2,'0')}` };
    }
    return dateRange;
  }, [periodoMode, currentWeek, currentMonth, dateRange]);

  const getPeriodoLabel = () => {
    if (periodoMode === 'semanal') {
      const { inicio, fim } = getWeekRange(currentWeek);
      return `${fmtDate(inicio)} a ${fmtDate(fim)}`;
    } else if (periodoMode === 'mensal') {
      const [y, m] = currentMonth.split('-');
      return new Date(parseInt(y), parseInt(m) - 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
    }
    return `${fmtDate(dateRange.inicio)} a ${fmtDate(dateRange.fim)}`;
  };

  // Auto-fetch ao carregar e ao mudar filtros
  useEffect(() => { generateReport(); }, [currentWeek, currentMonth, periodoMode, reportType]);

  const generateReport = async () => {
    setLoading(true);
    const { inicio, fim } = getRange();
    try {
      let data = {};
      if (reportType === 'vendas') {
        const r = await api.get(`/sales?data_inicio=${inicio}&data_fim=${fim}`);
        const vendas = Array.isArray(r.data) ? r.data : (r.data.vendas || []);
        data = {
          titulo: 'Relatório de Vendas', periodo: getPeriodoLabel(),
          totalVendas: vendas.length,
          valorTotal: vendas.reduce((s, v) => s + Number(v.valor_total || 0), 0),
          desconto: vendas.reduce((s, v) => s + Number(v.desconto || 0), 0),
          ticketMedio: vendas.length > 0 ? vendas.reduce((s, v) => s + Number(v.valor_total || 0), 0) / vendas.length : 0,
          formas: vendas.reduce((acc, v) => { acc[v.forma_pagamento||'Outros'] = (acc[v.forma_pagamento||'Outros']||0) + Number(v.valor_total||0); return acc; }, {}),
          porDia: vendas.reduce((acc, v) => {
            const dia = v.data_venda?.split('T')[0] || v.data_venda?.split(' ')[0];
            if (dia) acc[dia] = (acc[dia]||0) + Number(v.valor_total||0);
            return acc;
          }, {}),
          items: vendas,
        };
      } else if (reportType === 'financeiro') {
        const [vRes, bRes] = await Promise.all([
          api.get(`/sales?data_inicio=${inicio}&data_fim=${fim}`),
          api.get('/bills'),
        ]);
        const vendas = Array.isArray(vRes.data) ? vRes.data : (vRes.data.vendas || []);
        const contas = Array.isArray(bRes.data) ? bRes.data : [];
        const totalReceitas = vendas.reduce((s, v) => s + Number(v.valor_total || 0), 0);
        const totalDespesas = contas.filter(c => c.status === 'pago').reduce((s, c) => s + Number(c.valor || 0), 0);
        data = {
          titulo: 'Relatório Financeiro', periodo: getPeriodoLabel(),
          totalReceitas, totalDespesas, lucroLiquido: totalReceitas - totalDespesas,
          contasPendentes: contas.filter(c => c.status === 'pendente').length,
          items: vendas,
        };
      } else if (reportType === 'estoque') {
        const r = await api.get('/stock?limit=1000');
        const produtos = r.data.produtos || r.data || [];
        data = {
          titulo: 'Relatório de Estoque',
          totalProdutos: produtos.length,
          valorTotalEstoque: produtos.reduce((s, p) => s + Number(p.quantidade||0) * Number(p.preco_custo||p.preco_unitario||0), 0),
          produtosBaixoEstoque: produtos.filter(p => Number(p.quantidade) > 0 && Number(p.quantidade) <= (p.estoque_minimo || 5)).length,
          produtosSemEstoque: produtos.filter(p => Number(p.quantidade) === 0).length,
          items: produtos,
        };
      } else if (reportType === 'clientes') {
        const r = await api.get('/clients');
        const clientes = r.data.clientes || r.data || [];
        const { inicio: ini, fim: fi } = getRange();
        data = {
          titulo: 'Relatório de Clientes', periodo: getPeriodoLabel(),
          totalClientes: clientes.length,
          clientesNovos: clientes.filter(c => {
            const d = c.created_at?.split('T')[0] || '';
            return d >= ini && d <= fi;
          }).length,
          items: clientes,
        };
      } else if (reportType === 'servicos') {
        const r = await api.get(`/service-orders?data_inicio=${inicio}&data_fim=${fim}`);
        const ordens = r.data || [];
        data = {
          titulo: 'Relatório de Ordens de Serviço', periodo: getPeriodoLabel(),
          totalOrdens: ordens.length,
          ordensAbertas: ordens.filter(o => !['entregue','cancelado'].includes(o.status)).length,
          ordensConcluidas: ordens.filter(o => o.status === 'entregue').length,
          valorTotal: ordens.reduce((s, o) => s + Number(o.valor_total || 0), 0),
          items: ordens,
        };
      }
      setReportData(data);
      toast.success('Relatório gerado!');
    } catch (e) {
      console.error(e); toast.error('Erro ao gerar relatório');
    } finally { setLoading(false); }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Relatórios</h1>
        <p className="text-gray-500 text-sm mt-0.5">Gere, analise e exporte relatórios do sistema</p>
      </div>

      <div className="card space-y-5">
        {/* Tipo de relatório */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {reportTypes.map(type => (
            <button key={type.id} onClick={() => { setReportType(type.id); setReportData(null); }}
              className={`p-4 rounded-xl border-2 transition-all ${
                reportType === type.id
                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                  : 'border-gray-200 dark:border-gray-700 hover:border-gray-300'}`}>
              <div className={`w-10 h-10 ${type.color} rounded-xl flex items-center justify-center mb-2 mx-auto`}>
                <type.icon className="w-5 h-5 text-white"/>
              </div>
              <p className={`text-sm font-medium text-center ${reportType === type.id ? 'text-blue-600' : 'text-gray-700 dark:text-gray-300'}`}>{type.label}</p>
            </button>
          ))}
        </div>

        {/* Modo de período */}
        <div className="flex gap-2 border-b dark:border-gray-700 pb-1">
          {['semanal','mensal','personalizado'].map(m => (
            <button key={m} onClick={() => setPeriodoMode(m)}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors capitalize ${
                periodoMode === m ? 'bg-blue-600 text-white' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'}`}>
              {m}
            </button>
          ))}
        </div>

        {/* Controles de período */}
        {periodoMode === 'semanal' && (
          <div className="flex items-center gap-3">
            <button onClick={() => setCurrentWeek(w => shiftWeek(w, -1))} className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700">
              <ChevronLeft className="w-5 h-5"/>
            </button>
            <div className="flex-1 text-center">
              <p className="font-semibold text-gray-800 dark:text-gray-200">
                {(() => { const { inicio, fim } = getWeekRange(currentWeek); return `${fmtDate(inicio)} → ${fmtDate(fim)}`; })()}
              </p>
              <p className="text-xs text-gray-400">Semana {currentWeek}</p>
            </div>
            <button onClick={() => setCurrentWeek(c => shiftWeek(c, 1))} className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700">
              <ChevronRight className="w-5 h-5"/>
            </button>
            <button onClick={() => setCurrentWeek(getCurrentWeek())} className="text-xs text-blue-500 hover:underline">Atual</button>
          </div>
        )}
        {periodoMode === 'mensal' && (
          <div className="flex items-center gap-3">
            <button onClick={() => { const d = new Date(currentMonth + '-01'); d.setMonth(d.getMonth()-1); setCurrentMonth(d.toISOString().slice(0,7)); }} className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700"><ChevronLeft className="w-5 h-5"/></button>
            <div className="flex-1 text-center">
              <p className="font-semibold text-gray-800 dark:text-gray-200 capitalize">{new Date(currentMonth + '-15').toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}</p>
            </div>
            <button onClick={() => { const d = new Date(currentMonth + '-01'); d.setMonth(d.getMonth()+1); setCurrentMonth(d.toISOString().slice(0,7)); }} className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700"><ChevronRight className="w-5 h-5"/></button>
            <button onClick={() => setCurrentMonth(new Date().toISOString().slice(0,7))} className="text-xs text-blue-500 hover:underline">Atual</button>
          </div>
        )}
        {periodoMode === 'personalizado' && (
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-[160px]">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Data Início</label>
              <input type="date" value={dateRange.inicio} onChange={e => setDateRange({...dateRange, inicio: e.target.value})} className="input-field"/>
            </div>
            <div className="flex-1 min-w-[160px]">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Data Fim</label>
              <input type="date" value={dateRange.fim} onChange={e => setDateRange({...dateRange, fim: e.target.value})} className="input-field"/>
            </div>
          </div>
        )}

        <button onClick={generateReport} disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2">
          {loading ? (
            <><div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Gerando...</>
          ) : (
            <><BarChart3 className="w-5 h-5"/> Gerar Relatório</>
          )}
        </button>
      </div>

      {/* ─── Resultado ─────────────────────────────────────────── */}
      {reportData && (
        <div className="card space-y-6">
          <div className="flex justify-between items-start flex-wrap gap-3">
            <div>
              <h2 className="text-xl font-bold dark:text-gray-100">{reportData.titulo}</h2>
              {reportData.periodo && <p className="text-sm text-gray-500">{reportData.periodo}</p>}
            </div>
            <div className="flex gap-2 flex-wrap">
              {reportData.items?.length > 0 && (<>
                <button onClick={() => exportCSV(reportData.items, reportType)} className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gray-100 dark:bg-gray-700 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600">
                  <Download className="w-4 h-4"/>CSV
                </button>
                <button onClick={() => exportPDF(reportData, reportType)} className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-50 dark:bg-red-900/20 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-100">
                  <FileDown className="w-4 h-4"/>PDF
                </button>
                <button onClick={() => exportExcel(reportData, reportType)} className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-green-50 dark:bg-green-900/20 text-sm font-medium text-green-600 dark:text-green-400 hover:bg-green-100">
                  <FileDown className="w-4 h-4"/>Excel
                </button>
              </>)}
            </div>
          </div>

          {/* Cards de resumo */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {reportType === 'vendas' && (<>
              <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-xl"><p className="text-xs text-green-600">Total Vendas</p><p className="text-2xl font-bold text-green-800 dark:text-green-200">{reportData.totalVendas}</p></div>
              <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-xl"><p className="text-xs text-blue-600">Valor Total</p><p className="text-xl font-bold text-blue-800 dark:text-blue-200">{fmtBRL(reportData.valorTotal)}</p></div>
              <div className="bg-purple-50 dark:bg-purple-900/20 p-4 rounded-xl"><p className="text-xs text-purple-600">Ticket Médio</p><p className="text-xl font-bold text-purple-800 dark:text-purple-200">{fmtBRL(reportData.ticketMedio)}</p></div>
              <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-xl"><p className="text-xs text-red-600">Desconto Total</p><p className="text-xl font-bold text-red-800 dark:text-red-200">{fmtBRL(reportData.desconto)}</p></div>
            </>)}
            {reportType === 'financeiro' && (<>
              <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-xl"><p className="text-xs text-green-600">Receitas</p><p className="text-xl font-bold text-green-800 dark:text-green-200">{fmtBRL(reportData.totalReceitas)}</p></div>
              <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-xl"><p className="text-xs text-red-600">Despesas</p><p className="text-xl font-bold text-red-800 dark:text-red-200">{fmtBRL(reportData.totalDespesas)}</p></div>
              <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-xl"><p className="text-xs text-blue-600">Lucro Líquido</p><p className={`text-xl font-bold ${reportData.lucroLiquido>=0?'text-green-800 dark:text-green-200':'text-red-800 dark:text-red-200'}`}>{fmtBRL(reportData.lucroLiquido)}</p></div>
              <div className="bg-yellow-50 dark:bg-yellow-900/20 p-4 rounded-xl"><p className="text-xs text-yellow-600">Contas Pendentes</p><p className="text-2xl font-bold text-yellow-800 dark:text-yellow-200">{reportData.contasPendentes}</p></div>
            </>)}
            {reportType === 'estoque' && (<>
              <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-xl"><p className="text-xs text-blue-600">Total Produtos</p><p className="text-2xl font-bold text-blue-800 dark:text-blue-200">{reportData.totalProdutos}</p></div>
              <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-xl"><p className="text-xs text-green-600">Valor em Estoque</p><p className="text-xl font-bold text-green-800 dark:text-green-200">{fmtBRL(reportData.valorTotalEstoque)}</p></div>
              <div className="bg-orange-50 dark:bg-orange-900/20 p-4 rounded-xl"><p className="text-xs text-orange-600">Baixo Estoque</p><p className="text-2xl font-bold text-orange-800 dark:text-orange-200">{reportData.produtosBaixoEstoque}</p></div>
              <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-xl"><p className="text-xs text-red-600">Sem Estoque</p><p className="text-2xl font-bold text-red-800 dark:text-red-200">{reportData.produtosSemEstoque}</p></div>
            </>)}
            {reportType === 'clientes' && (<>
              <div className="bg-purple-50 dark:bg-purple-900/20 p-4 rounded-xl"><p className="text-xs text-purple-600">Total Clientes</p><p className="text-2xl font-bold text-purple-800 dark:text-purple-200">{reportData.totalClientes}</p></div>
              <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-xl"><p className="text-xs text-green-600">Novos no Período</p><p className="text-2xl font-bold text-green-800 dark:text-green-200">{reportData.clientesNovos}</p></div>
            </>)}
            {reportType === 'servicos' && (<>
              <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-xl"><p className="text-xs text-blue-600">Total OS</p><p className="text-2xl font-bold text-blue-800 dark:text-blue-200">{reportData.totalOrdens}</p></div>
              <div className="bg-yellow-50 dark:bg-yellow-900/20 p-4 rounded-xl"><p className="text-xs text-yellow-600">Em Aberto</p><p className="text-2xl font-bold text-yellow-800 dark:text-yellow-200">{reportData.ordensAbertas}</p></div>
              <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-xl"><p className="text-xs text-green-600">Concluídas</p><p className="text-2xl font-bold text-green-800 dark:text-green-200">{reportData.ordensConcluidas}</p></div>
              <div className="bg-purple-50 dark:bg-purple-900/20 p-4 rounded-xl"><p className="text-xs text-purple-600">Valor Total</p><p className="text-xl font-bold text-purple-800 dark:text-purple-200">{fmtBRL(reportData.valorTotal)}</p></div>
            </>)}
          </div>

          {/* Gráfico de barras por dia (vendas) */}
          {reportType === 'vendas' && reportData.porDia && Object.keys(reportData.porDia).length > 0 && (
            <div className="border-t dark:border-gray-700 pt-4">
              <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Faturamento por dia</h3>
              <BarChart
                data={Object.entries(reportData.porDia).sort().map(([data, value]) => ({
                  label: new Date(data + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit' }),
                  value
                }))}
                color="#22c55e"
              />
            </div>
          )}

          {/* Formas de pagamento (vendas) */}
          {reportType === 'vendas' && reportData.formas && Object.keys(reportData.formas).length > 0 && (
            <div className="border-t dark:border-gray-700 pt-4">
              <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Por Forma de Pagamento</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {Object.entries(reportData.formas).map(([forma, valor]) => (
                  <div key={forma} className="bg-gray-50 dark:bg-gray-700 rounded-xl p-3 text-center">
                    <p className="text-xs text-gray-500 capitalize">{forma}</p>
                    <p className="text-sm font-bold text-gray-800 dark:text-gray-100">{fmtBRL(valor)}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tabela de registros */}
          {reportData.items?.length > 0 && COLS[reportType] && (
            <div className="border-t dark:border-gray-700 pt-4">
              <p className="text-sm text-gray-500 mb-3">
                Mostrando {Math.min(reportData.items.length, 50)} de {reportData.items.length} registros
              </p>
              <div className="overflow-x-auto rounded-xl border dark:border-gray-700">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 dark:bg-gray-700 text-xs uppercase text-gray-500 dark:text-gray-300">
                    <tr>{COLS[reportType].map(h => <th key={h} className="px-4 py-2 text-left font-semibold">{h}</th>)}</tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-700 bg-white dark:bg-gray-800">
                    {reportData.items.slice(0, 50).map((item, i) => (
                      <tr key={i} className="hover:bg-gray-50 dark:hover:bg-gray-700">{renderRow(item, reportType)}</tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ReportsList;
