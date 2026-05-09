import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, DollarSign, Eye, Printer, Mail, MessageCircle,
  Wrench, Package, Tag, FileText, StickyNote, Plus, Trash2,
  Edit2, Check, X, ChevronDown, ShieldCheck, RefreshCw, Clock,
  ChevronRight, AlertCircle, CheckCircle2
} from 'lucide-react';

import api from '../../services/api';
import { toast } from 'react-toastify';
import { usePermissions } from '../../hooks/usePermissions';

const STATUS_OPTIONS = [
  { value: 'aguardando',      label: 'Aguardando',         bg: 'bg-gray-100 dark:bg-gray-700',            text: 'text-gray-700 dark:text-gray-300' },
  { value: 'em_analise',     label: 'Em Análise',         bg: 'bg-blue-100 dark:bg-blue-900/40',         text: 'text-blue-700 dark:text-blue-400' },
  { value: 'aprovado',       label: 'Aprovado',            bg: 'bg-emerald-100 dark:bg-emerald-900/40',   text: 'text-emerald-700 dark:text-emerald-400' },
  { value: 'aguardando_peca',label: 'Aguardando Peça',    bg: 'bg-orange-100 dark:bg-orange-900/40',     text: 'text-orange-700 dark:text-orange-400' },
  { value: 'em_andamento',   label: 'Em Andamento',        bg: 'bg-yellow-100 dark:bg-yellow-900/40',     text: 'text-yellow-700 dark:text-yellow-400' },
  { value: 'concluido',      label: 'Pronto p/ Retirar',  bg: 'bg-purple-100 dark:bg-purple-900/40',     text: 'text-purple-700 dark:text-purple-400' },
  { value: 'entregue',       label: 'Entregue',            bg: 'bg-green-100 dark:bg-green-900/40',       text: 'text-green-700 dark:text-green-400' },
  { value: 'cancelado',      label: 'Cancelado',           bg: 'bg-red-100 dark:bg-red-900/40',          text: 'text-red-700 dark:text-red-400' },
];

const formatMoney = (v) => `R$ ${Number(v || 0).toFixed(2).replace('.', ',')}`;


// ── CurrencyInput — deve ficar FORA do componente para evitar remount a cada re-render ──
const CurrencyInput = ({ value, onChange, className, placeholder = '0,00' }) => {
  const [text, setText] = useState(() => {
    const n = parseFloat(String(value || '').replace(',', '.'));
    return (!isNaN(n) && n > 0) ? n.toFixed(2).replace('.', ',') : '';
  });
  const [focused, setFocused] = useState(false);

  // Só sincroniza com o valor externo quando o campo NAO está em foco
  useEffect(() => {
    if (!focused) {
      const n = parseFloat(String(value || '').replace(',', '.'));
      setText((!isNaN(n) && n > 0) ? n.toFixed(2).replace('.', ',') : '');
    }
  }, [value, focused]);

  const handleChange = (e) => {
    // Permite: dígitos, vírgula, ponto
    const v = e.target.value.replace(/[^\d,\.]/g, '');
    setText(v);
    const num = parseFloat(v.replace(',', '.'));
    onChange(!isNaN(num) && num > 0 ? String(num) : '');
  };

  const handleBlur = () => {
    setFocused(false);
    const n = parseFloat(String(text).replace(',', '.'));
    if (!isNaN(n) && n > 0) {
      setText(n.toFixed(2).replace('.', ','));
      onChange(String(n));
    } else {
      setText('');
      onChange('');
    }
  };

  return (
    <div className="relative flex items-center">
      <span className={`absolute left-2 z-10 text-xs font-semibold pointer-events-none select-none ${
        text ? 'text-gray-500 dark:text-gray-400' : 'text-gray-300 dark:text-gray-600'
      }`}>R$</span>
      <input
        type="text"
        inputMode="decimal"
        value={text}
        placeholder={placeholder}
        onFocus={() => setFocused(true)}
        onChange={handleChange}
        onBlur={handleBlur}
        className={`${className} pl-7`}
      />
    </div>
  );
};

const formatarData = (iso) => {
  if (!iso) return '-';
  // SQLite salva como '2026-03-24 00:20:00' (espaço) ou '2026-03-24T00:20:00' (ISO)
  const datePart = String(iso).split('T')[0].split(' ')[0];
  const parts = datePart.split('-');
  if (parts.length !== 3) return '-';
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
};

const ServiceOrderDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { podeCancelar } = usePermissions();

  const [order, setOrder]             = useState(null);
  const [loading, setLoading]         = useState(true);
  const [activeTab, setActiveTab]     = useState('detalhes');
  const [showFaturarModal, setShowFaturarModal] = useState(false);
  const [formaPagFaturar, setFormaPagFaturar]   = useState('');

  const [showStatusMenu, setShowStatusMenu] = useState(false);

  const [servicos, setServicos]       = useState([]);
  const [svcForm, setSvcForm]         = useState({ nome: '', preco: '', quantidade: 1 });
  const [svcSearch, setSvcSearch]     = useState('');
  const [svcCatalogo, setSvcCatalogo] = useState([]);
  const [svcDropdown, setSvcDropdown] = useState(false);
  const [editingSvc, setEditingSvc]   = useState(null);

  // Peças do estoque
  const [pecas, setPecas]             = useState([]);
  const [estoqueItens, setEstoqueItens] = useState([]);
  const [pecaSearch, setPecaSearch]   = useState('');
  const [pecaDropdown, setPecaDropdown] = useState(false);
  const [pecaForm, setPecaForm]       = useState({ item_id: null, nome: '', preco: '', quantidade: 1 });
  const [editingPeca, setEditingPeca] = useState(null);

  // Desconto
  const [desconto, setDesconto]       = useState({ tipo: 'valor', valor: 0 });
  const [descontoEdit, setDescontoEdit] = useState(false);

  // Anotações
  const [anotacao, setAnotacao]       = useState('');
  const [anotacaoSaved, setAnotacaoSaved] = useState('');

  // Garantia
  const [showGerarGarantiaModal, setShowGerarGarantiaModal] = useState(false);
  const [gerandoGarantia, setGerandoGarantia] = useState(false);
  const [garantiaGerada, setGarantiaGerada] = useState(null);
  const [warrantyTemplates, setWarrantyTemplates] = useState([]);
  const [selectedTemplate, setSelectedTemplate] = useState('');


  const [lojaConfig, setLojaConfig] = useState({});
  const [whatsappModal, setWhatsappModal] = useState({ isOpen: false, phone: '', message: '' });

  useEffect(() => { fetchOrder(); fetchCatalogo(); fetchEstoque(); fetchLojaConfig(); fetchTemplates(); }, [id]);

  const fetchTemplates = async () => {
    try {
      const r = await api.get('/warranties/templates', { params: { ativo: '1' } });
      setWarrantyTemplates(r.data || []);
      const defaultTpl = r.data.find(t => t.ref_termo === 'Termo de Garantia Padrão');
      if (defaultTpl) setSelectedTemplate(defaultTpl.id);
      else if (r.data.length > 0) setSelectedTemplate(r.data[0].id);
    } catch { /* sem templates */ }
  };

  const fetchLojaConfig = async () => {
    try {
      const r = await api.get('/settings');
      let config = r.data || {};
      if (typeof config.msg_whatsapp === 'string') {
        try { config.msg_whatsapp = JSON.parse(config.msg_whatsapp); } catch {}
      }
      setLojaConfig(config);
    } catch { /* sem config = usa nome padrão */ }
  };

  const fetchOrder = async () => {
    setLoading(true);
    try {
      const r = await api.get(`/service-orders/${id}`);
      const o = r.data;
      setOrder(o);
      setServicos(o.servicos || []);
      setPecas(o.pecas || []);
      // desconto pode vir como string JSON do banco
      const descontoRaw = o.desconto;
      let descontoObj = { tipo: 'valor', valor: 0 };
      if (descontoRaw) {
        try {
          const parsed = typeof descontoRaw === 'string' ? JSON.parse(descontoRaw) : descontoRaw;
          if (parsed && typeof parsed === 'object' && parsed.tipo) descontoObj = parsed;
        } catch {}
      }
      setDesconto(descontoObj);
      setAnotacao(o.anotacoes_internas || '');
      setAnotacaoSaved(o.anotacoes_internas || '');
    } catch { toast.error('Erro ao carregar OS'); navigate('/app/service-orders'); }
    finally { setLoading(false); }
  };

  const fetchCatalogo = async () => {
    // /services endpoint is optional — catalog is empty if not available
    try { const r = await api.get('/services'); setSvcCatalogo(r.data || []); } catch { setSvcCatalogo([]); }
  };

  const fetchEstoque = async () => {
    try {
      const r = await api.get('/stock');
      const data = Array.isArray(r.data) ? r.data : (r.data.produtos || []);
      setEstoqueItens(data);
    } catch {}
  };

  const [managerPassword, setManagerPassword] = useState('');
  const [managerPasswordModal, setManagerPasswordModal] = useState(false);
  const [pendingStatus, setPendingStatus] = useState(null);

  const handleStatusChange = async (newStatus, password = '') => {
    // Cancelamento SEMPRE exige senha — abre o modal proativamente
    if (newStatus === 'cancelado' && !password) {
      setPendingStatus(newStatus);
      setManagerPasswordModal(true);
      setShowStatusMenu(false);
      return;
    }
    try {
      await api.put(`/service-orders/${id}/status`, { status: newStatus, manager_password: password });
      setOrder(prev => ({ ...prev, status: newStatus }));
      setShowStatusMenu(false);
      setManagerPasswordModal(false);
      setManagerPassword('');
      toast.success('Status atualizado!');

      // Notificação Automática de WhatsApp
      if (lojaConfig.msg_whatsapp && lojaConfig.msg_whatsapp[newStatus] && order.cliente_telefone) {
        const tel = order.cliente_telefone.replace(/\D/g, '');
        let msg = lojaConfig.msg_whatsapp[newStatus];
        msg = msg.replace(/\{nome_cliente\}/g, order.cliente_nome || 'Cliente');
        msg = msg.replace(/\{numero_os\}/g, order.numero_os);
        msg = msg.replace(/\{aparelho\}/g, `${order.marca || ''} ${order.modelo || ''}`.trim());
        
        // Recalcular total se necessário, ou usar o valor já existente
        const totalFinalCurrent = Math.max(0, (servicos.reduce((a, s) => a + (parseFloat(s.preco) * parseInt(s.quantidade || 1)), 0) + pecas.reduce((a, p) => a + (parseFloat(p.preco) * parseInt(p.quantidade || 1)), 0)) - (desconto.tipo === 'percent' ? ((servicos.reduce((a, s) => a + (parseFloat(s.preco) * parseInt(s.quantidade || 1)), 0) + pecas.reduce((a, p) => a + (parseFloat(p.preco) * parseInt(p.quantidade || 1)), 0)) * parseFloat(desconto.valor || 0)) / 100 : parseFloat(desconto.valor || 0)));
        msg = msg.replace(/\{valor_total\}/g, formatMoney(totalFinalCurrent));
        
        setWhatsappModal({ isOpen: true, phone: tel, message: msg });
      }
    } catch (e) {
      if (e.response?.data?.requires_manager_password) {
        setPendingStatus(newStatus);
        setManagerPasswordModal(true);
      } else {
        toast.error(e.response?.data?.error || 'Erro ao atualizar status');
      }
    }
  };

  // Filtra opção 'cancelado' para quem não tem permissão
  const statusOpcoes = podeCancelar
    ? STATUS_OPTIONS
    : STATUS_OPTIONS.filter(s => s.value !== 'cancelado');

  const getStatus = (val) => STATUS_OPTIONS.find(s => s.value === val) || STATUS_OPTIONS[0];

  // ── SERVIÇOS ─────────────────────────────────────────────
  const filteredCatalogo = svcSearch
    ? svcCatalogo.filter(s => s.nome?.toLowerCase().includes(svcSearch.toLowerCase())).slice(0, 8)
    : [];

  const addServico = async () => {
    if (!svcForm.nome || !svcForm.preco) return toast.warn('Preencha nome e preço');
    try {
      const r = await api.post(`/service-orders/${id}/servicos`, {
        nome: svcForm.nome, preco: parseFloat(svcForm.preco), quantidade: svcForm.quantidade
      });
      setServicos(prev => [...prev, r.data]);
      setSvcForm({ nome: '', preco: '', quantidade: 1 }); setSvcSearch('');
      toast.success('Serviço adicionado!');
    } catch { toast.error('Erro ao adicionar serviço'); }
  };

  const removeServico = async (sid) => {
    if (!confirm('Remover serviço?')) return;
    try { await api.delete(`/service-orders/${id}/servicos/${sid}`); setServicos(prev => prev.filter(s => s.id !== sid)); }
    catch { toast.error('Erro ao remover serviço'); }
  };

  const saveEditSvc = async (svc) => {
    try {
      await api.put(`/service-orders/${id}/servicos/${svc.id}`, { nome: svc.nome, preco: svc.preco, quantidade: svc.quantidade });
      setServicos(prev => prev.map(s => s.id === svc.id ? svc : s));
      setEditingSvc(null); toast.success('Atualizado!');
    } catch { toast.error('Erro ao atualizar'); }
  };

  // ── PEÇAS ────────────────────────────────────────────────
  const filteredEstoque = pecaSearch
    ? estoqueItens.filter(p =>
        p.produto?.toLowerCase().includes(pecaSearch.toLowerCase()) ||
        p.codigo_barras?.toLowerCase().includes(pecaSearch.toLowerCase())
      ).slice(0, 8)
    : [];

  const addPeca = async () => {
    if (!pecaForm.nome || !pecaForm.preco) return toast.warn('Selecione uma peça');
    try {
      const r = await api.post(`/service-orders/${id}/pecas`, {
        produto_id: pecaForm.item_id, nome: pecaForm.nome,
        preco: parseFloat(pecaForm.preco), quantidade: pecaForm.quantidade
      });
      setPecas(prev => [...prev, r.data]);
      setPecaForm({ item_id: null, nome: '', preco: '', quantidade: 1 });
      setPecaSearch(''); setPecaDropdown(false);
      toast.success('Peça adicionada! Estoque atualizado.');
    } catch { toast.error('Erro ao adicionar peça'); }
  };

  const removePeca = async (pid) => {
    if (!confirm('Remover peça? O estoque será restaurado.')) return;
    try { await api.delete(`/service-orders/${id}/pecas/${pid}`); setPecas(prev => prev.filter(p => p.id !== pid)); }
    catch { toast.error('Erro ao remover peça'); }
  };

  const saveEditPeca = async (peca) => {
    try {
      await api.put(`/service-orders/${id}/pecas/${peca.id}`, { preco: peca.preco, quantidade: peca.quantidade });
      setPecas(prev => prev.map(p => p.id === peca.id ? peca : p));
      setEditingPeca(null); toast.success('Atualizado!');
    } catch { toast.error('Erro ao atualizar'); }
  };

  // ── TOTAIS ───────────────────────────────────────────────
  const totalServicos = servicos.reduce((a, s) => a + (parseFloat(s.preco) * parseInt(s.quantidade || 1)), 0);
  const totalPecas    = pecas.reduce((a, p) => a + (parseFloat(p.preco) * parseInt(p.quantidade || 1)), 0);
  const subtotal      = totalServicos + totalPecas;
  const valorDesconto = desconto.tipo === 'percent' ? (subtotal * parseFloat(desconto.valor || 0)) / 100 : parseFloat(desconto.valor || 0);
  const totalFinal    = Math.max(0, subtotal - valorDesconto);

  // ── DESCONTO ─────────────────────────────────────────────
  const saveDesconto = async () => {
    try {
      await api.put(`/service-orders/${id}`, {
        desconto: JSON.stringify(desconto),
        valor_total: totalFinal,
        valor_servico: totalServicos,
        valor_pecas: totalPecas,
      });
      setDescontoEdit(false);
      toast.success('Desconto salvo!');
    } catch { toast.error('Erro ao salvar desconto'); }
  };

  // ── ANOTAÇÕES ────────────────────────────────────────────
  const saveAnotacao = async () => {
    try {
      await api.put(`/service-orders/${id}`, { anotacoes_internas: anotacao });
      setAnotacaoSaved(anotacao); toast.success('Anotação salva!');
    } catch { toast.error('Erro ao salvar'); }
  };

  // ── GERAR GARANTIA DA OS ──────────────────────────────
  const handleGerarGarantia = async (diasGarantia) => {
    setGerandoGarantia(true);
    try {
      const selectedTpl = warrantyTemplates.find(t => t.id == selectedTemplate);
      const payload = { dias_garantia: diasGarantia };
      if (selectedTpl) payload.texto_termo = selectedTpl.texto;

      const r = await api.post(`/warranties/from-os/${id}`, payload);
      setGarantiaGerada(r.data);
      toast.success(`Garantia ${r.data.numero_garantia} gerada!`);
    } catch (e) { toast.error(e.response?.data?.error || 'Erro ao gerar garantia'); }
    finally { setGerandoGarantia(false); }
  };

  const handlePrintTermoGarantia = async (garantiaId) => {
    try {
      const r = await api.get(`/warranties/${garantiaId}/termo-html`, { responseType: 'text' });
      const w = window.open('', '_blank', 'width=860,height=700');
      w.document.write(r.data);
      w.document.close();
      w.focus();
      setTimeout(() => w.print(), 600);
    } catch { toast.error('Erro ao gerar termo'); }
  };

  // ── FATURAR ──────────────────────────────────────────────
  const handleFaturar = async () => {
    try {
      const r = await api.post(`/service-orders/${id}/faturar`, { forma_pagamento: formaPagFaturar || null });
      setOrder(prev => ({ ...prev, status: 'concluido', valor_total: r.data.valor_total, venda_id: r.data.venda_id }));
      toast.success(`OS faturada! Venda #${r.data.venda_id} gerada.`);
      setShowFaturarModal(false);
    } catch (e) { toast.error(e.response?.data?.error || 'Erro ao faturar'); }
  };

  // ── WHATSAPP ─────────────────────────────────────────────
  const handleWhatsApp = () => {
    if (!order?.cliente_telefone) return toast.warn('Cliente sem telefone cadastrado');
    const tel = order.cliente_telefone.replace(/\D/g, '');
    const msg = encodeURIComponent(
      `Olá ${order.cliente_nome}! 👋\n\nSua *${order.numero_os}* está pronta.\n` +
      `📱 Aparelho: ${order.marca || ''} ${order.modelo || ''}\n` +
      `💰 Total: *${formatMoney(totalFinal)}*\n\n` +
      `A2 TECH aguarda sua visita! 😊`
    );
    window.open(`https://wa.me/55${tel}?text=${msg}`, '_blank');
  };

  // ── IMPRIMIR A4 (via iframe oculto — sem popup blocker) ──────────────
  const handlePrintA4 = (duasVias = false) => {
    // Checklist: garante que seja sempre um array
    const checklist = (() => {
      try {
        const parsed = typeof order.checklist === 'string' ? JSON.parse(order.checklist) : order.checklist;
        return Array.isArray(parsed) ? parsed : [];
      } catch { return []; }
    })();
    // Tags
    const tags = (() => {
      try {
        const t = typeof order.tags === 'string' ? JSON.parse(order.tags) : (order.tags || []);
        const arr = Array.isArray(t) ? t : [];
        const CORES = { 'Urgente': '#ef4444', 'VIP': '#8b5cf6', 'Garantia': '#10b981', 'Aguardando Peça': '#f59e0b', 'Orçamento Aprovado': '#3b82f6', 'Retorno': '#6366f1' };
        return arr.map(tag => ({ nome: tag, cor: CORES[tag] || '#6b7280' }));
      } catch { return []; }
    })();
    const taxaAnalise  = parseFloat(order.taxa_analise || 0);
    const taxaCiente   = order.taxa_ciente == 1 || order.taxa_ciente === true;
    const totalComTaxa = totalFinal + taxaAnalise;

    // Dados da loja (das configurações)
    const nomeLoja  = lojaConfig.nome_loja  || lojaConfig.tenant_info?.nome_loja || 'A2 TECH';
    const logoUrl   = lojaConfig.logo_url   || null;
    const endereco  = lojaConfig.endereco   || '';
    const telLoja   = lojaConfig.telefone   || '';
    const cnpj      = lojaConfig.cnpj       || '';

    // Cabeçalho da empresa
    const cabecalho = `
      <div class="empresa">
        ${logoUrl ? `<img src="${logoUrl}" alt="Logo" class="logo"/>` : ''}
        <div class="empresa-info">
          <div class="empresa-nome">${nomeLoja}</div>
          ${endereco ? `<div class="empresa-detalhe">${endereco}</div>` : ''}
          ${telLoja  ? `<div class="empresa-detalhe">Tel: ${telLoja}</div>` : ''}
          ${cnpj     ? `<div class="empresa-detalhe">CNPJ: ${cnpj}</div>` : ''}
        </div>
      </div>
    `;

    const bodyOS = (via, isLoja = false) => `
      <div class="via-label">${via}</div>
      
      <!-- CABEÇALHO PROFISSIONAL -->
      <div class="header">
        <div class="header-left">
          ${logoUrl ? `<img src="${logoUrl}" class="logo"/>` : ''}
          <div class="header-info">
            <div class="loja-nome">${nomeLoja}</div>
            ${endereco ? `<div class="loja-det">${endereco}</div>` : ''}
            ${telLoja ? `<div class="loja-det">Tel: ${telLoja}</div>` : ''}
            ${cnpj ? `<div class="loja-det">CNPJ: ${cnpj}</div>` : ''}
          </div>
        </div>
        <div class="header-right">
          <div class="os-box">
            <span class="os-label">ORDEM DE SERVIÇO</span>
            <span class="os-number">${order.numero_os}</span>
          </div>
          <div class="os-meta">
            <span class="os-date">${formatarData(order.data_entrada || order.created_at)}</span>
            <span class="os-status status-${order.status}">${getStatus(order.status).label}</span>
          </div>
          ${tags.length > 0 ? `<div class="os-tags">${tags.map(t => `<span class="tag" style="background:${t.cor}20;color:${t.cor};border-color:${t.cor}50">${t.nome}</span>`).join('')}</div>` : ''}
        </div>
      </div>
      
      <!-- DADOS DO CLIENTE -->
      <div class="section">
        <div class="section-title">📋 Dados do Cliente</div>
        <div class="grid-3">
          <div class="field"><div class="field-label">Cliente</div><div class="field-value">${order.cliente_nome || 'Consumidor Final'}</div></div>
          <div class="field"><div class="field-label">Telefone</div><div class="field-value">${order.cliente_telefone || '-'}</div></div>
          <div class="field"><div class="field-label">Técnico</div><div class="field-value">${order.funcionario_nome || '-'}</div></div>
        </div>
        ${!isLoja && order.data_prevista ? `
        <div class="previsao-box">
          <span class="previsao-icon">📅</span>
          <span class="previsao-text">Previsão de Entrega: <strong>${formatarData(order.data_prevista)}</strong></span>
        </div>` : ''}
      </div>
      
      <!-- EQUIPAMENTO -->
      <div class="section">
        <div class="section-title">📱 Equipamento</div>
        <div class="grid-4">
          <div class="field"><div class="field-label">Tipo</div><div class="field-value">${order.categoria || '-'}</div></div>
          <div class="field"><div class="field-label">Marca/Modelo</div><div class="field-value">${[order.marca, order.modelo].filter(Boolean).join(' ') || '-'}</div></div>
          <div class="field"><div class="field-label">IMEI 1</div><div class="field-value">${order.imei || '-'}</div></div>
          <div class="field"><div class="field-label">IMEI 2</div><div class="field-value">${order.imei2 || '-'}</div></div>
        </div>
        <div class="grid-2" style="margin-top:3px">
          <div class="field"><div class="field-label">Defeito Relatado</div><div class="field-value">${order.defeito_relatado || '-'}</div></div>
          <div class="field"><div class="field-label">Acessórios</div><div class="field-value">${order.acessorios || '-'}</div></div>
        </div>
      </div>
      
      ${isLoja && (order.senha_dispositivo || order.senha_padrao_grade || order.senha_conta_online) ? `
      <!-- SENHAS (SOMENTE VIA LOJA) -->
      <div class="section">
        <div class="section-title password">🔐 Senhas do Dispositivo</div>
        <div class="password-box">
          <div class="password-grid">
            ${order.senha_dispositivo ? `<div class="field"><div class="field-label">PIN / Senha</div><div class="field-value password-value">${order.senha_dispositivo}</div></div>` : ''}
            ${order.senha_conta_online ? `<div class="field"><div class="field-label">Conta (iCloud/Google)</div><div class="field-value password-value">${order.senha_conta_online}</div></div>` : ''}
            ${order.senha_padrao_grade ? (() => {
              let pts;
              try { pts = typeof order.senha_padrao_grade === 'string' ? JSON.parse(order.senha_padrao_grade) : order.senha_padrao_grade; } catch { pts = []; }
              if (!Array.isArray(pts) || pts.length === 0) return '';
              const S = 50, pad = 8, step = (S - 2*pad) / 2;
              const cx = i => pad + (i % 3) * step;
              const cy = i => pad + Math.floor(i / 3) * step;
              const lines = pts.slice(1).map((p, idx) => `<line x1="${cx(pts[idx])}" y1="${cy(pts[idx])}" x2="${cx(p)}" y2="${cy(p)}" stroke="#7c3aed" stroke-width="2" stroke-linecap="round"/>`).join('');
              const dots = Array.from({length:9}, (_,i) => {
                const active = pts.includes(i);
                const isFirst = pts[0] === i;
                return `<circle cx="${cx(i)}" cy="${cy(i)}" r="${active ? 3.5 : 2}" fill="${active ? (isFirst ? '#5b21b6' : '#7c3aed') : '#e5e7eb'}" stroke="${active ? '#7c3aed' : '#d1d5db'}" stroke-width="1"/>
                ${active ? `<text x="${cx(i)}" y="${cy(i)+0.5}" text-anchor="middle" dominant-baseline="middle" font-size="3.5" fill="white" font-weight="bold">${pts.indexOf(i)+1}</text>` : ''}`;
              }).join('');
              return `<div class="pattern-container"><div style="font-size:5pt;color:#9ca3af;margin-bottom:2px">Padrão (${pts.length} pontos)</div><svg width="${S}" height="${S}" style="border:1px solid #e9d5ff;border-radius:4px;background:#f5f0ff">${lines}${dots}</svg></div>`;
            })() : ''}
          </div>
        </div>
      </div>` : ''}
      
      ${checklist.length > 0 ? `
      <!-- CHECKLIST -->
      <div class="section">
        <div class="section-title">✅ Checklist de Entrada</div>
        <div class="checklist-grid">${checklist.map(i => {
          if (typeof i === 'string') {
            const isDefeito = i.includes('DEFEITO');
            return `<div class="check-item ${isDefeito ? 'defeito' : 'ok'}"><span class="check-icon">${isDefeito ? '✗' : '✓'}</span> ${i}</div>`;
          }
          const nok = i.estado === 'nok' || i.estado === 'defeito' || i.estado === 2;
          const na = i.estado === 'na';
          const nome = i.item || i.nome || String(i);
          return `<div class="check-item ${nok ? 'defeito' : na ? 'na' : 'ok'}"><span class="check-icon">${nok ? '✗' : na ? '—' : '✓'}</span> ${nome}</div>`;
        }).join('')}</div>
      </div>` : ''}
      
      ${servicos.length > 0 || pecas.length > 0 ? `
      <!-- SERVIÇOS E PEÇAS -->
      <div class="section">
        <div class="section-title">🔧 Serviços e Peças</div>
        ${servicos.length > 0 ? `
        <table class="items-table"><thead><tr><th>Serviço</th><th class="tr">Qtd</th><th class="tr">Unit.</th><th class="tr">Total</th></tr></thead>
        <tbody>${servicos.map(s => `<tr><td>${s.nome}</td><td class="tr">${s.quantidade}</td><td class="tr">${formatMoney(s.preco)}</td><td class="tr">${formatMoney(s.preco * s.quantidade)}</td></tr>`).join('')}</tbody></table>` : ''}
        ${pecas.length > 0 ? `
        <table class="items-table"><thead><tr><th>Peça</th><th class="tr">Qtd</th><th class="tr">Unit.</th><th class="tr">Total</th></tr></thead>
        <tbody>${pecas.map(p => `<tr><td>${p.nome}</td><td class="tr">${p.quantidade}</td><td class="tr">${formatMoney(p.preco)}</td><td class="tr">${formatMoney(p.preco * p.quantidade)}</td></tr>`).join('')}</tbody></table>` : ''}
      </div>` : ''}
      
      ${!isLoja && order.observacoes ? `
      <!-- OBSERVAÇÕES -->
      <div class="section">
        <div class="section-title">📝 Observações</div>
        <div class="observacoes">${order.observacoes}</div>
      </div>` : ''}
      
      <!-- TOTAIS -->
      <div class="totais-box">
        ${valorDesconto > 0 ? `<div class="total-row"><span>Desconto</span><span class="desconto">-${formatMoney(valorDesconto)}</span></div>` : ''}
        ${taxaAnalise > 0 ? `<div class="total-row"><span>Taxa Diagnóstico</span><span>${formatMoney(taxaAnalise)}</span></div>` : ''}
        <div class="total-row principal">
          <span>TOTAL A PAGAR</span>
          <span class="total-valor">${formatMoney(taxaAnalise > 0 ? totalComTaxa : totalFinal)}</span>
        </div>
      </div>
      
      ${!isLoja ? `
      <!-- GARANTIA -->
      <div class="garantia-box">
        <div class="garantia-icon">🛡️</div>
        <div class="garantia-text">
          <strong>Termos e Garantias:</strong> ${order.garantia_dias && parseInt(order.garantia_dias) > 0 ? `Garantia de ${order.garantia_dias} dias a partir da entrega. A garantia cobre exclusivamente o defeito reparado.` : 'Garantia conforme negociado. A garantia cobre exclusivamente o defeito reparado.'}<br/>
          O cliente será notificado quando o aparelho estiver pronto. Após a notificação, o equipamento ficará disponível para retirada por até 90 dias sem custos adicionais de armazenagem. Decorridos 180 dias da notificação sem retirada ou pagamento, o equipamento poderá ser destinado para descarte eletrônico ou reaproveitamento de peças, conforme PL 4.668/16 e legislação de resíduos eletrônicos vigente (Lei 12.305/2010).
        </div>
      </div>` : ''}
      
      <!-- ASSINATURAS -->
      <div class="assinaturas">
        <div class="assin-box"><div class="assin-line"></div><div class="assin-label">Assinatura do Cliente</div></div>
        <div class="assin-box"><div class="assin-line"></div><div class="assin-label">Assinatura do Responsável</div></div>
      </div>
    `;

    const html = `<html><head><title> </title><style>
      @page{size:A4 ${duasVias ? 'landscape' : 'portrait'};margin:5mm 6mm 5mm 6mm}
      *{box-sizing:border-box;font-family:'Segoe UI',Arial,sans-serif;margin:0;padding:0}
      body{margin:0;background:#fff}
      .folha{display:${duasVias ? 'flex' : 'block'};gap:0;width:100%;height:100%}
      .via{${duasVias ? 'flex:1;padding:0 5px;' : ''}}
      .via:first-child{${duasVias ? 'border-right:2px dashed #cbd5e1;padding-right:6px;' : ''}}
      .via:last-child{${duasVias ? 'padding-left:6px;' : ''}}
      .via-label{text-align:center;font-size:5.5pt;color:#64748b;text-transform:uppercase;letter-spacing:1.5px;border:1px solid #e2e8f0;border-radius:4px;padding:2px 8px;width:fit-content;margin:0 auto 4px;background:#f8fafc}
      
      /* Header */
      .header{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #3b82f6;padding-bottom:4px;margin-bottom:6px}
      .header-left{display:flex;align-items:center;gap:6px}
      .logo{height:32px;width:auto;object-fit:contain;border-radius:4px}
      .header-info{}
      .loja-nome{font-size:10pt;font-weight:800;color:#1e293b;letter-spacing:-0.3px}
      .loja-det{font-size:5.5pt;color:#64748b;line-height:1.3}
      .header-right{text-align:right}
      .os-box{display:inline-block;background:linear-gradient(135deg,#3b82f6,#2563eb);color:#fff;padding:3px 10px;border-radius:6px;text-align:center}
      .os-label{font-size:5pt;display:block;opacity:0.9;letter-spacing:0.5px}
      .os-number{font-size:11pt;font-weight:800;letter-spacing:1px}
      .os-meta{margin-top:3px;display:flex;align-items:center;justify-content:flex-end;gap:6px}
      .os-date{font-size:5.5pt;color:#64748b}
      .os-status{font-size:5pt;padding:1px 5px;border-radius:10px;font-weight:600}
      .status-pendente{background:#fef3c7;color:#d97706}
      .status-em_andamento,.status-analise{background:#dbeafe;color:#1d4ed8}
      .status-concluido{background:#d1fae5;color:#059669}
      .status-cancelado{background:#fee2e2;color:#dc2626}
      .os-tags{display:flex;gap:3px;justify-content:flex-end;margin-top:3px;flex-wrap:wrap}
      .tag{font-size:5pt;padding:1px 4px;border-radius:3px;border:1px solid;font-weight:500}
      
      /* Sections */
      .section{margin-bottom:5px}
      .section-title{font-size:7pt;font-weight:700;color:#1e293b;text-transform:uppercase;letter-spacing:0.8px;border-bottom:1px solid #e2e8f0;padding-bottom:2px;margin-bottom:4px;display:flex;align-items:center;gap:3px}
      .section-title.password{background:#f5f3ff;color:#7c3aed;border-bottom-color:#ede9fe}
      
      /* Grid */
      .grid-4{display:grid;grid-template-columns:repeat(4,1fr);gap:4px}
      .grid-3{display:grid;grid-template-columns:repeat(3,1fr);gap:4px}
      .grid-2{display:grid;grid-template-columns:repeat(2,1fr);gap:4px}
      
      /* Previsão Entrega (só cliente) */
      .previsao-box{display:inline-flex;align-items:center;gap:6px;background:#f0f9ff;border:1px solid #bae6fd;border-radius:4px;padding:4px 8px;margin-top:4px}
      .previsao-icon{font-size:10pt}
      .previsao-text{font-size:6.5pt;color:#0369a1}
      .previsao-text strong{color:#0284c7}
      .field{}
      .field-label{font-size:5pt;color:#94a3b8;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:1px}
      .field-value{font-size:7pt;font-weight:600;color:#334155;border-bottom:1px solid #e2e8f0;padding-bottom:1px;min-height:8px}
      .field-value.password-value{color:#7c3aed;font-weight:700;font-size:8pt}
      
      /* Password Box */
      .password-box{background:#faf5ff;border:1px solid #ede9fe;border-radius:4px;padding:4px}
      .password-grid{display:flex;align-items:flex-start;gap:8px;flex-wrap:wrap}
      .pattern-container{text-align:center;margin-left:auto}
      
      /* Checklist */
      .checklist-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:3px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:4px;padding:4px}
      .check-item{font-size:6pt;display:flex;align-items:center;gap:3px;padding:2px 4px;background:#fff;border-radius:3px}
      .check-icon{font-size:7pt;font-weight:700;width:12px;text-align:center}
      .check-item.ok{color:#059669}
      .check-item.defeito{color:#dc2626;background:#fef2f2}
      .check-item.na{color:#94a3b8}
      
      /* Tables */
      .items-table{width:100%;border-collapse:collapse;margin-bottom:4px;font-size:6.5pt}
      .items-table th{background:#f1f5f9;font-size:6pt;padding:3px 4px;text-align:left;border:1px solid #e2e8f0;color:#475569;font-weight:600;text-transform:uppercase}
      .items-table td{padding:3px 4px;border:1px solid #e2e8f0;color:#334155}
      .items-table tr:nth-child(even){background:#f8fafc}
      .tr{text-align:right}
      
      /* Observações */
      .observacoes{background:#fffbeb;border:1px solid #fcd34d;border-radius:4px;padding:4px;font-size:6.5pt;color:#92400e;line-height:1.4}
      
      /* Totais */
      .totais-box{background:#f8fafc;border:2px solid #3b82f6;border-radius:6px;padding:6px 8px;margin-top:4px}
      .total-row{display:flex;justify-content:space-between;align-items:center;padding:2px 0;font-size:7pt;color:#64748b}
      .total-row.principal{border-top:1px solid #e2e8f0;margin-top:3px;padding-top:3px}
      .total-row.principal span:first-child{font-weight:700;color:#1e293b;text-transform:uppercase;font-size:8pt}
      .desconto{color:#dc2626;font-weight:600}
      .total-valor{font-size:14pt;font-weight:800;color:#3b82f6 !important}
      
      /* Garantia */
      .garantia-box{display:flex;align-items:flex-start;gap:6px;margin-top:4px;padding:5px;background:linear-gradient(135deg,#ecfdf5,#d1fae5);border:1px solid #a7f3d0;border-radius:4px}
      .garantia-icon{font-size:12pt}
      .garantia-text{font-size:6pt;color:#065f46;line-height:1.4}
      .garantia-text strong{color:#047857}
      
      /* Assinaturas */
      .assinaturas{display:flex;gap:12mm;margin-top:8px}
      .assin-box{flex:1}
      .assin-line{border-top:1.5px solid #334155;margin-top:12px}
      .assin-label{font-size:5.5pt;color:#64748b;text-align:center;font-weight:500}
    </style></head><body>
      <div class="folha">
        <div class="via">${bodyOS('1ª Via — Cliente', false)}</div>
        ${duasVias ? `<div class="via">${bodyOS('2ª Via — Loja', true)}</div>` : ''}
      </div>
    </body></html>`;


    // Usar iframe oculto para evitar popup blocker
    const iframe = document.createElement('iframe');
    iframe.style.display = 'none';
    document.body.appendChild(iframe);
    iframe.contentDocument.open();
    iframe.contentDocument.write(html);
    iframe.contentDocument.close();
    setTimeout(() => {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
      setTimeout(() => document.body.removeChild(iframe), 1000);
    }, 400);
  };

  // ── E-MAIL ──────────────────────────────────────────────
  const handleEmail = () => {
    if (!order?.cliente_email) return toast.warn('Cliente sem e-mail cadastrado');
    const subject = encodeURIComponent(`OS ${order.numero_os} — ${order.cliente_nome}`);
    const body = encodeURIComponent(
      `Olá ${order.cliente_nome},\n\n` +
      `Sua ordem de serviço *${order.numero_os}* está pronta para retirada.\n\n` +
      `Aparelho: ${order.marca || ''} ${order.modelo || ''}\n` +
      `Total: ${formatMoney(totalFinal)}\n\n` +
      `Aguardamos sua visita!\n\nA2 TECH`
    );
    window.location.href = `mailto:${order.cliente_email}?subject=${subject}&body=${body}`;
  };



  // ── HELPERS UI ───────────────────────────────────────────

  const Tab = ({ id, icon: Icon, label }) => (
    <button onClick={() => setActiveTab(id)}
      className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap
        ${activeTab === id ? 'border-blue-500 text-blue-600 dark:text-blue-400' : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'}`}>
      <Icon className="w-3.5 h-3.5" />{label}
    </button>
  );

  const ItemRow = ({ item, tipo, onRemove, onEdit }) => {
    const [editing, setEditing] = useState(false);
    const [local, setLocal]     = useState({ ...item });
    const sub = parseFloat(local.preco) * parseInt(local.quantidade || 1);
    return (
      <tr className="border-b border-gray-100 dark:border-gray-700/60 hover:bg-gray-50/50 dark:hover:bg-gray-700/20">
        <td className="py-2.5 px-3 text-sm text-gray-700 dark:text-gray-300">{item.nome}</td>
        <td className="py-2.5 px-3 text-center w-20">
          {editing
            ? <input type="number" min="1" value={local.quantidade} onChange={e=>setLocal(p=>({...p,quantidade:e.target.value}))}
                className="w-16 text-center border border-blue-300 rounded px-1 py-0.5 text-sm bg-transparent text-gray-900 dark:text-white"/>
            : <span className="text-sm text-gray-600 dark:text-gray-400">{item.quantidade}</span>}
        </td>
        <td className="py-2.5 px-3 text-right w-28">
          {editing
            ? <CurrencyInput value={local.preco} onChange={v => setLocal(p => ({...p, preco: v}))}
                className="w-24 text-right border border-blue-300 rounded py-0.5 text-sm bg-transparent text-gray-900 dark:text-white"/>
            : <span className="text-sm text-gray-600 dark:text-gray-400">{formatMoney(item.preco)}</span>}
        </td>
        <td className="py-2.5 px-3 text-right w-28 text-sm font-semibold text-gray-800 dark:text-gray-200">{formatMoney(sub)}</td>
        <td className="py-2.5 px-3 w-20">
          <div className="flex items-center justify-end gap-1">
            {editing ? (<>
              <button onClick={()=>{ onEdit(local); setEditing(false); }} className="p-1 text-green-600 hover:bg-green-50 dark:hover:bg-green-900/30 rounded"><Check className="w-3.5 h-3.5"/></button>
              <button onClick={()=>setEditing(false)} className="p-1 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"><X className="w-3.5 h-3.5"/></button>
            </>) : (<>
              <button onClick={()=>setEditing(true)} className="p-1 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded"><Edit2 className="w-3.5 h-3.5"/></button>
              <button onClick={()=>onRemove(item.id)} className="p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 rounded"><Trash2 className="w-3.5 h-3.5"/></button>
            </>)}
          </div>
        </td>
      </tr>
    );
  };

  if (loading) return <div className="flex items-center justify-center h-64 text-gray-400">Carregando...</div>;
  if (!order)  return null;

  const statusAtual = getStatus(order.status);

  return (
    <div className="bg-gray-50 dark:bg-gray-900 min-h-screen p-5">
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">

        {/* ── HEADER ── */}
        <div className="p-5 border-b border-gray-100 dark:border-gray-700">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3">
              <button onClick={()=>navigate('/app/service-orders')}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors">
                <ArrowLeft className="w-4 h-4 text-gray-500"/>
              </button>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-lg font-bold text-gray-900 dark:text-white">{order.numero_os}</h1>
                  <span className="text-gray-300 dark:text-gray-600">·</span>
                  <span className="text-sm font-medium text-gray-600 dark:text-gray-300">{order.cliente_nome || 'Consumidor Final'}</span>
                  {(order.marca || order.modelo) && (<>
                    <span className="text-gray-300 dark:text-gray-600">·</span>
                    <span className="text-sm text-gray-500 dark:text-gray-400">{order.marca} {order.modelo} {order.cor && `· ${order.cor}`}</span>
                  </>)}
                </div>
                <p className="text-xs text-gray-400 mt-0.5">Entrada: {formatarData(order.data_entrada)}</p>
              </div>
            </div>

            {/* Status dropdown */}
            <div className="relative">
              <button onClick={()=>setShowStatusMenu(p=>!p)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold ${statusAtual.bg} ${statusAtual.text} transition-colors`}>
                <span className="w-1.5 h-1.5 rounded-full bg-current opacity-70"/>
                {statusAtual.label}
                <ChevronDown className="w-3 h-3 opacity-60"/>
              </button>
              {showStatusMenu && (
                <div className="absolute right-0 top-full mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-xl z-50 py-1 min-w-44">
                  {statusOpcoes.map(s=>(
                    <button key={s.value} onClick={()=>handleStatusChange(s.value)}
                      className={`w-full text-left px-4 py-2 text-xs font-semibold hover:bg-gray-50 dark:hover:bg-gray-700 ${s.text} ${order.status===s.value?'opacity-50 cursor-default':''}`}>
                      {s.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* ── BARRA DE PROGRESSO DO FLUXO ── */}
          {order.status !== 'cancelado' && (() => {
            const ETAPAS = [
              { key: 'aguardando',      label: 'Recebido',     icon: '📥' },
              { key: 'em_analise',      label: 'Análise',      icon: '🔍' },
              { key: 'aprovado',        label: 'Aprovado',     icon: '✅' },
              { key: 'aguardando_peca', label: 'Aguard. Peça', icon: '📦', optional: true },
              { key: 'em_andamento',    label: 'Em Andamento', icon: '🔧' },
              { key: 'concluido',       label: 'Pronto',       icon: '🎉' },
              { key: 'entregue',        label: 'Entregue',     icon: '🏁' },
            ];
            const ORDER_RANK = { aguardando:0, em_analise:1, aprovado:2, aguardando_peca:2.5, em_andamento:3, concluido:4, entregue:5 };
            const currentRank = ORDER_RANK[order.status] ?? 0;
            const etapasVisiveis = ETAPAS.filter(e => !e.optional || order.status === 'aguardando_peca');

            return (
              <div className="mt-5 px-1">
                <div className="flex items-center gap-0 overflow-x-auto pb-1">
                  {etapasVisiveis.map((etapa, i) => {
                    const rank = ORDER_RANK[etapa.key] ?? i;
                    const done = currentRank > rank;
                    const active = order.status === etapa.key;
                    return (
                      <div key={etapa.key} className="flex items-center flex-shrink-0">
                        {i > 0 && (
                          <div className={`h-0.5 w-6 md:w-10 transition-colors ${done || active ? 'bg-blue-400' : 'bg-gray-200 dark:bg-gray-700'}`}/>
                        )}
                        <div className="flex flex-col items-center gap-1">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold border-2 transition-all ${
                            active  ? 'bg-blue-500 border-blue-500 text-white shadow-lg shadow-blue-200 dark:shadow-blue-900/50 scale-110' :
                            done    ? 'bg-blue-100 dark:bg-blue-900/40 border-blue-400 text-blue-600' :
                                      'bg-gray-100 dark:bg-gray-700/60 border-gray-200 dark:border-gray-600 text-gray-400'
                          }`}>
                            {done ? <Check className="w-4 h-4"/> : <span className="text-xs">{etapa.icon}</span>}
                          </div>
                          <span className={`text-[10px] font-semibold whitespace-nowrap ${
                            active  ? 'text-blue-600 dark:text-blue-400' :
                            done    ? 'text-blue-500 dark:text-blue-500' :
                                      'text-gray-400 dark:text-gray-500'
                          }`}>{etapa.label}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* ── PAINEL DE AÇÃO CONTEXTUAL ── */}
          {(() => {
            const bgCls = {
              blue:    'bg-blue-50 dark:bg-blue-900/10 border-blue-200 dark:border-blue-800/50',
              emerald: 'bg-emerald-50 dark:bg-emerald-900/10 border-emerald-200 dark:border-emerald-800/50',
              orange:  'bg-orange-50 dark:bg-orange-900/10 border-orange-200 dark:border-orange-800/50',
              yellow:  'bg-yellow-50 dark:bg-yellow-900/10 border-yellow-200 dark:border-yellow-800/50',
              purple:  'bg-purple-50 dark:bg-purple-900/10 border-purple-200 dark:border-purple-800/50',
            };
            const textCls = {
              blue:    'text-blue-600 dark:text-blue-400',
              emerald: 'text-emerald-600 dark:text-emerald-400',
              orange:  'text-orange-600 dark:text-orange-400',
              yellow:  'text-yellow-600 dark:text-yellow-400',
              purple:  'text-purple-600 dark:text-purple-400',
            };
            const panels = {
              aguardando: {
                color: 'blue',
                icon: <AlertCircle className="w-4 h-4"/>,
                text: 'OS recebida. Inicie a análise técnica para avaliar o equipamento e registrar peças necessárias.',
                actions: [
                  { label: 'Iniciar Análise', onClick: () => { handleStatusChange('em_analise'); setActiveTab('analise'); }, cls: 'bg-blue-500 hover:bg-blue-600 text-white', icon: <ChevronRight className="w-4 h-4"/> },
                ]
              },
              em_analise: {
                color: 'blue',
                icon: <Wrench className="w-4 h-4"/>,
                text: 'Adicione as peças do estoque e os serviços. Após montar o orçamento, aprove para prosseguir.',
                actions: [
                  { label: 'Ver Análise', onClick: () => setActiveTab('analise'), cls: 'bg-blue-100 dark:bg-blue-900/30 hover:bg-blue-200 text-blue-700 dark:text-blue-300 border border-blue-300 dark:border-blue-700', icon: <Wrench className="w-4 h-4"/> },
                  { label: 'Aprovar Orçamento', onClick: () => handleStatusChange('aprovado'), cls: 'bg-emerald-500 hover:bg-emerald-600 text-white', icon: <CheckCircle2 className="w-4 h-4"/> },
                ]
              },
              aprovado: {
                color: 'emerald',
                icon: <CheckCircle2 className="w-4 h-4"/>,
                text: 'Orçamento aprovado! Inicie o reparo ou selecione "Aguardando Peça" se precisar aguardar material.',
                actions: [
                  { label: 'Iniciar Reparo', onClick: () => handleStatusChange('em_andamento'), cls: 'bg-yellow-500 hover:bg-yellow-600 text-white', icon: <Wrench className="w-4 h-4"/> },
                  { label: 'Aguardando Peça', onClick: () => handleStatusChange('aguardando_peca'), cls: 'bg-orange-100 dark:bg-orange-900/30 hover:bg-orange-200 dark:hover:bg-orange-900/50 text-orange-700 dark:text-orange-300 border border-orange-300 dark:border-orange-700', icon: <Package className="w-4 h-4"/> },
                ]
              },
              aguardando_peca: {
                color: 'orange',
                icon: <Clock className="w-4 h-4"/>,
                text: 'Aguardando chegada da peça. Quando a peça chegar, adicione ao estoque e inicie o reparo.',
                actions: [
                  { label: 'Iniciar Reparo', onClick: () => handleStatusChange('em_andamento'), cls: 'bg-yellow-500 hover:bg-yellow-600 text-white', icon: <Wrench className="w-4 h-4"/> },
                ]
              },
              em_andamento: {
                color: 'yellow',
                icon: <Wrench className="w-4 h-4"/>,
                text: 'Reparo em andamento. Ao finalizar, marque como "Pronto para Retirar" e notifique o cliente.',
                actions: [
                  { label: 'Pronto para Retirar', onClick: () => handleStatusChange('concluido'), cls: 'bg-purple-500 hover:bg-purple-600 text-white', icon: <CheckCircle2 className="w-4 h-4"/> },
                ]
              },
              concluido: {
                color: 'purple',
                icon: <CheckCircle2 className="w-4 h-4"/>,
                text: 'OS concluída! O equipamento está pronto para retirada. Notifique o cliente.',
                actions: [
                  { label: 'Faturar & Entregar', onClick: () => setShowFaturarModal(true), cls: 'bg-rose-500 hover:bg-rose-600 text-white', icon: <DollarSign className="w-4 h-4"/> },
                  { label: 'Marcar Entregue', onClick: () => handleStatusChange('entregue'), cls: 'bg-green-100 dark:bg-green-900/30 hover:bg-green-200 dark:hover:bg-green-900/50 text-green-700 dark:text-green-300 border border-green-300 dark:border-green-700', icon: <Check className="w-4 h-4"/> },
                ]
              },
            };
            const panel = panels[order.status];
            if (!panel) return null;
            return (
              <div className={`mt-4 p-3 rounded-xl border flex flex-wrap items-center gap-3 ${bgCls[panel.color]}`}>
                <div className={`flex-shrink-0 ${textCls[panel.color]}`}>{panel.icon}</div>
                <p className={`text-xs flex-1 min-w-0 ${textCls[panel.color]}`}>{panel.text}</p>
                <div className="flex flex-wrap gap-2 flex-shrink-0">
                  {panel.actions.map((a, i) => (
                    <button key={i} onClick={a.onClick}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${a.cls}`}>
                      {a.icon}{a.label}
                    </button>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* ── BOTÕES DE AÇÃO SECUNDÁRIOS ── */}
          <div className="flex flex-wrap gap-2 mt-4">
            <button onClick={()=>navigate(`/app/service-orders/${id}/edit`)}
              className="flex items-center gap-2 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg text-xs font-bold transition-colors">
              <Eye className="w-3.5 h-3.5"/> Ver / Editar OS
            </button>
            <button onClick={() => { setGarantiaGerada(null); setShowGerarGarantiaModal(true); }}
              className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white px-4 py-2 rounded-lg text-xs font-bold transition-colors">
              <ShieldCheck className="w-3.5 h-3.5"/> Garantia
            </button>
            <button onClick={() => handlePrintA4(false)}
              className="flex items-center gap-2 bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded-lg text-xs font-bold transition-colors">
              <Printer className="w-3.5 h-3.5"/> 1 Via
            </button>
            <button onClick={() => handlePrintA4(true)}
              className="flex items-center gap-2 bg-gray-700 hover:bg-gray-800 text-white px-4 py-2 rounded-lg text-xs font-bold transition-colors">
              <Printer className="w-3.5 h-3.5"/> 2 Vias
            </button>
            <button onClick={handleWhatsApp}
              className="flex items-center gap-2 bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg text-xs font-bold transition-colors">
              <MessageCircle className="w-3.5 h-3.5"/> WhatsApp
            </button>
            <button onClick={handleEmail}
              className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-lg text-xs font-bold transition-colors">
              <Mail className="w-3.5 h-3.5"/> E-mail
            </button>
            {['concluido', 'entregue'].includes(order.status) && (
              <button onClick={() => setShowFaturarModal(true)}
                className="flex items-center gap-2 bg-rose-500 hover:bg-rose-600 text-white px-4 py-2 rounded-lg text-xs font-bold transition-colors">
                <DollarSign className="w-3.5 h-3.5"/> Faturar
              </button>
            )}
          </div>

          {/* ── TOTAL FLUTUANTE ── */}
          <div className="flex flex-wrap items-center gap-4 mt-4 pt-4 border-t border-gray-100 dark:border-gray-700 text-xs text-gray-500">
            <span>Serviços: <strong className="text-gray-700 dark:text-gray-300">{formatMoney(totalServicos)}</strong></span>
            <span>+</span>
            <span>Peças: <strong className="text-gray-700 dark:text-gray-300">{formatMoney(totalPecas)}</strong></span>
            {valorDesconto > 0 && <><span>−</span><span className="text-red-500">Desconto: <strong>{formatMoney(valorDesconto)}</strong></span></>}
            <span className="ml-auto text-base font-bold text-blue-600 dark:text-blue-400">Total: {formatMoney(totalFinal)}</span>
          </div>
        </div>

        {/* ── ABAS ── */}
        <div className="flex border-b border-gray-100 dark:border-gray-700 px-2 overflow-x-auto">
          <Tab id="detalhes"  icon={FileText}  label="Detalhes OS"/>
          {order.status === 'em_analise'
            ? <Tab id="analise" icon={Wrench} label="Análise (Serviços e Peças)"/>
            : (<>
                <Tab id="servicos"  icon={Wrench}    label="Serviços"/>
                <Tab id="pecas"     icon={Package}   label="Peças do Estoque"/>
              </>)}
          <Tab id="desconto"  icon={Tag}       label="Desconto"/>
          <Tab id="anotacoes" icon={StickyNote} label="Anotações"/>
        </div>

        <div className="p-5">

          {/* ── ABA DETALHES ── */}
          {activeTab === 'detalhes' && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { lb: 'Categoria', v: order.categoria },
                  { lb: 'Marca / Modelo', v: `${order.marca||''} ${order.modelo||''}` },
                  { lb: 'Cor', v: order.cor },
                  { lb: 'IMEI 1', v: order.imei },
                  { lb: 'IMEI 2', v: order.imei2 },
                  { lb: 'Técnico', v: order.funcionario_nome },
                  { lb: 'Data entrada', v: formatarData(order.data_entrada) },
                  { lb: 'Previsão', v: formatarData(order.data_previsao) },
                ].map(f=>(
                  <div key={f.lb}>
                    <p className="text-xs text-gray-400 uppercase tracking-wide mb-0.5">{f.lb}</p>
                    <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">{f.v || '-'}</p>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-gray-400 uppercase tracking-wide mb-0.5">Defeito relatado</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">{order.defeito_relatado || '-'}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400 uppercase tracking-wide mb-0.5">Serviços descritos</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">{order.observacoes || '-'}</p>
                </div>
              </div>

              {/* Laudo Técnico + Acessórios (novos campos) */}
              {(order.laudo_tecnico || order.acessorios) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-blue-50 dark:bg-blue-900/10 rounded-xl border border-blue-100 dark:border-blue-800">
                  {order.laudo_tecnico && (
                    <div>
                      <p className="text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wide mb-1">Laudo Técnico</p>
                      <p className="text-sm text-gray-700 dark:text-gray-300">{order.laudo_tecnico}</p>
                    </div>
                  )}
                  {order.acessorios && (
                    <div>
                      <p className="text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wide mb-1">Acessórios Entregues</p>
                      <p className="text-sm text-gray-700 dark:text-gray-300">{order.acessorios}</p>
                    </div>
                  )}
                </div>
              )}

              {/* Checklist */}
              {(() => {
                let cl = [];
                try { cl = typeof order.checklist==='string' ? JSON.parse(order.checklist) : (order.checklist||[]); } catch {}
                if (!Array.isArray(cl) || cl.length === 0) return null;
                return (
                  <div>
                    <p className="text-xs text-gray-400 uppercase tracking-wide mb-2">Checklist de entrada</p>
                    <div className="flex flex-wrap gap-2">
                      {cl.map((item,i) => {
                        // Suporta strings simples ou objetos {label, item, nome}
                        const texto = typeof item === 'string' ? item : (item?.label || item?.item || item?.nome || JSON.stringify(item));
                        return <span key={i} className="text-xs bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 px-2 py-1 rounded-lg font-medium">{texto}</span>;
                      })}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}


          {/* ── ABA ANÁLISE (Serviços + Peças combinados, visível em em_analise) ── */}
          {activeTab === 'analise' && order.status === 'em_analise' && (
            <div className="space-y-6">
              <div className="flex items-center gap-2 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-200 dark:border-blue-800/50">
                <Wrench className="w-4 h-4 text-blue-600 dark:text-blue-400 flex-shrink-0"/>
                <p className="text-xs text-blue-700 dark:text-blue-300">
                  <strong>Modo Análise:</strong> Adicione as peças do estoque com preços pré-definidos (você pode alterar o valor) e os serviços de mão de obra necessários.
                </p>
              </div>

              {/* SEÇÃO PEÇAS */}
              <div>
                <h3 className="text-sm font-bold text-gray-700 dark:text-gray-200 flex items-center gap-2 mb-3">
                  <Package className="w-4 h-4 text-orange-500"/> Peças do Estoque
                </h3>
                <div className="flex flex-wrap gap-2 mb-4 p-4 bg-gray-50 dark:bg-gray-700/30 rounded-xl">
                  <div className="flex-1 min-w-48 relative">
                    <input type="text" placeholder="Buscar peça no estoque..."
                      value={pecaSearch}
                      onChange={e=>{ setPecaSearch(e.target.value); setPecaDropdown(true); if(!e.target.value) setPecaForm({item_id:null,nome:'',preco:'',quantidade:1}); }}
                      onBlur={()=>setTimeout(()=>setPecaDropdown(false),150)}
                      className="w-full border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white outline-none focus:border-blue-400"/>
                    {pecaDropdown && filteredEstoque.length > 0 && (
                      <div className="absolute top-full left-0 right-0 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-xl z-50 max-h-44 overflow-y-auto mt-1">
                        {filteredEstoque.map(p=>(
                          <button key={p.id} type="button" onMouseDown={()=>{
                            setPecaForm({item_id:p.id,nome:p.produto||p.nome,preco:p.preco_venda||p.preco||'',quantidade:1});
                            setPecaSearch(p.produto||p.nome); setPecaDropdown(false);
                          }} className="w-full text-left px-4 py-2.5 hover:bg-gray-50 dark:hover:bg-gray-700 border-b border-gray-50 dark:border-gray-700 last:border-0">
                            <div className="flex justify-between items-center">
                              <div>
                                <p className="text-sm text-gray-800 dark:text-gray-200">{p.produto||p.nome}</p>
                                {p.codigo_barras && <p className="text-xs text-gray-400">Cód: {p.codigo_barras}</p>}
                              </div>
                              <div className="text-right">
                                <p className="text-sm font-semibold text-blue-600">{formatMoney(p.preco_venda||p.preco)}</p>
                                {p.quantidade !== undefined && <p className="text-xs text-gray-400">Estoque: {p.quantidade}</p>}
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <CurrencyInput value={pecaForm.preco} onChange={v => setPecaForm(p => ({...p, preco: v}))}
                    className="w-28 border border-gray-200 dark:border-gray-600 rounded-lg py-2 text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white outline-none focus:border-blue-400"/>
                  <input type="number" min="1" placeholder="Qtd" value={pecaForm.quantidade}
                    onChange={e=>setPecaForm(p=>({...p,quantidade:e.target.value}))}
                    className="w-20 border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white outline-none focus:border-blue-400"/>
                  <button onClick={addPeca}
                    className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-5 py-2 rounded-lg text-sm font-bold transition-colors">
                    <Plus className="w-4 h-4"/> Peça
                  </button>
                </div>
                {pecaForm.nome && (
                  <div className="mb-3 px-4 py-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg text-xs text-blue-600 dark:text-blue-400 flex items-center gap-2">
                    <Package className="w-3.5 h-3.5 flex-shrink-0"/>
                    Selecionado: <strong>{pecaForm.nome}</strong> · O estoque será baixado ao adicionar.
                  </div>
                )}
                {pecas.length === 0
                  ? <p className="text-center text-gray-400 text-sm py-4">Nenhuma peça adicionada</p>
                  : <table className="w-full mb-2">
                      <thead><tr className="border-b border-gray-200 dark:border-gray-700">
                        <th className="text-left py-2 px-3 text-xs text-gray-400 uppercase">Peça</th>
                        <th className="text-center py-2 px-3 text-xs text-gray-400 uppercase w-20">Qtd</th>
                        <th className="text-right py-2 px-3 text-xs text-gray-400 uppercase w-28">Preço</th>
                        <th className="text-right py-2 px-3 text-xs text-gray-400 uppercase w-28">Sub-total</th>
                        <th className="w-20"/>
                      </tr></thead>
                      <tbody>{pecas.map(p=><ItemRow key={p.id} item={p} tipo="peca" onRemove={removePeca} onEdit={saveEditPeca}/>)}</tbody>
                      <tfoot><tr><td colSpan={3} className="text-right pt-3 pr-3 text-xs text-gray-400 font-semibold uppercase">Total peças</td>
                        <td className="text-right pt-3 pr-3 text-sm font-bold text-gray-800 dark:text-gray-200">{formatMoney(totalPecas)}</td><td/></tr></tfoot>
                    </table>}
              </div>

              <div className="border-t border-gray-100 dark:border-gray-700"/>

              {/* SEÇÃO SERVIÇOS */}
              <div>
                <h3 className="text-sm font-bold text-gray-700 dark:text-gray-200 flex items-center gap-2 mb-3">
                  <Wrench className="w-4 h-4 text-blue-500"/> Serviços (Mão de Obra)
                </h3>
                <div className="flex flex-wrap gap-2 mb-4 p-4 bg-gray-50 dark:bg-gray-700/30 rounded-xl">
                  <div className="flex-1 min-w-48 relative">
                    <input type="text" placeholder="Nome do serviço ou buscar catálogo..."
                      value={svcSearch}
                      onChange={e=>{ setSvcSearch(e.target.value); setSvcForm(p=>({...p,nome:e.target.value})); setSvcDropdown(true); }}
                      onBlur={()=>setTimeout(()=>setSvcDropdown(false),150)}
                      className="w-full border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white outline-none focus:border-blue-400"/>
                    {svcDropdown && filteredCatalogo.length > 0 && (
                      <div className="absolute top-full left-0 right-0 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-xl z-50 max-h-44 overflow-y-auto mt-1">
                        {filteredCatalogo.map(s=>(
                          <button key={s.id} type="button" onMouseDown={()=>{ setSvcForm({nome:s.nome,preco:s.preco,quantidade:1}); setSvcSearch(s.nome); setSvcDropdown(false); }}
                            className="w-full text-left px-4 py-2 hover:bg-gray-50 dark:hover:bg-gray-700 border-b border-gray-50 dark:border-gray-700 last:border-0">
                            <span className="text-sm text-gray-800 dark:text-gray-200">{s.nome}</span>
                            <span className="text-xs text-gray-400 ml-2">{formatMoney(s.preco)}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <CurrencyInput value={svcForm.preco} onChange={v => setSvcForm(p => ({...p, preco: v}))}
                    className="w-28 border border-gray-200 dark:border-gray-600 rounded-lg py-2 text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white outline-none focus:border-blue-400"/>
                  <input type="number" min="1" placeholder="Qtd" value={svcForm.quantidade}
                    onChange={e=>setSvcForm(p=>({...p,quantidade:e.target.value}))}
                    className="w-20 border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white outline-none focus:border-blue-400"/>
                  <button onClick={addServico}
                    className="flex items-center gap-2 bg-blue-500 hover:bg-blue-600 text-white px-5 py-2 rounded-lg text-sm font-bold transition-colors">
                    <Plus className="w-4 h-4"/> Serviço
                  </button>
                </div>
                {servicos.length === 0
                  ? <p className="text-center text-gray-400 text-sm py-4">Nenhum serviço adicionado</p>
                  : <table className="w-full">
                      <thead><tr className="border-b border-gray-200 dark:border-gray-700">
                        <th className="text-left py-2 px-3 text-xs text-gray-400 uppercase">Serviço</th>
                        <th className="text-center py-2 px-3 text-xs text-gray-400 uppercase w-20">Qtd</th>
                        <th className="text-right py-2 px-3 text-xs text-gray-400 uppercase w-28">Preço</th>
                        <th className="text-right py-2 px-3 text-xs text-gray-400 uppercase w-28">Sub-total</th>
                        <th className="w-20"/>
                      </tr></thead>
                      <tbody>{servicos.map(s=><ItemRow key={s.id} item={s} tipo="svc" onRemove={removeServico} onEdit={saveEditSvc}/>)}</tbody>
                      <tfoot><tr><td colSpan={3} className="text-right pt-3 pr-3 text-xs text-gray-400 font-semibold uppercase">Total serviços</td>
                        <td className="text-right pt-3 pr-3 text-sm font-bold text-gray-800 dark:text-gray-200">{formatMoney(totalServicos)}</td><td/></tr></tfoot>
                    </table>}
              </div>

              <div className="p-4 bg-gray-50 dark:bg-gray-700/30 rounded-xl flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm text-gray-500">
                  Peças: <strong className="text-gray-700 dark:text-gray-300">{formatMoney(totalPecas)}</strong>
                  <span className="mx-2">+</span>
                  Serviços: <strong className="text-gray-700 dark:text-gray-300">{formatMoney(totalServicos)}</strong>
                </div>
                <div className="text-base font-black text-blue-600 dark:text-blue-400">
                  Total Orçamento: {formatMoney(totalFinal)}
                </div>
              </div>
            </div>
          )}


          {/* ── ABA SERVIÇOS ── */}
          {activeTab === 'servicos' && order.status !== 'em_analise' && (
            <div>
              {/* Formulário */}
              <div className="flex flex-wrap gap-2 mb-5 p-4 bg-gray-50 dark:bg-gray-700/30 rounded-xl">
                <div className="flex-1 min-w-48 relative">
                  <input type="text" placeholder="Nome do serviço ou buscar catálogo..."
                    value={svcSearch}
                    onChange={e=>{ setSvcSearch(e.target.value); setSvcForm(p=>({...p,nome:e.target.value})); setSvcDropdown(true); }}
                    onBlur={()=>setTimeout(()=>setSvcDropdown(false),150)}
                    className="w-full border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white outline-none focus:border-blue-400"/>
                  {svcDropdown && filteredCatalogo.length > 0 && (
                    <div className="absolute top-full left-0 right-0 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-xl z-50 max-h-44 overflow-y-auto mt-1">
                      {filteredCatalogo.map(s=>(
                        <button key={s.id} type="button" onMouseDown={()=>{ setSvcForm({nome:s.nome,preco:s.preco,quantidade:1}); setSvcSearch(s.nome); setSvcDropdown(false); }}
                          className="w-full text-left px-4 py-2 hover:bg-gray-50 dark:hover:bg-gray-700 border-b border-gray-50 dark:border-gray-700 last:border-0">
                          <span className="text-sm text-gray-800 dark:text-gray-200">{s.nome}</span>
                          <span className="text-xs text-gray-400 ml-2">{formatMoney(s.preco)}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <CurrencyInput value={svcForm.preco} onChange={v => setSvcForm(p => ({...p, preco: v}))}
                  className="w-28 border border-gray-200 dark:border-gray-600 rounded-lg py-2 text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white outline-none focus:border-blue-400"/>
                <input type="number" min="1" placeholder="Qtd" value={svcForm.quantidade}
                  onChange={e=>setSvcForm(p=>({...p,quantidade:e.target.value}))}
                  className="w-20 border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white outline-none focus:border-blue-400"/>
                <button onClick={addServico}
                  className="flex items-center gap-2 bg-teal-500 hover:bg-teal-600 text-white px-5 py-2 rounded-lg text-sm font-bold transition-colors">
                  <Plus className="w-4 h-4"/> Adicionar
                </button>
              </div>
              {/* Tabela */}
              {servicos.length === 0
                ? <p className="text-center text-gray-400 text-sm py-8">Nenhum serviço adicionado</p>
                : <table className="w-full">
                    <thead><tr className="border-b border-gray-200 dark:border-gray-700">
                      <th className="text-left py-2 px-3 text-xs text-gray-400 uppercase">Serviço</th>
                      <th className="text-center py-2 px-3 text-xs text-gray-400 uppercase w-20">Qtd</th>
                      <th className="text-right py-2 px-3 text-xs text-gray-400 uppercase w-28">Preço</th>
                      <th className="text-right py-2 px-3 text-xs text-gray-400 uppercase w-28">Sub-total</th>
                      <th className="w-20"/>
                    </tr></thead>
                    <tbody>{servicos.map(s=><ItemRow key={s.id} item={s} tipo="svc" onRemove={removeServico} onEdit={saveEditSvc}/>)}</tbody>
                    <tfoot><tr><td colSpan={3} className="text-right pt-3 pr-3 text-xs text-gray-400 font-semibold uppercase">Total serviços</td>
                      <td className="text-right pt-3 pr-3 text-sm font-bold text-gray-800 dark:text-gray-200">{formatMoney(totalServicos)}</td><td/></tr></tfoot>
                  </table>}
            </div>
          )}

          {/* ── ABA PEÇAS ── */}
          {activeTab === 'pecas' && (
            <div>
              <div className="flex flex-wrap gap-2 mb-5 p-4 bg-gray-50 dark:bg-gray-700/30 rounded-xl">
                <div className="flex-1 min-w-48 relative">
                  <input type="text" placeholder="Buscar peça no estoque..."
                    value={pecaSearch}
                    onChange={e=>{ setPecaSearch(e.target.value); setPecaDropdown(true); if(!e.target.value) setPecaForm({item_id:null,nome:'',preco:'',quantidade:1}); }}
                    onBlur={()=>setTimeout(()=>setPecaDropdown(false),150)}
                    className="w-full border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white outline-none focus:border-blue-400"/>
                  {pecaDropdown && filteredEstoque.length > 0 && (
                    <div className="absolute top-full left-0 right-0 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-xl z-50 max-h-44 overflow-y-auto mt-1">
                      {filteredEstoque.map(p=>(
                        <button key={p.id} type="button" onMouseDown={()=>{
                          setPecaForm({item_id:p.id, nome:p.produto||p.nome, preco:p.preco_venda||p.preco||'', quantidade:1});
                          setPecaSearch(p.produto||p.nome); setPecaDropdown(false);
                        }} className="w-full text-left px-4 py-2.5 hover:bg-gray-50 dark:hover:bg-gray-700 border-b border-gray-50 dark:border-gray-700 last:border-0">
                          <div className="flex justify-between items-center">
                            <div>
                              <p className="text-sm text-gray-800 dark:text-gray-200">{p.produto}</p>
                              {p.codigo_barras && <p className="text-xs text-gray-400">Cód: {p.codigo_barras}</p>}
                            </div>
                            <div className="text-right">
                              <p className="text-sm font-semibold text-blue-600">{formatMoney(p.preco_venda||p.preco)}</p>
                              {p.quantidade !== undefined && <p className="text-xs text-gray-400">Estoque: {p.quantidade}</p>}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <CurrencyInput value={pecaForm.preco} onChange={v => setPecaForm(p => ({...p, preco: v}))}
                  className="w-28 border border-gray-200 dark:border-gray-600 rounded-lg py-2 text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white outline-none focus:border-blue-400"/>
                <input type="number" min="1" placeholder="Qtd" value={pecaForm.quantidade}
                  onChange={e=>setPecaForm(p=>({...p,quantidade:e.target.value}))}
                  className="w-20 border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white outline-none focus:border-blue-400"/>
                <button onClick={addPeca}
                  className="flex items-center gap-2 bg-teal-500 hover:bg-teal-600 text-white px-5 py-2 rounded-lg text-sm font-bold transition-colors">
                  <Plus className="w-4 h-4"/> Adicionar
                </button>
              </div>
              {pecaForm.nome && (
                <div className="mb-4 px-4 py-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg text-xs text-blue-600 dark:text-blue-400 flex items-center gap-2">
                  <Package className="w-3.5 h-3.5 flex-shrink-0"/>
                  Selecionado: <strong>{pecaForm.nome}</strong> · Ao adicionar, o estoque será baixado automaticamente.
                </div>
              )}
              {pecas.length === 0
                ? <p className="text-center text-gray-400 text-sm py-8">Nenhuma peça adicionada</p>
                : <table className="w-full">
                    <thead><tr className="border-b border-gray-200 dark:border-gray-700">
                      <th className="text-left py-2 px-3 text-xs text-gray-400 uppercase">Peça</th>
                      <th className="text-center py-2 px-3 text-xs text-gray-400 uppercase w-20">Qtd</th>
                      <th className="text-right py-2 px-3 text-xs text-gray-400 uppercase w-28">Preço</th>
                      <th className="text-right py-2 px-3 text-xs text-gray-400 uppercase w-28">Sub-total</th>
                      <th className="w-20"/>
                    </tr></thead>
                    <tbody>{pecas.map(p=><ItemRow key={p.id} item={p} tipo="peca" onRemove={removePeca} onEdit={saveEditPeca}/>)}</tbody>
                    <tfoot><tr><td colSpan={3} className="text-right pt-3 pr-3 text-xs text-gray-400 font-semibold uppercase">Total peças</td>
                      <td className="text-right pt-3 pr-3 text-sm font-bold text-gray-800 dark:text-gray-200">{formatMoney(totalPecas)}</td><td/></tr></tfoot>
                  </table>}
            </div>
          )}

          {/* ── ABA DESCONTO ── */}
          {activeTab === 'desconto' && (
            <div className="max-w-sm">
              <p className="text-xs text-gray-400 uppercase tracking-wide mb-4">Aplicar desconto</p>
              <div className="flex gap-2 mb-4">
                <button onClick={()=>setDesconto(p=>({...p,tipo:'valor'}))}
                  className={`flex-1 py-2 rounded-lg text-sm font-semibold border transition-colors ${desconto.tipo==='valor'?'bg-blue-500 border-blue-500 text-white':'border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300'}`}>
                  R$ Valor fixo
                </button>
                <button onClick={()=>setDesconto(p=>({...p,tipo:'percent'}))}
                  className={`flex-1 py-2 rounded-lg text-sm font-semibold border transition-colors ${desconto.tipo==='percent'?'bg-blue-500 border-blue-500 text-white':'border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300'}`}>
                  % Percentual
                </button>
              </div>
              <div className="flex gap-2 items-center">
                {desconto.tipo === 'valor'
                  ? <CurrencyInput value={desconto.valor} onChange={v => setDesconto(p => ({...p, valor: v}))}
                      className="flex-1 border border-gray-200 dark:border-gray-600 rounded-lg py-2 text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white outline-none focus:border-blue-400"/>
                  : <div className="flex-1 relative flex items-center">
                      <input type="number" min="0" max="100" step="1"
                        value={desconto.valor}
                        onChange={e => setDesconto(p => ({...p, valor: e.target.value}))}
                        placeholder="Ex: 10"
                        className="w-full border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 pr-8 text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white outline-none focus:border-blue-400"/>
                      <span className="absolute right-3 text-sm text-gray-400 pointer-events-none">%</span>
                    </div>
                }
                <button onClick={saveDesconto}
                  className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-bold transition-colors">
                  Salvar
                </button>
              </div>
              {parseFloat(desconto.valor) > 0 && (
                <div className="mt-4 p-3 bg-gray-50 dark:bg-gray-700/30 rounded-lg space-y-1 text-sm">
                  <div className="flex justify-between text-gray-500"><span>Subtotal</span><span>{formatMoney(subtotal)}</span></div>
                  <div className="flex justify-between text-red-500"><span>Desconto</span><span>- {formatMoney(valorDesconto)}</span></div>
                  <div className="flex justify-between font-bold text-gray-800 dark:text-white border-t border-gray-200 dark:border-gray-600 pt-1"><span>Total final</span><span>{formatMoney(totalFinal)}</span></div>
                </div>
              )}
            </div>
          )}

          {/* ── ABA ANOTAÇÕES ── */}
          {activeTab === 'anotacoes' && (
            <div>
              <p className="text-xs text-gray-400 uppercase tracking-wide mb-3">Anotações internas (não aparecem no print do cliente)</p>
              <textarea rows={8} value={anotacao} onChange={e=>setAnotacao(e.target.value)}
                placeholder="Anotações sobre o reparo, observações técnicas, histórico..."
                className="w-full border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-3 text-sm bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 outline-none focus:border-blue-400 resize-none"/>
              <div className="flex justify-between items-center mt-3">
                {anotacaoSaved !== anotacao && <span className="text-xs text-amber-500">● Alterações não salvas</span>}
                <button onClick={saveAnotacao}
                  className="ml-auto bg-blue-500 hover:bg-blue-600 text-white px-5 py-2 rounded-lg text-sm font-bold transition-colors flex items-center gap-2">
                  <Check className="w-4 h-4"/> Salvar anotação
                </button>
              </div>
            </div>
          )}

        </div>
      </div>

      {/* ── Modal Faturar ── */}
      {showFaturarModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-sm p-6 space-y-4">
            <div className="text-center">
              <DollarSign className="w-12 h-12 text-blue-500 mx-auto mb-2"/>
              <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">Faturar OS</h2>
              <p className="text-sm text-gray-500 mt-1">Total: <span className="font-bold text-blue-600">{formatMoney(totalFinal)}</span></p>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Forma de Pagamento</label>
              <select value={formaPagFaturar} onChange={e => setFormaPagFaturar(e.target.value)}
                className="w-full border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white outline-none focus:border-blue-400">
                <option value="">Selecione...</option>
                {['Dinheiro','PIX','Débito','Crédito à vista','Crédito 2x','Crédito 3x','Fiado'].map(f => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>
            <p className="text-xs text-gray-400 text-center">Uma venda será gerada automaticamente no módulo de Vendas.</p>
            <div className="flex gap-3">
              <button onClick={() => setShowFaturarModal(false)} className="flex-1 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 py-2.5 rounded-xl text-sm font-semibold">Cancelar</button>
              <button onClick={handleFaturar} className="flex-1 bg-blue-500 hover:bg-blue-600 text-white py-2.5 rounded-xl text-sm font-semibold">Confirmar Faturamento</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Modal Gerar Garantia ── */}
      {showGerarGarantiaModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-md p-6">
            <div className="text-center mb-5">
              <ShieldCheck className="w-12 h-12 text-emerald-500 mx-auto mb-2"/>
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">Gerar Termo de Garantia</h2>
              <p className="text-sm text-gray-400 mt-1">OS: {order.numero_os} — {order.cliente_nome}</p>
            </div>

            {!garantiaGerada ? (
              <div className="space-y-4">
                <p className="text-sm text-gray-600 dark:text-gray-400 text-center">
                  Selecione o prazo de garantia para o serviço realizado:
                </p>
                <div className="grid grid-cols-3 gap-3">
                  {[30, 60, 90, 180, 365].map(dias => (
                    <button key={dias} onClick={() => handleGerarGarantia(dias)}
                      disabled={gerandoGarantia}
                      className="p-3 border-2 border-gray-200 dark:border-gray-600 hover:border-emerald-500 dark:hover:border-emerald-500 rounded-xl text-center transition-all hover:bg-emerald-50 dark:hover:bg-emerald-900/20 disabled:opacity-50">
                      <div className="text-xl font-black text-emerald-600">{dias}</div>
                      <div className="text-xs text-gray-400">dias</div>
                    </button>
                  ))}
                </div>

                {warrantyTemplates.length > 0 && (
                  <div className="mt-4">
                    <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Modelo do Termo de Garantia</label>
                    <select value={selectedTemplate} onChange={e => setSelectedTemplate(e.target.value)}
                      className="w-full border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white outline-none focus:border-emerald-400">
                      {warrantyTemplates.map(t => (
                        <option key={t.id} value={t.id}>{t.ref_termo}</option>
                      ))}
                    </select>
                  </div>
                )}

                {gerandoGarantia && (
                  <div className="flex items-center justify-center gap-2 text-emerald-600">
                    <RefreshCw className="w-4 h-4 animate-spin"/>
                    <span className="text-sm">Gerando garantia...</span>
                  </div>
                )}
                <button onClick={() => setShowGerarGarantiaModal(false)}
                  className="w-full py-2.5 border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 rounded-xl text-sm font-semibold hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                  Cancelar
                </button>
              </div>
            ) : (
              <div className="space-y-4 text-center">
                <div className="p-4 bg-emerald-50 dark:bg-emerald-900/20 rounded-xl">
                  <p className="text-sm font-bold text-emerald-700 dark:text-emerald-400">✅ Garantia gerada!</p>
                  <p className="text-lg font-black text-gray-900 dark:text-white mt-1">{garantiaGerada.numero_garantia}</p>
                  <p className="text-xs text-gray-500 mt-1">
                    Válida até: {garantiaGerada.data_fim ? new Date(garantiaGerada.data_fim).toLocaleDateString('pt-BR') : ''}
                  </p>
                </div>
                <div className="flex gap-3">
                  <button onClick={() => handlePrintTermoGarantia(garantiaGerada.garantiaId)}
                    className="flex-1 flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white py-2.5 rounded-xl text-sm font-semibold transition-colors">
                    <Printer className="w-4 h-4"/> Imprimir Termo
                  </button>
                  <button onClick={() => setShowGerarGarantiaModal(false)}
                    className="flex-1 py-2.5 border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 rounded-xl text-sm font-semibold hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                    Fechar
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Modal Senha de Autorização ── */}
      {managerPasswordModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center space-y-4">
            <ShieldCheck className="w-12 h-12 text-red-500 mx-auto"/>
            <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">Autorização Necessária</h2>
            <p className="text-sm text-gray-500">
              Para continuar, digite a senha de um gerente ou do proprietário.
            </p>
            <input
              type="password"
              placeholder="Senha de autorização"
              className="input-field mt-3 text-center w-full"
              value={managerPassword}
              onChange={e => setManagerPassword(e.target.value)}
            />
            <div className="flex gap-3 pt-2">
              <button onClick={() => { setManagerPasswordModal(false); setManagerPassword(''); setPendingStatus(null); }}
                className="flex-1 py-2 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-50 font-semibold text-sm">
                Cancelar
              </button>
              <button onClick={() => handleStatusChange(pendingStatus, managerPassword)}
                className="flex-1 py-2 rounded-lg bg-red-500 hover:bg-red-600 text-white font-semibold text-sm">
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Modal WhatsApp (Notificação Automática) ── */}
      {whatsappModal.isOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg">
                <MessageCircle className="w-6 h-6 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">Avisar Cliente no WhatsApp?</h2>
                <p className="text-xs text-gray-500">A mensagem abaixo foi gerada automaticamente baseada no status.</p>
              </div>
            </div>
            
            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Mensagem que será enviada:</label>
              <textarea
                value={whatsappModal.message}
                onChange={e => setWhatsappModal(prev => ({ ...prev, message: e.target.value }))}
                className="input-field h-32 resize-none text-sm leading-relaxed"
              />
            </div>
            
            <div className="flex gap-3 pt-2">
              <button onClick={() => setWhatsappModal({ isOpen: false, phone: '', message: '' })}
                className="flex-1 py-2.5 rounded-xl border border-gray-300 text-gray-600 hover:bg-gray-50 font-semibold text-sm transition-colors">
                Não avisar
              </button>
              <button onClick={() => {
                const encoded = encodeURIComponent(whatsappModal.message);
                window.open(`https://wa.me/55${whatsappModal.phone}?text=${encoded}`, '_blank');
                setWhatsappModal({ isOpen: false, phone: '', message: '' });
              }}
                className="flex-1 py-2.5 rounded-xl bg-green-500 hover:bg-green-600 text-white font-semibold text-sm transition-colors flex items-center justify-center gap-2">
                <MessageCircle className="w-4 h-4" /> Enviar Mensagem
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default ServiceOrderDetail;

