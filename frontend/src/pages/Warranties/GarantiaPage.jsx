import { useState, useEffect, useCallback } from 'react';
import {
  Shield, ShieldCheck, ShieldAlert, ShieldOff,
  Plus, Search, Settings, Printer, Eye,
  Calendar, CheckCircle, AlertTriangle, Clock,
  ChevronRight, X, Save, RefreshCw, FileText, Link, Copy,
  History, Zap, Ban, Filter, BookOpen, Tag, ToggleLeft,
  ToggleRight, Trash2, ClipboardList, EyeOff, Pencil
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import api from '../../services/api';
import { toast } from 'react-toastify';

// ── Constantes ────────────────────────────────────────────────────────
const STATUS_CONFIG = {
  ativa:    { icon: ShieldCheck,  color: 'text-green-600 dark:text-green-400',  bg: 'bg-green-100 dark:bg-green-900/30',  badge: 'bg-green-500', label: 'Ativa' },
  expirada: { icon: ShieldOff,    color: 'text-gray-500',                        bg: 'bg-gray-100 dark:bg-gray-700',        badge: 'bg-gray-400',  label: 'Expirada' },
  acionada: { icon: ShieldAlert,  color: 'text-amber-600 dark:text-amber-400',  bg: 'bg-amber-100 dark:bg-amber-900/30',  badge: 'bg-amber-500', label: 'Acionada' },
  cancelada:{ icon: Shield,       color: 'text-red-600 dark:text-red-400',      bg: 'bg-red-100 dark:bg-red-900/30',      badge: 'bg-red-500',   label: 'Cancelada' },
};

const ACAO_ICONS = {
  criacao:     { icon: CheckCircle, color: 'text-blue-500',  bg: 'bg-blue-100 dark:bg-blue-900/30' },
  acionamento: { icon: Zap,         color: 'text-amber-500', bg: 'bg-amber-100 dark:bg-amber-900/30' },
  cancelamento:{ icon: Ban,         color: 'text-red-500',   bg: 'bg-red-100 dark:bg-red-900/30' },
  atualizacao: { icon: RefreshCw,   color: 'text-green-500', bg: 'bg-green-100 dark:bg-green-900/30' },
  assinatura:  { icon: CheckCircle, color: 'text-green-600', bg: 'bg-green-100 dark:bg-green-900/30' },
};

const formatDate = (d) => {
  if (!d) return '—';
  const [y, m, dd] = d.split('-');
  return `${dd}/${m}/${y}`;
};

const addDias = (dias) => {
  const d = new Date();
  d.setDate(d.getDate() + parseInt(dias));
  return d.toISOString().split('T')[0];
};

const diasRestantes = (dataFim) => {
  if (!dataFim) return null;
  return Math.ceil((new Date(dataFim) - new Date()) / 86400000);
};

// Badge de tipo de template
const TIPO_BADGE = {
  geral:     { label: 'Geral',     color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300' },
  entrada:   { label: 'Entrada',   color: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300' },
  saida:     { label: 'Saída',     color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300' },
  especifico:{ label: 'Específico',color: 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300' },
  venda:     { label: 'Venda',     color: 'bg-pink-100 text-pink-700 dark:bg-pink-900/40 dark:text-pink-300' },
};

// ── Componente Principal ─────────────────────────────────────────────
const GarantiaPage = () => {
  const [activeTab, setActiveTab] = useState('lista');
  const [garantias, setGarantias] = useState([]);
  const [config, setConfig] = useState({
    dias_mao_obra: 90, dias_pecas: 180, dias_produtos: 30,
    clausulas: 'A garantia cobre defeitos de fabricação e erros de instalação realizados por nosso técnico. A garantia é pessoal e intransferível.',
    exclusoes: 'Danos físicos causados por quedas, impactos ou mau uso. Danos por contato com líquidos ou oxidação. Defeitos causados por modificações não autorizadas. Desgaste natural do equipamento.',
    template_texto: '',
  });
  const [filterStatus, setFilterStatus] = useState('todos');
  const [filterDataInicio, setFilterDataInicio] = useState('');
  const [filterDataFim, setFilterDataFim] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [savingConfig, setSavingConfig] = useState(false);
  const [selectedGarantia, setSelectedGarantia] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showNovaModal, setShowNovaModal] = useState(false);
  const [novaForm, setNovaForm] = useState({
    tipo: 'servico', descricao: '', dias_garantia: 90,
    data_inicio: new Date().toISOString().split('T')[0],
    data_fim: addDias(90), cliente_id: '', ordem_servico_id: '', observacoes: ''
  });
  const [printingId, setPrintingId] = useState(null);
  const [historico, setHistorico] = useState([]);
  const [histLoading, setHistLoading] = useState(false);
  const [confirmAcao, setConfirmAcao] = useState(null); // 'acionar' | 'cancelar'
  const [motivoAcao, setMotivoAcao] = useState('');
  const [detailTab, setDetailTab] = useState('info');

  // ── Estados de Templates ──
  const [templates, setTemplates] = useState([]);
  const [templatesLoading, setTemplatesLoading] = useState(false);
  const [expandedTemplate, setExpandedTemplate] = useState(null);
  const [editingTemplate, setEditingTemplate] = useState(null); // template sendo editado
  const [showEditModal, setShowEditModal] = useState(false);
  const [savingTemplate, setSavingTemplate] = useState(false);

  const fetchGarantias = useCallback(async () => {
    try {
      const params = {};
      if (filterStatus !== 'todos') params.status = filterStatus;
      if (search) params.search = search;
      if (filterDataInicio) params.data_inicio = filterDataInicio;
      if (filterDataFim) params.data_fim = filterDataFim;
      const r = await api.get('/warranties', { params });
      setGarantias(r.data);
    } catch { toast.error('Erro ao carregar garantias'); }
  }, [filterStatus, search, filterDataInicio, filterDataFim]);

  const fetchConfig = async () => {
    try {
      const r = await api.get('/warranties/config');
      setConfig(r.data);
    } catch {}
  };

  const fetchTemplates = useCallback(async () => {
    setTemplatesLoading(true);
    try {
      const r = await api.get('/warranties/templates', { params: { ativo: 'todos' } });
      setTemplates(r.data);
    } catch { toast.error('Erro ao carregar templates'); }
    finally { setTemplatesLoading(false); }
  }, []);

  const toggleTemplate = async (id, ativo) => {
    try {
      await api.put(`/warranties/templates/${id}`, { ativo: ativo ? 0 : 1 });
      toast.success(ativo ? 'Template desativado' : 'Template ativado!');
      fetchTemplates();
    } catch { toast.error('Erro ao alterar template'); }
  };

  const deleteTemplate = async (id, nome) => {
    if (!window.confirm(`Remover o template "${nome}"?`)) return;
    try {
      await api.delete(`/warranties/templates/${id}`);
      toast.success('Template removido!');
      fetchTemplates();
    } catch { toast.error('Erro ao remover template'); }
  };

  const saveEditTemplate = async () => {
    if (!editingTemplate) return;
    setSavingTemplate(true);
    try {
      await api.put(`/warranties/templates/${editingTemplate.id}`, {
        ref_termo: editingTemplate.ref_termo,
        tipo: editingTemplate.tipo,
        tag: editingTemplate.tag || null,
        tempo_garantia: editingTemplate.tempo_garantia || null,
        texto: editingTemplate.texto,
        ativo: editingTemplate.ativo,
      });
      toast.success('Template atualizado!');
      setShowEditModal(false);
      setEditingTemplate(null);
      fetchTemplates();
    } catch { toast.error('Erro ao salvar template'); }
    finally { setSavingTemplate(false); }
  };

  useEffect(() => {
    fetchGarantias();
    fetchConfig();
    fetchTemplates();
  }, [fetchGarantias, fetchTemplates]);

  const saveConfig = async () => {
    setSavingConfig(true);
    try {
      await api.put('/warranties/config', config);
      toast.success('Configurações de garantia salvas!');
    } catch { toast.error('Erro ao salvar configurações'); }
    finally { setSavingConfig(false); }
  };

  const handlePrintTermo = async (id) => {
    setPrintingId(id);
    try {
      const r = await api.get(`/warranties/${id}/termo-html`, { responseType: 'text' });
      const janela = window.open('', '_blank', 'width=860,height=700');
      janela.document.write(r.data);
      janela.document.close();
      janela.focus();
      setTimeout(() => { janela.print(); }, 600);
    } catch { toast.error('Erro ao gerar termo de garantia'); }
    finally { setPrintingId(null); }
  };

  const handleNovaGarantia = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/warranties', novaForm);
      toast.success('Garantia criada com sucesso!');
      setShowNovaModal(false);
      fetchGarantias();
      setNovaForm({
        tipo: 'servico', descricao: '', dias_garantia: 90,
        data_inicio: new Date().toISOString().split('T')[0],
        data_fim: addDias(90), cliente_id: '', ordem_servico_id: '', observacoes: ''
      });
    } catch (err) { toast.error(err.response?.data?.error || 'Erro ao criar garantia'); }
    finally { setLoading(false); }
  };

  const copyQrLink = (url) => {
    navigator.clipboard.writeText(url)
      .then(() => toast.success('Link copiado!'))
      .catch(() => {
        const el = document.createElement('input');
        el.value = url;
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
        toast.success('Link copiado!');
      });
  };

  const fetchHistorico = async (id) => {
    setHistLoading(true);
    try {
      const r = await api.get(`/warranties/${id}/historico`);
      setHistorico(r.data);
    } catch { setHistorico([]); }
    finally { setHistLoading(false); }
  };

  const aconarGarantia = async (id) => {
    try {
      await api.post(`/warranties/${id}/acionar`, { motivo: motivoAcao });
      toast.success('Garantia acionada!');
      setConfirmAcao(null); setMotivoAcao('');
      setShowDetailModal(false); fetchGarantias();
    } catch (err) { toast.error(err.response?.data?.error || 'Erro ao acionar garantia'); }
  };

  const cancelarGarantia = async (id) => {
    try {
      await api.post(`/warranties/${id}/cancelar`, { motivo: motivoAcao });
      toast.success('Garantia cancelada.');
      setConfirmAcao(null); setMotivoAcao('');
      setShowDetailModal(false); fetchGarantias();
    } catch (err) { toast.error(err.response?.data?.error || 'Erro ao cancelar garantia'); }
  };

  // Contadores por status
  const counts = garantias.reduce((acc, g) => {
    acc[g.status] = (acc[g.status] || 0) + 1;
    return acc;
  }, {});

  // ── Tab: Lista de Garantias ──────────────────────────────────────
  const TabLista = () => (
    <div>
      {/* Cards de Sumário */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        {Object.entries(STATUS_CONFIG).map(([status, cfg]) => {
          const Icon = cfg.icon;
          return (
            <button key={status}
              onClick={() => setFilterStatus(filterStatus === status ? 'todos' : status)}
              className={`p-4 rounded-xl border-2 text-left transition-all hover:scale-105 ${
                filterStatus === status
                  ? `${cfg.bg} border-current ${cfg.color}`
                  : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:border-gray-300'
              }`}>
              <div className="flex items-center justify-between mb-1">
                <Icon className={`w-5 h-5 ${filterStatus === status ? cfg.color : 'text-gray-400'}`} />
                <span className={`text-2xl font-black ${filterStatus === status ? cfg.color : 'text-gray-700 dark:text-gray-200'}`}>
                  {counts[status] || 0}
                </span>
              </div>
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400">{cfg.label}</p>
            </button>
          );
        })}
      </div>

      {/* Barra de busca + filtros */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input type="text" placeholder="Buscar por cliente, equipamento ou número..."
            value={search} onChange={e => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border border-gray-200 dark:border-gray-700 rounded-xl bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white outline-none focus:border-blue-500 transition-colors"/>
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-gray-400"/>
          <input type="date" value={filterDataInicio} onChange={e => setFilterDataInicio(e.target.value)}
            className="border border-gray-200 dark:border-gray-700 rounded-lg px-2 py-2 text-xs bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 outline-none focus:border-blue-500"
            title="Início da garantia a partir de"/>
          <span className="text-gray-400 text-xs">até</span>
          <input type="date" value={filterDataFim} onChange={e => setFilterDataFim(e.target.value)}
            className="border border-gray-200 dark:border-gray-700 rounded-lg px-2 py-2 text-xs bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 outline-none focus:border-blue-500"
            title="Fim da garantia até"/>
          {(filterDataInicio || filterDataFim) && (
            <button onClick={() => { setFilterDataInicio(''); setFilterDataFim(''); }}
              className="text-xs text-red-400 hover:text-red-600 font-bold px-1">✕</button>
          )}
        </div>
        {filterStatus !== 'todos' && (
          <button onClick={() => setFilterStatus('todos')}
            className="flex items-center gap-1.5 px-3 py-2.5 text-xs font-semibold border border-gray-300 dark:border-gray-600 rounded-xl text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
            <X className="w-3.5 h-3.5"/> Limpar filtro
          </button>
        )}
        <button onClick={() => setShowNovaModal(true)}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors shadow-md ml-auto">
          <Plus className="w-4 h-4"/> Nova Garantia
        </button>
      </div>

      {/* Lista */}
      <div className="space-y-3">
        {garantias.length === 0 ? (
          <div className="text-center py-16">
            <Shield className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-3"/>
            <p className="text-gray-500 dark:text-gray-400 font-medium">Nenhuma garantia encontrada</p>
            <p className="text-xs text-gray-400 mt-1">As garantias são geradas automaticamente ao finalizar uma OS</p>
          </div>
        ) : garantias.map(g => {
          const statusCfg = STATUS_CONFIG[g.status] || STATUS_CONFIG.ativa;
          const Icon = statusCfg.icon;
          const dias = diasRestantes(g.data_fim);
          const vencendoEm7 = g.status === 'ativa' && dias !== null && dias <= 7 && dias >= 0;

          return (
            <div key={g.id}
              className={`bg-white dark:bg-gray-800 rounded-xl border-2 transition-all hover:shadow-md ${
                vencendoEm7 ? 'border-amber-400 dark:border-amber-600' : 'border-gray-100 dark:border-gray-700'}`}>
              <div className="p-4 flex items-center gap-4">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${statusCfg.bg}`}>
                  <Icon className={`w-5 h-5 ${statusCfg.color}`}/>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-gray-900 dark:text-white text-sm">
                      {g.numero_garantia || `GAR-${g.id}`}
                    </span>
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full text-white ${statusCfg.badge}`}>
                      {statusCfg.label}
                    </span>
                    {vencendoEm7 && (
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-amber-500 text-white flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3"/> Vence em {dias}d
                      </span>
                    )}
                    {g.numero_os && (
                      <span className="text-xs text-gray-400 dark:text-gray-500">OS: {g.numero_os}</span>
                    )}
                    {g.assinatura_data && (
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400 flex items-center gap-1">
                        <CheckCircle className="w-3 h-3"/> Assinada
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-300 truncate mt-0.5">
                    {g.cliente_nome || 'Cliente não identificado'}
                    {g.equipamento && ` • ${g.marca || ''} ${g.modelo || g.equipamento}`}
                  </p>
                  <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5 truncate">{g.descricao}</p>
                </div>
                <div className="text-right flex-shrink-0 hidden sm:block">
                  <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 justify-end mb-1">
                    <Calendar className="w-3.5 h-3.5"/>
                    <span>{formatDate(g.data_inicio)} → {formatDate(g.data_fim)}</span>
                  </div>
                  <div className="flex items-center gap-1 text-xs justify-end">
                    <Clock className="w-3.5 h-3.5 text-gray-400"/>
                    <span className={`font-semibold ${
                      dias === null ? 'text-gray-400' :
                      dias <= 0 ? 'text-red-500' :
                      dias <= 7 ? 'text-amber-500' : 'text-green-500'
                    }`}>
                      {dias === null ? '—' : dias <= 0 ? 'Vencida' : `${dias} dias restantes`}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <button onClick={() => handlePrintTermo(g.id)}
                    disabled={printingId === g.id}
                    title="Imprimir Termo de Garantia"
                    className="p-2 text-gray-400 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition-colors disabled:opacity-50">
                    {printingId === g.id ? <RefreshCw className="w-4 h-4 animate-spin"/> : <Printer className="w-4 h-4"/>}
                  </button>
                  <button onClick={() => { setSelectedGarantia(g); setShowDetailModal(true); setDetailTab('info'); }}
                    title="Ver detalhes + QR Code + Histórico"
                    className="p-2 text-gray-400 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition-colors">
                    <Eye className="w-4 h-4"/>
                  </button>
                  <ChevronRight className="w-4 h-4 text-gray-300 dark:text-gray-600"/>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  // ── Tab: Modelos de Termos ────────────────────────────────────────
  const TabTemplates = () => (
    <div>
      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-4 mb-6 flex items-start gap-3">
        <BookOpen className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0"/>
        <p className="text-sm text-blue-700 dark:text-blue-400">
          <strong>Modelos de Termos de Garantia:</strong> Estes templates foram importados do sistema Inforos e ficam disponíveis como referência ao emitir garantias. Templates desativados não aparecem como opção na criação de garantias.
        </p>
      </div>

      {templatesLoading ? (
        <div className="flex justify-center py-16">
          <RefreshCw className="w-7 h-7 animate-spin text-blue-500"/>
        </div>
      ) : templates.length === 0 ? (
        <div className="text-center py-16">
          <ClipboardList className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-3"/>
          <p className="text-gray-500 dark:text-gray-400 font-medium">Nenhum template cadastrado</p>
          <p className="text-xs text-gray-400 mt-1">Execute o script <code className="bg-gray-100 dark:bg-gray-700 px-1 rounded">importar_termos.mjs</code> para importar os modelos</p>
        </div>
      ) : (
        <div className="space-y-3">
          {templates.map(t => {
            const tipoCfg = TIPO_BADGE[t.tipo] || TIPO_BADGE.geral;
            const isExpanded = expandedTemplate === t.id;
            return (
              <div key={t.id}
                className={`bg-white dark:bg-gray-800 rounded-xl border-2 transition-all ${
                  t.ativo ? 'border-gray-100 dark:border-gray-700' : 'border-dashed border-gray-200 dark:border-gray-700 opacity-60'
                }`}>
                <div className="p-4">
                  <div className="flex items-start gap-3">
                    {/* Ícone */}
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                      t.ativo ? 'bg-blue-50 dark:bg-blue-900/30' : 'bg-gray-100 dark:bg-gray-700'
                    }`}>
                      <FileText className={`w-5 h-5 ${t.ativo ? 'text-blue-500' : 'text-gray-400'}`}/>
                    </div>

                    {/* Conteúdo */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-gray-900 dark:text-white text-sm">{t.ref_termo}</span>
                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${tipoCfg.color}`}>
                          {tipoCfg.label}
                        </span>
                        {t.tag && (
                          <span className="flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400">
                            <Tag className="w-3 h-3"/> {t.tag}
                          </span>
                        )}
                        {t.tempo_garantia && (
                          <span className="flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-400">
                            <Clock className="w-3 h-3"/> {t.tempo_garantia}
                          </span>
                        )}
                        {!t.ativo && (
                          <span className="text-xs px-2 py-0.5 rounded-full bg-gray-200 dark:bg-gray-700 text-gray-500">Inativo</span>
                        )}
                      </div>
                      <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                        Origem: {t.origem || 'manual'} • Cadastrado em {t.created_at ? new Date(t.created_at).toLocaleDateString('pt-BR') : '—'}
                      </p>
                    </div>

                    {/* Ações */}
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <button
                        onClick={() => setExpandedTemplate(isExpanded ? null : t.id)}
                        title={isExpanded ? 'Ocultar texto' : 'Ver texto completo'}
                        className="p-2 text-gray-400 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition-colors">
                        {isExpanded ? <EyeOff className="w-4 h-4"/> : <Eye className="w-4 h-4"/>}
                      </button>
                      <button
                        onClick={() => { setEditingTemplate({...t}); setShowEditModal(true); }}
                        title="Editar template"
                        className="p-2 text-gray-400 hover:text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 rounded-lg transition-colors">
                        <Pencil className="w-4 h-4"/>
                      </button>
                      <button
                        onClick={() => toggleTemplate(t.id, t.ativo)}
                        title={t.ativo ? 'Desativar template' : 'Ativar template'}
                        className="p-2 text-gray-400 hover:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/30 rounded-lg transition-colors">
                        {t.ativo
                          ? <ToggleRight className="w-4 h-4 text-green-500"/>
                          : <ToggleLeft className="w-4 h-4 text-gray-400"/>}
                      </button>
                      <button
                        onClick={() => deleteTemplate(t.id, t.ref_termo)}
                        title="Remover template"
                        className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors">
                        <Trash2 className="w-4 h-4"/>
                      </button>
                    </div>
                  </div>

                  {/* Texto expandido */}
                  {isExpanded && (
                    <div className="mt-3 ml-13">
                      <div className="bg-gray-50 dark:bg-gray-900/50 border border-gray-200 dark:border-gray-700 rounded-xl p-4">
                        <p className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">Texto do termo:</p>
                        <pre className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap font-sans leading-relaxed">{t.texto}</pre>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Rodapé com contagem */}
      {templates.length > 0 && (
        <div className="mt-4 text-center">
          <p className="text-xs text-gray-400">
            {templates.filter(t => t.ativo).length} ativos · {templates.filter(t => !t.ativo).length} inativos · {templates.length} total
          </p>
        </div>
      )}
    </div>
  );

  // ── Tab: Configurações de Garantia ──────────────────────────────
  const TabConfig = () => (
    <div className="max-w-3xl">
      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-4 mb-6">
        <p className="text-sm text-blue-700 dark:text-blue-400">
          <strong>⚙️ Configurações Globais:</strong> Os prazos e cláusulas aqui serão usados como padrão ao gerar termos de garantia automaticamente ao encerrar uma OS.
        </p>
      </div>

      {/* Prazos */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 mb-4">
        <h3 className="text-sm font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wide mb-4 flex items-center gap-2">
          <Clock className="w-4 h-4 text-blue-500"/> Prazos Padrão de Garantia
        </h3>
        <div className="grid grid-cols-3 gap-4">
          {[
            { key: 'dias_mao_obra', label: 'Mão de obra', icon: '🔧', desc: 'Serviços realizados pelo técnico' },
            { key: 'dias_pecas',    label: 'Peças trocadas', icon: '📦', desc: 'Peças e componentes instalados' },
            { key: 'dias_produtos', label: 'Produtos vendidos', icon: '🛍️', desc: 'Produtos vendidos no PDV' },
          ].map(({ key, label, icon, desc }) => (
            <div key={key} className="text-center">
              <div className="text-2xl mb-2">{icon}</div>
              <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">{label}</label>
              <p className="text-xs text-gray-400 dark:text-gray-500 mb-2 leading-tight">{desc}</p>
              <div className="flex items-center justify-center gap-2">
                <input type="number" min="1" max="3650"
                  value={config[key] || 90}
                  onChange={e => setConfig(p => ({ ...p, [key]: parseInt(e.target.value) || 90 }))}
                  className="w-20 text-center border-b-2 border-blue-400 pb-1 text-lg font-bold text-blue-600 dark:text-blue-400 bg-transparent outline-none"/>
                <span className="text-xs text-gray-400">dias</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Cláusulas */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 mb-4">
        <h3 className="text-sm font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wide mb-4 flex items-center gap-2">
          <FileText className="w-4 h-4 text-blue-500"/> Cláusulas e Termos
        </h3>
        <div className="mb-4">
          <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">O que a garantia cobre</label>
          <textarea rows={4}
            value={config.clausulas || ''}
            onChange={e => setConfig(p => ({ ...p, clausulas: e.target.value }))}
            className="w-full border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 text-sm bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-200 outline-none focus:border-blue-500 resize-none"
            placeholder="Descreva o que a garantia cobre..."/>
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">Exclusões de Garantia</label>
          <textarea rows={4}
            value={config.exclusoes || ''}
            onChange={e => setConfig(p => ({ ...p, exclusoes: e.target.value }))}
            className="w-full border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 text-sm bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-200 outline-none focus:border-blue-500 resize-none"
            placeholder="Liste o que NÃO é coberto pela garantia..."/>
        </div>
      </div>

      <div className="flex justify-end">
        <button onClick={saveConfig} disabled={savingConfig}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-semibold text-sm transition-colors shadow-md disabled:opacity-50">
          {savingConfig ? <RefreshCw className="w-4 h-4 animate-spin"/> : <Save className="w-4 h-4"/>}
          Salvar Configurações
        </button>
      </div>
    </div>
  );

  // ── Modal: Detalhes da Garantia ─────────────────────────────────
  const ModalDetalhes = () => {
    if (!selectedGarantia) return null;
    const g = selectedGarantia;
    const statusCfg = STATUS_CONFIG[g.status] || STATUS_CONFIG.ativa;
    const Icon = statusCfg.icon;
    const dias = diasRestantes(g.data_fim);
    const qrUrl = g.qr_token ? `${window.location.origin}/garantia/${g.qr_token}` : null;

    return (
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-100 dark:border-gray-700">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${statusCfg.bg}`}>
                <Icon className={`w-5 h-5 ${statusCfg.color}`}/>
              </div>
              <div>
                <h2 className="font-bold text-gray-900 dark:text-white text-sm">{g.numero_garantia}</h2>
                <p className="text-xs text-gray-400">{statusCfg.label}</p>
              </div>
            </div>
            <button onClick={() => { setShowDetailModal(false); setDetailTab('info'); setConfirmAcao(null); }}
              className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors">
              <X className="w-5 h-5"/>
            </button>
          </div>

          {/* Sub-tabs */}
          <div className="flex border-b border-gray-100 dark:border-gray-700 px-6">
            {[{ id: 'info', label: 'Detalhes' }, { id: 'hist', label: 'Histórico' }, { id: 'acoes', label: 'Ações' }].map(t => (
              <button key={t.id}
                onClick={() => {
                  setDetailTab(t.id);
                  if (t.id === 'hist') fetchHistorico(g.id);
                }}
                className={`px-4 py-3 text-sm font-semibold border-b-2 transition-colors ${
                  detailTab === t.id ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
                }`}>
                {t.label}
              </button>
            ))}
          </div>

          <div className="p-6">
            {/* Tab Info */}
            {detailTab === 'info' && <div className="space-y-4">
              {/* Prazo */}
              <div className={`rounded-xl p-4 ${dias !== null && dias <= 0 ? 'bg-red-50 dark:bg-red-900/20' : dias !== null && dias <= 7 ? 'bg-amber-50 dark:bg-amber-900/20' : 'bg-green-50 dark:bg-green-900/20'}`}>
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 font-semibold">Período de garantia</p>
                    <p className="font-bold text-gray-900 dark:text-white">{formatDate(g.data_inicio)} → {formatDate(g.data_fim)}</p>
                  </div>
                  <div className="text-right">
                    <p className={`text-xl font-black ${dias === null ? 'text-gray-400' : dias <= 0 ? 'text-red-600' : dias <= 7 ? 'text-amber-600' : 'text-green-600'}`}>
                      {dias === null ? '—' : dias <= 0 ? 'Vencida' : `${dias}d`}
                    </p>
                    <p className="text-xs text-gray-400">restantes</p>
                  </div>
                </div>
              </div>

              {/* QR Code */}
              {qrUrl ? (
                <div className="border border-gray-200 dark:border-gray-700 rounded-xl p-4">
                  <p className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-3 flex items-center gap-1.5">
                    <Link className="w-3.5 h-3.5"/> QR Code de Validação Pública
                  </p>
                  <div className="flex items-center gap-4">
                    <div className="bg-white p-2 rounded-lg border border-gray-100 flex-shrink-0">
                      <QRCodeSVG value={qrUrl} size={88} level="M"/>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
                        O cliente escaneia este QR Code para validar e assinar digitalmente a garantia.
                      </p>
                      <div className="flex items-center gap-1.5">
                        <input readOnly value={qrUrl}
                          className="flex-1 text-xs border border-gray-200 dark:border-gray-700 rounded-lg px-2 py-1.5 bg-gray-50 dark:bg-gray-700/50 text-gray-500 dark:text-gray-400 outline-none truncate"/>
                        <button onClick={() => copyQrLink(qrUrl)}
                          className="p-1.5 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition-colors flex-shrink-0">
                          <Copy className="w-3.5 h-3.5"/>
                        </button>
                      </div>
                      {g.assinatura_data && (
                        <div className="mt-2 flex items-center gap-1.5 text-xs text-green-600 dark:text-green-400 font-semibold">
                          <CheckCircle className="w-3.5 h-3.5"/>
                          Assinada digitalmente
                          {g.assinatura_timestamp && ` em ${new Date(g.assinatura_timestamp).toLocaleDateString('pt-BR')}`}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="border border-dashed border-gray-200 dark:border-gray-700 rounded-xl p-4 text-center">
                  <p className="text-xs text-gray-400">QR Code disponível apenas para garantias salvas com token</p>
                </div>
              )}

              {/* Dados */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-xs text-gray-400 uppercase tracking-wide font-semibold">Cliente</p>
                  <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{g.cliente_nome || '—'}</p>
                </div>
                {g.numero_os && (
                  <div>
                    <p className="text-xs text-gray-400 uppercase tracking-wide font-semibold">Ordem de Serviço</p>
                    <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{g.numero_os}</p>
                  </div>
                )}
              </div>
              <div>
                <p className="text-xs text-gray-400 uppercase tracking-wide font-semibold mb-1">Serviço coberto</p>
                <p className="text-sm text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3">{g.descricao}</p>
              </div>

              <div className="flex gap-3 pt-2">
                <button onClick={() => { handlePrintTermo(g.id); setShowDetailModal(false); }}
                  className="flex-1 flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-xl text-sm font-semibold transition-colors">
                  <Printer className="w-4 h-4"/> Imprimir Termo
                </button>
                <button onClick={() => { setShowDetailModal(false); setDetailTab('info'); }}
                  className="px-4 py-2.5 border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 rounded-xl text-sm font-semibold hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                  Fechar
                </button>
              </div>
            </div>}

            {/* Tab Histórico */}
            {detailTab === 'hist' && <div>
              {histLoading ? (
                <div className="flex justify-center py-8"><RefreshCw className="w-6 h-6 animate-spin text-blue-500"/></div>
              ) : historico.length === 0 ? (
                <div className="text-center py-10">
                  <History className="w-10 h-10 text-gray-300 dark:text-gray-600 mx-auto mb-2"/>
                  <p className="text-gray-400 text-sm">Nenhum evento registrado ainda</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {historico.map((h, i) => {
                    const cfg = ACAO_ICONS[h.acao] || ACAO_ICONS.atualizacao;
                    const HIcon = cfg.icon;
                    return (
                      <div key={i} className="flex items-start gap-3">
                        <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${cfg.bg}`}>
                          <HIcon className={`w-3.5 h-3.5 ${cfg.color}`}/>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-gray-800 dark:text-gray-200 capitalize">{h.acao.replace('_', ' ')}</p>
                          {h.descricao && <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{h.descricao}</p>}
                          <p className="text-xs text-gray-400 mt-0.5">
                            {h.created_at ? new Date(h.created_at).toLocaleString('pt-BR') : '—'}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>}

            {/* Tab Ações */}
            {detailTab === 'acoes' && <div className="space-y-4">
              {confirmAcao ? (
                <div className={`rounded-xl p-4 border-2 ${confirmAcao === 'acionar' ? 'border-amber-400 bg-amber-50 dark:bg-amber-900/10' : 'border-red-400 bg-red-50 dark:bg-red-900/10'}`}>
                  <p className="text-sm font-bold text-gray-800 dark:text-gray-200 mb-3">
                    {confirmAcao === 'acionar' ? '⚡ Confirmar acionamento da garantia?' : '❌ Confirmar cancelamento da garantia?'}
                  </p>
                  <textarea rows={2} placeholder="Motivo (opcional)..."
                    value={motivoAcao} onChange={e => setMotivoAcao(e.target.value)}
                    className="w-full border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-white outline-none focus:border-blue-500 resize-none mb-3"/>
                  <div className="flex gap-2">
                    <button
                      onClick={() => confirmAcao === 'acionar' ? aconarGarantia(g.id) : cancelarGarantia(g.id)}
                      className={`flex-1 py-2 rounded-lg text-sm font-bold text-white transition-colors ${confirmAcao === 'acionar' ? 'bg-amber-500 hover:bg-amber-600' : 'bg-red-500 hover:bg-red-600'}`}>
                      Confirmar
                    </button>
                    <button onClick={() => { setConfirmAcao(null); setMotivoAcao(''); }}
                      className="flex-1 py-2 rounded-lg text-sm font-semibold border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                      Cancelar
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {g.status === 'ativa' && (
                    <button onClick={() => setConfirmAcao('acionar')}
                      className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold bg-amber-500 hover:bg-amber-600 text-white transition-colors">
                      <Zap className="w-4 h-4"/> Acionar Garantia
                    </button>
                  )}
                  {['ativa','acionada'].includes(g.status) && (
                    <button onClick={() => setConfirmAcao('cancelar')}
                      className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold bg-red-500 hover:bg-red-600 text-white transition-colors">
                      <Ban className="w-4 h-4"/> Cancelar Garantia
                    </button>
                  )}
                  <button onClick={() => { handlePrintTermo(g.id); setShowDetailModal(false); }}
                    className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white transition-colors">
                    <Printer className="w-4 h-4"/> Imprimir Termo de Garantia
                  </button>
                  {!['ativa','acionada'].includes(g.status) && (
                    <p className="text-center text-xs text-gray-400 py-4">
                      Nenhuma ação disponível para garantia {g.status}.
                    </p>
                  )}
                </div>
              )}
            </div>}
          </div>
        </div>
      </div>
    );
  };

  // ── Modal: Nova Garantia ─────────────────────────────────────────
  const ModalNovaGarantia = () => (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-lg">
        <div className="flex items-center justify-between p-6 border-b border-gray-100 dark:border-gray-700">
          <h2 className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Shield className="w-5 h-5 text-blue-500"/> Nova Garantia Manual
          </h2>
          <button onClick={() => setShowNovaModal(false)} className="p-2 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg">
            <X className="w-5 h-5"/>
          </button>
        </div>
        <form onSubmit={handleNovaGarantia} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1">Tipo</label>
              <select value={novaForm.tipo} onChange={e => setNovaForm(p => ({ ...p, tipo: e.target.value }))}
                className="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-white outline-none focus:border-blue-500">
                <option value="servico">Serviço / Mão de obra</option>
                <option value="peca">Peça / Componente</option>
                <option value="produto">Produto vendido</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1">Dias de Garantia</label>
              <input type="number" min="1" max="3650"
                value={novaForm.dias_garantia}
                onChange={e => setNovaForm(p => ({
                  ...p, dias_garantia: parseInt(e.target.value) || 90,
                  data_fim: addDias(parseInt(e.target.value) || 90)
                }))}
                className="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-white outline-none focus:border-blue-500"/>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1">Descrição do serviço/produto</label>
            <textarea rows={3} required
              value={novaForm.descricao}
              onChange={e => setNovaForm(p => ({ ...p, descricao: e.target.value }))}
              className="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-white outline-none focus:border-blue-500 resize-none"
              placeholder="Descreva o serviço ou produto coberto pela garantia..."/>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1">Início</label>
              <input type="date" value={novaForm.data_inicio}
                onChange={e => setNovaForm(p => ({ ...p, data_inicio: e.target.value }))}
                className="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-white outline-none focus:border-blue-500"/>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1">Vencimento</label>
              <input type="date" value={novaForm.data_fim}
                onChange={e => setNovaForm(p => ({ ...p, data_fim: e.target.value }))}
                className="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-white outline-none focus:border-blue-500"/>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1">Nº da OS (opcional)</label>
            <input type="text" value={novaForm.ordem_servico_id}
              onChange={e => setNovaForm(p => ({ ...p, ordem_servico_id: e.target.value }))}
              className="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-white outline-none focus:border-blue-500"
              placeholder="ID da OS relacionada (se houver)"/>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="submit" disabled={loading}
              className="flex-1 flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-xl text-sm font-semibold transition-colors disabled:opacity-50">
              {loading ? <RefreshCw className="w-4 h-4 animate-spin"/> : <CheckCircle className="w-4 h-4"/>}
              Criar Garantia
            </button>
            <button type="button" onClick={() => setShowNovaModal(false)}
              className="px-4 py-2.5 border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 rounded-xl text-sm font-semibold hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
              Cancelar
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  // ── Render Principal ────────────────────────────────────────────
  return (
    <div className="bg-gray-50 dark:bg-gray-900 min-h-screen p-5">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-black text-gray-900 dark:text-white flex items-center gap-2.5">
            <ShieldCheck className="w-6 h-6 text-blue-500"/> Garantias
          </h1>
          <p className="text-sm text-gray-400 dark:text-gray-500 mt-0.5">
            Gerencie e emita termos de garantia com QR Code, assinatura digital e histórico de eventos
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={fetchGarantias}
            className="p-2 text-gray-500 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition-colors">
            <RefreshCw className="w-4 h-4"/>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 dark:bg-gray-800 rounded-xl p-1 mb-6 w-fit">
        {[
          { id: 'lista',     label: 'Lista de Garantias', icon: Shield },
          { id: 'templates', label: 'Modelos de Termos',  icon: BookOpen, badge: templates.length || null },
          { id: 'config',    label: 'Configurações',      icon: Settings },
        ].map(({ id, label, icon: Icon, badge }) => (
          <button key={id} onClick={() => setActiveTab(id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
              activeTab === id
                ? 'bg-white dark:bg-gray-700 text-blue-600 dark:text-blue-400 shadow-sm'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
            }`}>
            <Icon className="w-4 h-4"/> {label}
            {badge ? (
              <span className="bg-blue-500 text-white text-xs font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center leading-none">
                {badge}
              </span>
            ) : null}
          </button>
        ))}
      </div>

      {/* Conteúdo */}
      {activeTab === 'lista'     && <TabLista/>}
      {activeTab === 'templates' && <TabTemplates/>}
      {activeTab === 'config'    && <TabConfig/>}

      {/* Modais */}
      {showDetailModal && <ModalDetalhes/>}
      {showNovaModal && <ModalNovaGarantia/>}

      {/* Modal Editar Template */}
      {showEditModal && editingTemplate && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-100 dark:border-gray-700">
              <h2 className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <Pencil className="w-5 h-5 text-indigo-500"/> Editar Template
              </h2>
              <button onClick={() => { setShowEditModal(false); setEditingTemplate(null); }}
                className="p-2 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg">
                <X className="w-5 h-5"/>
              </button>
            </div>
            <div className="p-6 space-y-4">
              {/* Nome */}
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1">Nome do Termo</label>
                <input type="text" value={editingTemplate.ref_termo}
                  onChange={e => setEditingTemplate(p => ({ ...p, ref_termo: e.target.value }))}
                  className="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-white outline-none focus:border-indigo-500"/>
              </div>
              {/* Tipo + Tag + Prazo */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1">Tipo</label>
                  <select value={editingTemplate.tipo}
                    onChange={e => setEditingTemplate(p => ({ ...p, tipo: e.target.value }))}
                    className="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-white outline-none focus:border-indigo-500">
                    <option value="geral">Geral</option>
                    <option value="entrada">Entrada</option>
                    <option value="saida">Saída</option>
                    <option value="especifico">Específico</option>
                    <option value="venda">Venda</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1">Tag (opcional)</label>
                  <input type="text" value={editingTemplate.tag || ''}
                    onChange={e => setEditingTemplate(p => ({ ...p, tag: e.target.value }))}
                    placeholder="ex: iphone, notebook..."
                    className="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-white outline-none focus:border-indigo-500"/>
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1">Prazo (opcional)</label>
                  <input type="text" value={editingTemplate.tempo_garantia || ''}
                    onChange={e => setEditingTemplate(p => ({ ...p, tempo_garantia: e.target.value }))}
                    placeholder="ex: 90 dias"
                    className="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-white outline-none focus:border-indigo-500"/>
                </div>
              </div>
              {/* Texto do Termo */}
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1">Texto do Termo</label>
                <textarea rows={12} value={editingTemplate.texto}
                  onChange={e => setEditingTemplate(p => ({ ...p, texto: e.target.value }))}
                  className="w-full border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 text-sm bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-200 outline-none focus:border-indigo-500 resize-y font-mono leading-relaxed"/>
              </div>
              {/* Ativo */}
              <div className="flex items-center gap-3">
                <button onClick={() => setEditingTemplate(p => ({ ...p, ativo: p.ativo ? 0 : 1 }))}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                    editingTemplate.ativo
                      ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                      : 'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400'
                  }`}>
                  {editingTemplate.ativo ? <ToggleRight className="w-4 h-4"/> : <ToggleLeft className="w-4 h-4"/>}
                  {editingTemplate.ativo ? 'Ativo' : 'Inativo'}
                </button>
                <span className="text-xs text-gray-400">Templates inativos não aparecem na criação de garantias</span>
              </div>
              {/* Botões */}
              <div className="flex gap-3 pt-2">
                <button onClick={saveEditTemplate} disabled={savingTemplate}
                  className="flex-1 flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 rounded-xl text-sm font-semibold transition-colors disabled:opacity-50">
                  {savingTemplate ? <RefreshCw className="w-4 h-4 animate-spin"/> : <Save className="w-4 h-4"/>}
                  Salvar Alterações
                </button>
                <button onClick={() => { setShowEditModal(false); setEditingTemplate(null); }}
                  className="px-4 py-2.5 border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 rounded-xl text-sm font-semibold hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GarantiaPage;
