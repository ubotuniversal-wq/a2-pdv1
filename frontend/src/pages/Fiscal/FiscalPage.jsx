import { useState, useEffect, useCallback } from 'react';
import {
  Receipt, FileText, CheckCircle, XCircle, Clock, AlertCircle,
  RefreshCw, Download, Search, Filter, Eye, X,
  TrendingUp, BarChart2, Building2, Printer, Plus, Calendar
} from 'lucide-react';
import api from '../../services/api';
import { toast } from 'react-toastify';

const TIPO_CONFIG = {
  'NFC-e': { color: 'text-green-600', bg: 'bg-green-100 dark:bg-green-900/30', badge: 'bg-green-500' },
  'NF-e':  { color: 'text-blue-600',  bg: 'bg-blue-100 dark:bg-blue-900/30',   badge: 'bg-blue-500' },
  'NFS-e': { color: 'text-purple-600',bg: 'bg-purple-100 dark:bg-purple-900/30',badge: 'bg-purple-500' },
};

const STATUS_CONFIG = {
  autorizada: { icon: CheckCircle, color: 'text-green-600', badge: 'bg-green-100 text-green-700' },
  pendente:   { icon: Clock,       color: 'text-amber-600', badge: 'bg-amber-100 text-amber-700' },
  cancelada:  { icon: XCircle,     color: 'text-red-600',   badge: 'bg-red-100 text-red-700' },
  rejeitada:  { icon: AlertCircle, color: 'text-red-600',   badge: 'bg-red-100 text-red-700' },
};

const formatMoney = (v) => `R$ ${Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
const formatDate = (d) => {
  if (!d) return '—';
  const parts = d.split('-');
  if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
  return d;
};

const FiscalPage = () => {
  const [activeTab, setActiveTab] = useState('documentos');
  const [documentos, setDocumentos] = useState([]);
  const [totais, setTotais] = useState({});
  const [relatorio, setRelatorio] = useState({ porTipo: [], porDia: [] });
  const [loading, setLoading] = useState(false);
  const [periodoRel, setPeriodoRel] = useState('mes');
  const [filterTipo, setFilterTipo] = useState('todos');
  const [filterStatus, setFilterStatus] = useState('todos');
  const [search, setSearch] = useState('');
  const [dataInicio, setDataInicio] = useState('');
  const [dataFim, setDataFim] = useState('');
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [showDanfe, setShowDanfe] = useState(false);
  const [showNovoModal, setShowNovoModal] = useState(false);
  const [novoForm, setNovoForm] = useState({ tipo: 'NFC-e', cliente_nome: '', valor_total: '', observacoes: '', ambiente: '2' });
  const [savingNovo, setSavingNovo] = useState(false);
  const [ambiente, setAmbiente] = useState('2'); // 1=Produção, 2=Homologação
  const [configFiscal, setConfigFiscal] = useState({
    cnpj: '', ie: '', im: '', regime: 'SN', nome_loja: '', uf: 'SP'
  });

  const fetchDocumentos = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (filterTipo !== 'todos') params.tipo = filterTipo;
      if (filterStatus !== 'todos') params.status = filterStatus;
      if (search) params.search = search;
      if (dataInicio) params.data_inicio = dataInicio;
      if (dataFim) params.data_fim = dataFim;
      const r = await api.get('/fiscal', { params });
      setDocumentos(r.data.documentos || []);
      setTotais(r.data.totais || {});
    } catch (e) {
      // Fallback para ambiente sem dados
      setDocumentos([]);
      setTotais({ total: 0, total_autorizado: 0, pendentes: 0, cancelados: 0 });
    } finally { setLoading(false); }
  }, [filterTipo, filterStatus, search, dataInicio, dataFim]);

  const fetchRelatorio = useCallback(async () => {
    try {
      const r = await api.get('/fiscal/relatorio', { params: { periodo: periodoRel } });
      setRelatorio(r.data);
    } catch { setRelatorio({ porTipo: [], porDia: [] }); }
  }, [periodoRel]);

  const fetchSettings = async () => {
    try {
      const r = await api.get('/settings');
      const s = r.data || {};
      setConfigFiscal({
        cnpj: s.cnpj || '', ie: s.ie || '', im: s.im || '',
        regime: s.regime_tributario || 'SN', nome_loja: s.nome_loja || '', uf: s.uf || 'SP'
      });
      setAmbiente(s.sefaz_ambiente || '2');
    } catch {}
  };

  useEffect(() => { fetchDocumentos(); fetchSettings(); }, [fetchDocumentos]);
  useEffect(() => { if (activeTab === 'relatorio') fetchRelatorio(); }, [activeTab, fetchRelatorio]);

  const saveConfigFiscal = async () => {
    try {
      await api.put('/settings', { ...configFiscal, sefaz_ambiente: ambiente });
      toast.success('Configurações fiscais salvas!');
    } catch { toast.error('Erro ao salvar configurações'); }
  };

  const criarDocumento = async (e) => {
    e.preventDefault();
    setSavingNovo(true);
    try {
      const r = await api.post('/fiscal', novoForm);
      toast.success(`${novoForm.tipo} criada — Nº ${r.data.numero}`);
      setShowNovoModal(false);
      fetchDocumentos();
      setNovoForm({ tipo: 'NFC-e', cliente_nome: '', valor_total: '', observacoes: '', ambiente: '2' });
    } catch (err) { toast.error(err.response?.data?.error || 'Erro ao criar documento'); }
    finally { setSavingNovo(false); }
  };

  const cancelarDocumento = async (id) => {
    if (!confirm('Cancelar este documento fiscal?')) return;
    try {
      await api.put(`/fiscal/${id}/cancelar`);
      toast.success('Documento cancelado.');
      fetchDocumentos();
    } catch (err) { toast.error(err.response?.data?.error || 'Erro ao cancelar'); }
  };

  const exportarCSV = () => {
    const params = new URLSearchParams();
    if (dataInicio) params.append('data_inicio', dataInicio);
    if (dataFim) params.append('data_fim', dataFim);
    window.open(`/api/fiscal/exportar-csv?${params.toString()}`, '_blank');
  };

  const imprimirDanfe = (doc) => {
    const itens = (() => {
      try { return JSON.parse(doc.itens || '[]'); } catch { return []; }
    })();
    const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>DANFE — ${doc.numero}</title>
    <style>
      *{box-sizing:border-box;margin:0;padding:0}body{font-family:Arial,sans-serif;font-size:9pt;color:#222;background:#fff;padding:4mm}
      .border{border:1.5px solid #333;padding:3mm 4mm;margin-bottom:2mm;border-radius:3px}
      h1{font-size:13pt;font-weight:900;color:#1d4ed8;text-transform:uppercase}
      .row{display:flex;justify-content:space-between;margin-top:1mm}
      .label{font-size:7pt;text-transform:uppercase;color:#888}
      .val{font-size:9.5pt;font-weight:700}
      .chave{font-family:monospace;font-size:7.5pt;word-break:break-all;color:#333;background:#f5f5f5;padding:2mm;border-radius:3px;margin-top:1mm}
      table{width:100%;border-collapse:collapse;margin-top:1mm}th{background:#f0f4ff;font-size:8pt;padding:1.5mm;text-align:left}
      td{font-size:8.5pt;padding:1.5mm;border-bottom:1px solid #eee}
      .total{font-size:12pt;font-weight:900;color:#1d4ed8;text-align:right}
      @media print{body{padding:0}button{display:none}}
    </style></head><body>
    <div class="border">
      <div class="row"><div><h1>DANFE — ${doc.tipo}</h1><p class="label">Documento Auxiliar da Nota Fiscal Eletrônica</p></div>
      <div style="text-align:right"><p class="label">Número</p><p class="val">${doc.numero}</p><p class="label">Emissão: ${formatDate(doc.data_emissao)}</p>
      <p style="margin-top:2px"><span style="padding:2px 8px;border-radius:12px;font-size:8pt;font-weight:700;background:${doc.status === 'autorizada' ? '#dcfce7;color:#16a34a' : '#fef3c7;color:#d97706'}">${(doc.status || '').toUpperCase()}</span></p></div></div>
    </div>
    <div class="border">
      <p class="label">Emitente</p>
      <p class="val">${doc.empresa_nome || '—'}</p>
      <p class="label">CNPJ: ${doc.empresa_cnpj || '—'} | IE: ${doc.empresa_ie || '—'}</p>
    </div>
    <div class="border">
      <p class="label">Destinatário / Consumidor</p>
      <p class="val">${doc.cliente_nome || 'Consumidor Final'}</p>
      ${doc.cliente_cpf ? `<p class="label">CPF: ${doc.cliente_cpf}</p>` : ''}
    </div>
    ${itens.length > 0 ? `<div class="border"><p class="label" style="margin-bottom:1mm">Itens</p>
    <table><tr><th>Descrição</th><th>Qtd</th><th>Valor</th></tr>
    ${itens.map(i => `<tr><td>${i.descricao || '—'}</td><td>${i.qtd || 1}</td><td>${formatMoney(i.valor)}</td></tr>`).join('')}
    </table></div>` : ''}
    <div class="border"><div class="total">TOTAL: ${formatMoney(doc.valor_total)}</div></div>
    ${doc.chave_acesso ? `<div class="border"><p class="label">Chave de Acesso</p><p class="chave">${doc.chave_acesso}</p></div>` : ''}
    <div style="text-align:center;margin-top:4mm"><button onclick="window.print()" style="padding:8px 24px;background:#1d4ed8;color:#fff;border:none;border-radius:6px;font-size:11pt;font-weight:700;cursor:pointer">🖨️ Imprimir</button></div>
    </body></html>`;
    const w = window.open('', '_blank', 'width=800,height=650');
    w.document.write(html); w.document.close(); w.focus();
    setTimeout(() => w.print(), 600);
  };

  // ── Aba: Documentos ──────────────────────────────────────────────
  const TabDocumentos = () => (
    <div>
      {/* Cards de totais */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Emitidos', val: totais.total || 0, icon: FileText, color: 'text-blue-600', bg: 'bg-blue-50 dark:bg-blue-900/20', suffix: 'docs' },
          { label: 'Valor Autorizado', val: formatMoney(totais.total_autorizado), icon: CheckCircle, color: 'text-green-600', bg: 'bg-green-50 dark:bg-green-900/20', suffix: '' },
          { label: 'Pendentes', val: totais.pendentes || 0, icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50 dark:bg-amber-900/20', suffix: 'docs' },
          { label: 'Cancelados', val: totais.cancelados || 0, icon: XCircle, color: 'text-red-500', bg: 'bg-red-50 dark:bg-red-900/20', suffix: 'docs' },
        ].map(({ label, val, icon: Icon, color, bg, suffix }) => (
          <div key={label} className={`${bg} rounded-xl p-4 border border-gray-100 dark:border-gray-700`}>
            <div className="flex items-center justify-between mb-2">
              <Icon className={`w-5 h-5 ${color}`}/>
              <span className="text-xs text-gray-400">{suffix}</span>
            </div>
            <p className={`text-xl font-black ${color}`}>{val}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* Alerta ambiente */}
      <div className={`mb-4 rounded-xl px-4 py-3 text-sm font-semibold flex items-center gap-2 ${
        ambiente === '1'
          ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
          : 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400'
      }`}>
        {ambiente === '1' ? (
          <><CheckCircle className="w-4 h-4"/> SEFAZ Produção — Documentos com validade fiscal</>
        ) : (
          <><AlertCircle className="w-4 h-4"/> SEFAZ Homologação — Modo de testes. Configure o ambiente de produção nas configurações.</>
        )}
      </div>

      {/* Filtros + Ações */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="relative flex-1 min-w-40">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"/>
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Buscar por número, cliente ou chave..."
            className="w-full pl-10 pr-4 py-2.5 border border-gray-200 dark:border-gray-700 rounded-xl bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white outline-none focus:border-blue-500"/>
        </div>
        <select value={filterTipo} onChange={e => setFilterTipo(e.target.value)}
          className="border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-2.5 text-sm bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 outline-none">
          <option value="todos">Todos tipos</option>
          <option value="NFC-e">NFC-e</option>
          <option value="NF-e">NF-e</option>
          <option value="NFS-e">NFS-e</option>
        </select>
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
          className="border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-2.5 text-sm bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 outline-none">
          <option value="todos">Todos status</option>
          <option value="autorizada">Autorizada</option>
          <option value="pendente">Pendente</option>
          <option value="cancelada">Cancelada</option>
        </select>
        <div className="flex items-center gap-1.5">
          <Calendar className="w-3.5 h-3.5 text-gray-400"/>
          <input type="date" value={dataInicio} onChange={e => setDataInicio(e.target.value)}
            className="border border-gray-200 dark:border-gray-700 rounded-lg px-2 py-2 text-xs bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 outline-none"/>
          <span className="text-gray-400 text-xs">a</span>
          <input type="date" value={dataFim} onChange={e => setDataFim(e.target.value)}
            className="border border-gray-200 dark:border-gray-700 rounded-lg px-2 py-2 text-xs bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 outline-none"/>
        </div>
        <button onClick={exportarCSV} title="Exportar CSV"
          className="flex items-center gap-1.5 px-3 py-2.5 border border-gray-200 dark:border-gray-700 rounded-xl text-xs font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
          <Download className="w-3.5 h-3.5"/> CSV
        </button>
        <button onClick={() => setShowNovoModal(true)}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors shadow-md ml-auto">
          <Plus className="w-4 h-4"/> Novo Documento
        </button>
      </div>

      {/* Lista de documentos */}
      {loading ? (
        <div className="flex justify-center py-12"><RefreshCw className="w-6 h-6 animate-spin text-blue-500"/></div>
      ) : documentos.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700">
          <Receipt className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-3"/>
          <p className="text-gray-500 dark:text-gray-400 font-semibold">Nenhum documento fiscal emitido</p>
          <p className="text-xs text-gray-400 mt-1">Os documentos serão gerados ao fechar OS ou emitir manualmente</p>
          <button onClick={() => setShowNovoModal(true)}
            className="mt-4 inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors">
            <Plus className="w-4 h-4"/> Emitir primeiro documento
          </button>
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 dark:bg-gray-700/50 border-b border-gray-100 dark:border-gray-700">
              <tr>
                {['Número', 'Tipo', 'Status', 'Cliente', 'Valor', 'Emissão', 'Ações'].map(col => (
                  <th key={col} className="px-4 py-3 text-left text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide">{col}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-gray-700/50">
              {documentos.map(doc => {
                const tipoCfg = TIPO_CONFIG[doc.tipo] || TIPO_CONFIG['NFC-e'];
                const stCfg = STATUS_CONFIG[doc.status] || STATUS_CONFIG.pendente;
                const StIcon = stCfg.icon;
                return (
                  <tr key={doc.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                    <td className="px-4 py-3">
                      <span className="font-bold text-gray-900 dark:text-white">{doc.numero || '—'}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-bold px-2.5 py-1 rounded-full text-white ${tipoCfg.badge}`}>{doc.tipo}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-semibold px-2 py-1 rounded-full flex items-center gap-1 w-fit ${stCfg.badge}`}>
                        <StIcon className="w-3 h-3"/> {doc.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-600 dark:text-gray-300 max-w-32 truncate">{doc.cliente_nome || 'Consumidor Final'}</td>
                    <td className="px-4 py-3 font-semibold text-gray-900 dark:text-white">{formatMoney(doc.valor_total)}</td>
                    <td className="px-4 py-3 text-gray-500 dark:text-gray-400">{formatDate(doc.data_emissao)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button onClick={() => { setSelectedDoc(doc); imprimirDanfe(doc); }}
                          title="Ver/Imprimir DANFE"
                          className="p-1.5 text-gray-400 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition-colors">
                          <Eye className="w-4 h-4"/>
                        </button>
                        {doc.status !== 'cancelada' && (
                          <button onClick={() => cancelarDocumento(doc.id)}
                            title="Cancelar documento"
                            className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors">
                            <X className="w-4 h-4"/>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  // ── Aba: Relatório ──────────────────────────────────────────────
  const TabRelatorio = () => {
    const totalGeral = relatorio.porTipo.reduce((a, t) => a + (t.total || 0), 0);
    return (
      <div className="space-y-6">
        {/* Seletor de período */}
        <div className="flex gap-2">
          {[{ v: 'dia', l: 'Hoje' }, { v: 'semana', l: 'Semana' }, { v: 'mes', l: 'Mês' }, { v: 'ano', l: 'Ano' }].map(({ v, l }) => (
            <button key={v} onClick={() => setPeriodoRel(v)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                periodoRel === v ? 'bg-blue-600 text-white shadow-md' : 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-blue-400'
              }`}>{l}</button>
          ))}
        </div>

        {relatorio.porTipo.length === 0 ? (
          <div className="text-center py-16 bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700">
            <BarChart2 className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-3"/>
            <p className="text-gray-500 dark:text-gray-400 font-semibold">Nenhum documento no período selecionado</p>
          </div>
        ) : (
          <>
            {/* Cards por tipo */}
            <div className="grid grid-cols-3 gap-4">
              {relatorio.porTipo.map(t => {
                const cfg = TIPO_CONFIG[t.tipo] || TIPO_CONFIG['NFC-e'];
                const pct = totalGeral > 0 ? Math.round((t.total / totalGeral) * 100) : 0;
                return (
                  <div key={t.tipo} className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-5">
                    <div className="flex items-center justify-between mb-3">
                      <span className={`text-xs font-bold px-2.5 py-1 rounded-full text-white ${cfg.badge}`}>{t.tipo}</span>
                      <span className="text-xs text-gray-400">{t.quantidade} docs</span>
                    </div>
                    <p className={`text-2xl font-black ${cfg.color}`}>{formatMoney(t.total)}</p>
                    <p className="text-xs text-gray-400 mt-1">{t.autorizadas} autorizada(s) · {t.canceladas} cancelada(s)</p>
                    {/* Barra de progresso */}
                    <div className="mt-3 h-1.5 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full ${cfg.badge}`} style={{ width: `${pct}%` }}/>
                    </div>
                    <p className="text-xs text-gray-400 mt-1">{pct}% do total</p>
                  </div>
                );
              })}
            </div>

            {/* Tabela diária */}
            {relatorio.porDia.length > 0 && (
              <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-5">
                <h3 className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-4 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-blue-500"/> Evolução Diária
                </h3>
                <div className="space-y-2">
                  {relatorio.porDia.map((d, i) => {
                    const maxTotal = Math.max(...relatorio.porDia.map(x => x.total));
                    const pct = maxTotal > 0 ? (d.total / maxTotal) * 100 : 0;
                    return (
                      <div key={i} className="flex items-center gap-3">
                        <span className="text-xs text-gray-500 w-20 flex-shrink-0">{formatDate(d.data)}</span>
                        <div className="flex-1 bg-gray-100 dark:bg-gray-700 rounded-full h-2 overflow-hidden">
                          <div className="h-full bg-blue-500 rounded-full transition-all" style={{ width: `${pct}%` }}/>
                        </div>
                        <span className="text-xs font-semibold text-gray-700 dark:text-gray-300 w-24 text-right">{formatMoney(d.total)}</span>
                        <span className="text-xs text-gray-400 w-12 text-right">{d.quantidade}x</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    );
  };

  // ── Aba: Configurações Fiscais ────────────────────────────────────
  const TabConfig = () => (
    <div className="max-w-2xl space-y-4">
      <div className={`rounded-xl px-4 py-3 text-sm font-semibold flex items-center gap-2 ${
        ambiente === '1' ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'
      }`}>
        {ambiente === '1' ? <CheckCircle className="w-4 h-4"/> : <AlertCircle className="w-4 h-4"/>}
        Ambiente: {ambiente === '1' ? 'Produção — Documentos válidos fiscalmente' : 'Homologação — Modo de testes'}
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-6 space-y-4">
        <h3 className="font-bold text-gray-800 dark:text-white flex items-center gap-2">
          <Building2 className="w-5 h-5 text-blue-500"/> Dados da Empresa
        </h3>
        <div className="grid grid-cols-2 gap-4">
          {[
            { key: 'nome_loja', label: 'Razão Social', span: 2 },
            { key: 'cnpj', label: 'CNPJ' },
            { key: 'ie', label: 'Inscrição Estadual' },
            { key: 'im', label: 'Inscrição Municipal' },
            { key: 'uf', label: 'UF' },
          ].map(({ key, label, span }) => (
            <div key={key} className={span === 2 ? 'col-span-2' : ''}>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">{label}</label>
              <input value={configFiscal[key] || ''}
                onChange={e => setConfigFiscal(p => ({ ...p, [key]: e.target.value }))}
                className="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-white outline-none focus:border-blue-500"/>
            </div>
          ))}
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Regime Tributário</label>
            <select value={configFiscal.regime} onChange={e => setConfigFiscal(p => ({ ...p, regime: e.target.value }))}
              className="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-white outline-none focus:border-blue-500">
              <option value="SN">Simples Nacional</option>
              <option value="LP">Lucro Presumido</option>
              <option value="LR">Lucro Real</option>
              <option value="MEI">MEI</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Ambiente SEFAZ</label>
            <select value={ambiente} onChange={e => setAmbiente(e.target.value)}
              className="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-white outline-none focus:border-blue-500">
              <option value="2">2 — Homologação (Testes)</option>
              <option value="1">1 — Produção (Emissão Real)</option>
            </select>
          </div>
        </div>
        <div className="flex justify-end pt-2">
          <button onClick={saveConfigFiscal}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-xl text-sm font-semibold transition-colors shadow-md">
            Salvar Configurações Fiscais
          </button>
        </div>
      </div>
    </div>
  );

  // ── Modal: Novo Documento ────────────────────────────────────────
  const ModalNovo = () => (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-md">
        <div className="flex items-center justify-between p-6 border-b border-gray-100 dark:border-gray-700">
          <h2 className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Receipt className="w-5 h-5 text-blue-500"/> Emitir Documento Fiscal
          </h2>
          <button onClick={() => setShowNovoModal(false)} className="p-2 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg">
            <X className="w-5 h-5"/>
          </button>
        </div>
        <form onSubmit={criarDocumento} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1">Tipo</label>
              <select value={novoForm.tipo} onChange={e => setNovoForm(p => ({ ...p, tipo: e.target.value }))}
                className="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-white outline-none focus:border-blue-500">
                <option>NFC-e</option><option>NF-e</option><option>NFS-e</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1">Valor Total (R$)</label>
              <input type="number" step="0.01" required value={novoForm.valor_total}
                onChange={e => setNovoForm(p => ({ ...p, valor_total: e.target.value }))}
                className="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-white outline-none focus:border-blue-500"
                placeholder="0,00"/>
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1">Cliente / Destinatário</label>
            <input value={novoForm.cliente_nome} onChange={e => setNovoForm(p => ({ ...p, cliente_nome: e.target.value }))}
              className="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-white outline-none focus:border-blue-500"
              placeholder="Consumidor Final"/>
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1">Observações</label>
            <textarea rows={2} value={novoForm.observacoes} onChange={e => setNovoForm(p => ({ ...p, observacoes: e.target.value }))}
              className="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-white outline-none focus:border-blue-500 resize-none"
              placeholder="Observações adicionais (opcional)"/>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="submit" disabled={savingNovo}
              className="flex-1 flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-xl text-sm font-semibold transition-colors disabled:opacity-50">
              {savingNovo ? <RefreshCw className="w-4 h-4 animate-spin"/> : <CheckCircle className="w-4 h-4"/>}
              Emitir {novoForm.tipo}
            </button>
            <button type="button" onClick={() => setShowNovoModal(false)}
              className="px-4 py-2.5 border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 rounded-xl text-sm font-semibold hover:bg-gray-50 dark:hover:bg-gray-700">
              Cancelar
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  return (
    <div className="bg-gray-50 dark:bg-gray-900 min-h-screen p-5">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-black text-gray-900 dark:text-white flex items-center gap-2.5">
            <Receipt className="w-6 h-6 text-blue-500"/> Gestão Fiscal
          </h1>
          <p className="text-sm text-gray-400 dark:text-gray-500 mt-0.5">
            NF-e · NFC-e · NFS-e — Emissão, controle e relatórios fiscais
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={fetchDocumentos}
            className="p-2 text-gray-500 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition-colors">
            <RefreshCw className="w-4 h-4"/>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 dark:bg-gray-800 rounded-xl p-1 mb-6 w-fit">
        {[
          { id: 'documentos', label: 'Documentos', icon: FileText },
          { id: 'relatorio',  label: 'Relatório',  icon: BarChart2 },
          { id: 'config',     label: 'Configuração', icon: Building2 },
        ].map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => setActiveTab(id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
              activeTab === id
                ? 'bg-white dark:bg-gray-700 text-blue-600 dark:text-blue-400 shadow-sm'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
            }`}>
            <Icon className="w-4 h-4"/> {label}
          </button>
        ))}
      </div>

      {/* Conteúdo */}
      {activeTab === 'documentos' && <TabDocumentos/>}
      {activeTab === 'relatorio' && <TabRelatorio/>}
      {activeTab === 'config' && <TabConfig/>}

      {/* Modal */}
      {showNovoModal && <ModalNovo/>}
    </div>
  );
};

export default FiscalPage;
