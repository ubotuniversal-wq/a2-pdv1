import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus, Search, Eye, Edit2, Trash2, Wrench,
  CheckCircle, Filter, AlertTriangle, X,
  ChevronRight, MessageCircle, FileText, Printer
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import api from '../../services/api';
import { toast } from 'react-toastify';

// ── Configuração de Status ──────────────────────────────────────
const STATUS_CONFIG = {
  aguardando:     { label: 'Aguardando',       cls: 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300',             next: 'em_analise',     nextLabel: 'Iniciar Análise'  },
  em_analise:     { label: 'Em Análise',       cls: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400',          next: 'aprovado',       nextLabel: 'Aprovar'          },
  aprovado:       { label: 'Aprovado',         cls: 'bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-400',          next: 'em_andamento',   nextLabel: 'Iniciar Reparo'   },
  aguardando_peca:{ label: 'Aguard. Peça',     cls: 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-400',  next: 'em_andamento',   nextLabel: 'Iniciar Reparo'   },
  em_andamento:   { label: 'Em Andamento',     cls: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-400',  next: 'concluido',      nextLabel: 'Concluir'         },
  concluido:      { label: 'Pronto p/ Retirar',cls: 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-400',  next: 'entregue',       nextLabel: 'Marcar Entregue'  },
  entregue:       { label: 'Entregue',         cls: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400',      next: null,             nextLabel: null               },
  cancelado:      { label: 'Cancelado',        cls: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400',              next: null,             nextLabel: null               },
};

const PRIOR_CONFIG = {
  baixa:   { label: 'Baixa',   cls: 'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400' },
  normal:  { label: 'Normal',  cls: 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400' },
  alta:    { label: 'Alta',    cls: 'bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400' },
  urgente: { label: 'Urgente', cls: 'bg-red-100 text-red-600 font-bold dark:bg-red-900/30 dark:text-red-400' },
};

// ── Helpers ────────────────────────────────────────────────────
const fmtDate = (d) => {
  if (!d) return '-';
  // SQLite salva como '2026-03-24 00:20:00' (espaço) ou '2026-03-24T...' (ISO)
  const datePart = String(d).split('T')[0].split(' ')[0];
  const parts = datePart.split('-');
  if (parts.length !== 3) return '-';
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
};
const fmtMoney  = (v) => `R$ ${Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
const fmtPhone  = (p) => p ? '55' + p.replace(/\D/g, '') : null;

const StatusBadge = ({ status }) => {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.aguardando;
  return <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ${cfg.cls}`}>{cfg.label}</span>;
};

const PriorBadge = ({ prioridade }) => {
  const cfg = PRIOR_CONFIG[prioridade] || PRIOR_CONFIG.normal;
  return <span className={`inline-block px-1.5 py-0.5 rounded text-xs ${cfg.cls}`}>{cfg.label}</span>;
};

const TAGS_MAP = {
  normal:          { label: '◎',  full: 'Normal',          cls: 'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400' },
  urgente:         { label: '⚡', full: 'Urgente',         cls: 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400' },
  em_andamento:    { label: '🔧', full: 'Em andamento',    cls: 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400' },
  garantia:        { label: '🛡️', full: 'Garantia',        cls: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' },
  vip:             { label: '⭐', full: 'VIP',             cls: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' },
  aguardando_peca: { label: '📦', full: 'Aguard. Peça',    cls: 'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400' },
};

const TagBadges = ({ tagsJson }) => {
  let tags = [];
  try { tags = JSON.parse(tagsJson || '[]'); } catch { return null; }
  if (!tags.length) return null;
  return (
    <div className="flex flex-wrap gap-0.5 mt-1">
      {tags.map(t => {
        const cfg = TAGS_MAP[t];
        if (!cfg) return null;
        return (
          <span key={t} title={cfg.full}
            className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${cfg.cls}`}>
            {cfg.label} {cfg.full}
          </span>
        );
      })}
    </div>
  );
};

// ── Geração de PDF ─────────────────────────────────────────────
async function gerarPDFdaOS(osId) {
  // Busca dados completos (incluindo servicos e pecas)
  const r = await api.get(`/service-orders/${osId}`);
  const os = r.data;

  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = 210; const L = 15; const R = W - 15;
  let y = 15;

  const line = (x1, y1, x2, y2) => doc.line(x1, y1, x2, y2);
  const text = (t, x, yy, opt) => doc.text(String(t || ''), x, yy, opt);
  const bold = () => doc.setFont('helvetica', 'bold');
  const norm = () => doc.setFont('helvetica', 'normal');
  const sz   = (n) => doc.setFontSize(n);

  // ── Cabeçalho ──
  sz(16); bold();
  text('ORDEM DE SERVIÇO', L, y);
  sz(11); norm();
  text(`Nº ${os.numero_os}`, R, y, { align: 'right' });
  y += 5;
  sz(8); text(`Data de entrada: ${fmtDate(os.data_entrada)}   Previsão: ${fmtDate(os.data_previsao)}   Status: ${STATUS_CONFIG[os.status]?.label || os.status}`, L, y);
  y += 2;
  line(L, y, R, y); y += 5;

  // ── Cliente ──
  sz(9); bold(); text('CLIENTE', L, y); y += 4; norm(); sz(8);
  text(`Nome: ${os.cliente_nome || 'Consumidor Final'}`, L, y); y += 4;
  if (os.cliente_telefone) { text(`Telefone: ${os.cliente_telefone}`, L, y); y += 4; }
  sz(9); bold(); text(`Técnico responsável: `, L, y); norm(); sz(8);
  text(os.funcionario_nome || 'Não atribuído', 55, y); y += 4;
  line(L, y, R, y); y += 5;

  // ── Aparelho ──
  sz(9); bold(); text('APARELHO', L, y); y += 4; norm(); sz(8);
  const aparelhoLinha = [os.marca, os.modelo, os.cor].filter(Boolean).join(' / ') || os.equipamento || '-';
  text(`Equipamento: ${aparelhoLinha}`, L, y); y += 4;
  if (os.imei)  { text(`IMEI 1: ${os.imei}`, L, y); y += 4; }
  if (os.imei2) { text(`IMEI 2: ${os.imei2}`, L, y); y += 4; }
  if (os.categoria) { text(`Categoria: ${os.categoria}`, L, y); y += 4; }
  line(L, y, R, y); y += 5;

  // ── Defeito ──
  sz(9); bold(); text('DEFEITO RELATADO PELO CLIENTE', L, y); y += 4; norm(); sz(8);
  const linhasDefeito = doc.splitTextToSize(os.defeito_relatado || '-', R - L);
  linhasDefeito.forEach(l => { text(l, L, y); y += 4; });
  if (os.observacoes) {
    y += 1; sz(9); bold(); text('SERVIÇOS A REALIZAR', L, y); y += 4; norm(); sz(8);
    const linhasSvc = doc.splitTextToSize(os.observacoes, R - L);
    linhasSvc.forEach(l => { text(l, L, y); y += 4; });
  }
  line(L, y, R, y); y += 5;

  // ── Serviços ──
  const servicos = os.servicos || [];
  if (servicos.length > 0) {
    sz(9); bold(); text('SERVIÇOS (MÃO DE OBRA)', L, y); y += 4;
    sz(7); // cabeçalho
    text('Descrição', L, y); text('Qtd', 135, y, { align: 'right' }); text('Unit.', 162, y, { align: 'right' }); text('Total', R, y, { align: 'right' });
    y += 1; line(L, y, R, y); y += 3; norm(); sz(8);
    let totalSvc = 0;
    servicos.forEach(s => {
      const sub = (s.preco || 0) * (s.quantidade || 1);
      totalSvc += sub;
      const nomeLinhas = doc.splitTextToSize(s.nome, 115);
      text(nomeLinhas[0], L, y);
      text(String(s.quantidade || 1), 135, y, { align: 'right' });
      text(fmtMoney(s.preco), 162, y, { align: 'right' });
      text(fmtMoney(sub), R, y, { align: 'right' });
      y += 4;
    });
    sz(8); bold(); text('Total Serviços:', 140, y, { align: 'right' }); text(fmtMoney(totalSvc), R, y, { align: 'right' }); norm();
    y += 4; line(L, y, R, y); y += 5;
  }

  // ── Peças ──
  const pecas = os.pecas || [];
  if (pecas.length > 0) {
    sz(9); bold(); text('PEÇAS UTILIZADAS', L, y); y += 4;
    sz(7);
    text('Descrição', L, y); text('Qtd', 135, y, { align: 'right' }); text('Unit.', 162, y, { align: 'right' }); text('Total', R, y, { align: 'right' });
    y += 1; line(L, y, R, y); y += 3; norm(); sz(8);
    let totalPec = 0;
    pecas.forEach(p => {
      const sub = (p.preco || 0) * (p.quantidade || 1);
      totalPec += sub;
      const nomeLinhas = doc.splitTextToSize(p.nome, 115);
      text(nomeLinhas[0], L, y);
      text(String(p.quantidade || 1), 135, y, { align: 'right' });
      text(fmtMoney(p.preco), 162, y, { align: 'right' });
      text(fmtMoney(sub), R, y, { align: 'right' });
      y += 4;
    });
    sz(8); bold(); text('Total Peças:', 140, y, { align: 'right' }); text(fmtMoney(totalPec), R, y, { align: 'right' }); norm();
    y += 4; line(L, y, R, y); y += 5;
  }

  // ── Totais ──
  sz(9); bold(); text('RESUMO FINANCEIRO', L, y); y += 4; norm(); sz(8);
  const desc = typeof os.desconto === 'object' ? os.desconto : { tipo: 'valor', valor: 0 };
  const subtotal = (os.valor_servico || 0) + (os.valor_pecas || 0);
  const valDesc = desc.tipo === 'percent' ? (subtotal * desc.valor) / 100 : (desc.valor || 0);
  const total = Math.max(0, subtotal - valDesc);
  text(`Subtotal: ${fmtMoney(subtotal)}`, R, y, { align: 'right' }); y += 4;
  if (valDesc > 0) { text(`Desconto: -${fmtMoney(valDesc)}`, R, y, { align: 'right' }); y += 4; }
  sz(11); bold(); text(`TOTAL: ${fmtMoney(total)}`, R, y, { align: 'right' }); y += 6;
  line(L, y, R, y); y += 8;

  // ── Assinaturas ──
  const col1 = L + 35; const col2 = W / 2 + 35;
  line(L, y, col1 + 30, y);
  line(W / 2, y, col2 + 30, y);
  y += 4; sz(7); norm();
  text('Assinatura do Cliente', L + (col1 + 30 - L) / 2, y, { align: 'center' });
  text('Assinatura do Responsável', W / 2 + (col2 + 30 - W / 2) / 2, y, { align: 'center' });
  y += 8;
  sz(7); text(`Documento gerado em ${new Date().toLocaleString('pt-BR')}`, W / 2, y, { align: 'center' });

  return { doc, numero_os: os.numero_os };
}

// ── Componente Principal ────────────────────────────────────────
const ServiceOrdersList = () => {
  const [orders, setOrders]             = useState([]);
  const [loading, setLoading]           = useState(true);
  const [search, setSearch]             = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFrom, setDateFrom]         = useState('');
  const [dateTo, setDateTo]             = useState('');
  const [page, setPage]                 = useState(1);
  const PER_PAGE = 15;

  // Modals
  const [viewOrder, setViewOrder]         = useState(null);
  const [deleteTarget, setDeleteTarget]   = useState(null);
  const [cancelTarget, setCancelTarget]   = useState(null);
  const [cancelMotivo, setCancelMotivo]   = useState('');
  const [advanceTarget, setAdvanceTarget] = useState(null);
  const [whatsTarget, setWhatsTarget]     = useState(null); // OS para WhatsApp/PDF
  const [pdfLoading, setPdfLoading]       = useState(null); // id da OS gerando PDF

  const navigate = useNavigate();

  const [storeInfo, setStoreInfo] = useState(null);

  useEffect(() => {
    api.get('/settings').then(r => setStoreInfo(r.data)).catch(() => {});
  }, []);

  useEffect(() => { fetchOrders(); }, [statusFilter, dateFrom, dateTo]);

  const [managerPassword, setManagerPassword] = useState('');

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const p = new URLSearchParams();
      if (statusFilter) p.append('status', statusFilter);
      if (dateFrom)     p.append('data_inicio', dateFrom);
      if (dateTo)       p.append('data_fim', dateTo);
      const r = await api.get(`/service-orders?${p}`);
      setOrders(Array.isArray(r.data) ? r.data : []);
    } catch { toast.error('Erro ao carregar ordens de serviço'); }
    finally { setLoading(false); }
  };

  const handleStatusChange = async (id, newStatus, motivo) => {
    if (newStatus === 'cancelado' && !managerPassword) {
      toast.error('A senha de autorização é obrigatória para cancelar.');
      return;
    }
    try {
      await api.put(`/service-orders/${id}/status`, { status: newStatus, motivo, manager_password: managerPassword });
      toast.success('Status atualizado!');
      setManagerPassword('');
      fetchOrders();
    } catch (e) { toast.error(e.response?.data?.error || 'Erro ao atualizar status'); }
  };

  const handleDelete = async (id) => {
    if (!managerPassword) {
      toast.error('A senha de autorização é obrigatória para excluir.');
      return;
    }
    try {
      await api.delete(`/service-orders/${id}`, { data: { manager_password: managerPassword } });
      setOrders(prev => prev.filter(o => o.id !== id));
      toast.success('OS removida com sucesso');
      setManagerPassword('');
    } catch (e) { toast.error(e.response?.data?.error || 'Erro ao remover OS'); }
    finally { setDeleteTarget(null); }
  };

  const handleCancel = async () => {
    if (!cancelTarget) return;
    await handleStatusChange(cancelTarget.id, 'cancelado', cancelMotivo);
    setCancelTarget(null); setCancelMotivo('');
  };

  const handleAdvance = async () => {
    if (!advanceTarget) return;
    const next = STATUS_CONFIG[advanceTarget.status]?.next;
    if (next) await handleStatusChange(advanceTarget.id, next);
    setAdvanceTarget(null);
  };

  const openDetail = async (order) => {
    try {
      const r = await api.get(`/service-orders/${order.id}`);
      setViewOrder(r.data);
    } catch { setViewOrder(order); }
  };

  // ── PDF: download ──────────────────────────────────────────────
  const handleDownloadPDF = useCallback(async (order) => {
    setPdfLoading(order.id);
    try {
      const { doc, numero_os } = await gerarPDFdaOS(order.id);
      doc.save(`OS-${numero_os}.pdf`);
      toast.success(`PDF da ${numero_os} baixado!`);
    } catch (e) {
      console.error(e);
      toast.error('Erro ao gerar PDF');
    } finally { setPdfLoading(null); }
  }, []);

  // ── Impressão 2 vias com cabeçalho profissional ───────────────
  const handlePrintVias = (order) => {
    const w = window.open('','_blank','width=900,height=700');
    if (!w) { toast.warn('Permita popups para imprimir'); return; }
    const nomeLoja = storeInfo?.nome_loja || 'A2 TECH';
    const cnpj     = storeInfo?.cnpj || '';
    const endereco = storeInfo?.endereco || '';
    const telefone = storeInfo?.telefone || '';
    const email    = storeInfo?.email_contato || '';
    const rawLogo  = storeInfo?.logo_url || '';
    const logoUrl  = rawLogo && !rawLogo.startsWith('http') ? `${window.location.origin}${rawLogo}` : rawLogo;

    const headerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;border-bottom:2px solid #e5e7eb;padding-bottom:3mm;margin-bottom:3mm;">
        <div style="display:flex;align-items:center;gap:3mm;">
          ${logoUrl
            ? `<img src="${logoUrl}" style="height:12mm;width:auto;object-fit:contain;"/>`
            : `<div style="width:12mm;height:12mm;background:#1d4ed8;border-radius:2mm;display:flex;align-items:center;justify-content:center;color:white;font-weight:bold;font-size:8pt">${nomeLoja.charAt(0)}</div>`
          }
          <div>
            <div style="font-size:12pt;font-weight:bold;color:#111;">${nomeLoja}</div>
            ${cnpj     ? `<div style="font-size:7pt;color:#666;">CNPJ: ${cnpj}</div>` : ''}
            ${endereco ? `<div style="font-size:7pt;color:#666;">End.: ${endereco}</div>` : ''}
            ${telefone || email ? `<div style="font-size:7pt;color:#666;">${[telefone, email].filter(Boolean).join('  |  ')}</div>` : ''}
          </div>
        </div>
        <div style="text-align:right;">
          <div style="font-size:8pt;font-weight:bold;color:#1d4ed8;text-transform:uppercase;">Ordem de Serviço</div>
          <div style="font-size:18pt;font-weight:900;color:#1d4ed8;line-height:1;">${order.numero_os}</div>
          <div style="font-size:8pt;color:#666;">Data: ${fmtDate(order.data_entrada)}</div>
        </div>
      </div>`;

    const viaBody = (label) => `
      <div style="width:100%;border:1px solid #e5e7eb;padding:6mm;position:relative;margin-bottom:4mm;">
        <div style="position:absolute;top:2mm;right:3mm;font-size:7pt;color:#aaa;">${label}</div>
        ${headerHTML}
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:4mm;margin-bottom:3mm;">
          <div><div style="font-size:7pt;color:#999;text-transform:uppercase;">Cliente</div><div style="font-weight:700;font-size:9pt;">${order.cliente_nome||'Consumidor Final'}</div></div>
          <div><div style="font-size:7pt;color:#999;text-transform:uppercase;">Técnico</div><div style="font-weight:600;font-size:9pt;">${order.funcionario_nome||'-'}</div></div>
          <div><div style="font-size:7pt;color:#999;text-transform:uppercase;">Categoria</div><div style="font-weight:600;font-size:9pt;">${order.categoria||'-'}</div></div>
        </div>
        <div style="display:grid;grid-template-columns:2fr 1fr 1fr 1fr;gap:4mm;margin-bottom:3mm;">
          <div><div style="font-size:7pt;color:#999;text-transform:uppercase;">Marca / Modelo</div><div style="font-weight:700;font-size:9pt;">${[order.marca,order.modelo].filter(Boolean).join(' ')||'-'}</div></div>
          <div><div style="font-size:7pt;color:#999;text-transform:uppercase;">IMEI 1</div><div style="font-size:8pt;">${order.imei||'-'}</div></div>
          <div><div style="font-size:7pt;color:#999;text-transform:uppercase;">IMEI 2</div><div style="font-size:8pt;">${order.imei2||'-'}</div></div>
          <div><div style="font-size:7pt;color:#999;text-transform:uppercase;">Cor</div><div style="font-size:8pt;">${order.cor||'-'}</div></div>
        </div>
        <div style="border-top:1px solid #eee;padding-top:2mm;margin-bottom:3mm;">
          <div style="font-size:7pt;color:#999;text-transform:uppercase;">Defeito Relatado</div>
          <div style="font-weight:600;font-size:9pt;">${order.defeito_relatado||'-'}</div>
        </div>
        <div style="display:flex;gap:20mm;margin-top:8mm;">
          <div style="flex:1;border-top:1px solid #333;padding-top:2mm;font-size:7.5pt;color:#555;text-align:center;">Assinatura do Cliente</div>
          <div style="flex:1;border-top:1px solid #333;padding-top:2mm;font-size:7.5pt;color:#555;text-align:center;">Assinatura do Responsável</div>
        </div>
      </div>`;

    w.document.write(`<html><head><title>OS ${order.numero_os}</title><style>
      @page{size:A4;margin:8mm} *{box-sizing:border-box;font-family:Arial,sans-serif} body{margin:0;padding:0}
    </style></head><body>
      ${viaBody('1ª VIA — CLIENTE')}
      ${viaBody('2ª VIA — EMPRESA')}
    </body></html>`);
    w.document.close(); w.focus(); setTimeout(() => { w.print(); }, 600);
  };

  // ── WhatsApp ───────────────────────────────────────────────────
  const handleWhatsApp = useCallback(async (order) => {
    const tel = fmtPhone(order.cliente_telefone);
    const nome = order.cliente_nome || 'Consumidor Final';
    const aparel = [order.marca, order.modelo].filter(Boolean).join(' ') || order.equipamento || 'equipamento';
    const status = STATUS_CONFIG[order.status]?.label || order.status;
    const valor  = fmtMoney(order.valor_total);

    if (!tel) {
      setWhatsTarget(order); // abre modal de aviso
      return;
    }

    const msg = encodeURIComponent(
      `Olá ${nome}! 👋\n\n` +
      `Sua *Ordem de Serviço ${order.numero_os}* foi atualizada.\n\n` +
      `📋 *Resumo:*\n` +
      `• Equipamento: ${aparel}\n` +
      `• Status: ${status}\n` +
      `• Valor Total: ${valor}\n\n` +
      `Para dúvidas, estamos à disposição! 😊`
    );
    window.open(`https://wa.me/${tel}?text=${msg}`, '_blank');
  }, []);

  // Filtro local por texto
  const filtered = useMemo(() => {
    if (!search) return orders;
    const s = search.toLowerCase();
    return orders.filter(o =>
      o.numero_os?.toLowerCase().includes(s) ||
      o.cliente_nome?.toLowerCase().includes(s) ||
      o.equipamento?.toLowerCase().includes(s) ||
      o.marca?.toLowerCase().includes(s) ||
      o.modelo?.toLowerCase().includes(s)
    );
  }, [orders, search]);

  const totalPages = Math.ceil(filtered.length / PER_PAGE);
  const paginated  = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  const counts = useMemo(() => {
    const c = {};
    orders.forEach(o => { c[o.status] = (c[o.status] || 0) + 1; });
    return c;
  }, [orders]);

  // ── Render ──────────────────────────────────────────────────────
  return (
    <div className="space-y-5">

      {/* ── Cabeçalho ── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <Wrench className="w-7 h-7 text-blue-500"/>Ordens de Serviço
          </h1>
          <p className="text-gray-500 text-sm mt-0.5">Gerencie OS e acompanhe o fluxo de reparos</p>
        </div>
        <button onClick={() => navigate('/app/service-orders/new')} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4"/>Nova OS
        </button>
      </div>

      {/* ── Pills de status ── */}
      <div className="flex flex-wrap gap-2">
        {[
          { s: '', label: 'Todas', count: orders.length },
          ...Object.entries(STATUS_CONFIG).map(([s, c]) => ({ s, label: c.label, count: counts[s] || 0 }))
        ].map(({ s, label, count }) => (
          <button key={s} onClick={() => { setStatusFilter(s); setPage(1); }}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
              statusFilter === s
                ? 'bg-blue-600 text-white border-blue-600'
                : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-blue-400'
            }`}>
            {label}
            {count > 0 && (
              <span className={`ml-1 px-1.5 py-0.5 rounded-full text-xs ${statusFilter === s ? 'bg-white/30' : 'bg-gray-100 dark:bg-gray-700'}`}>
                {count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* ── Filtros ── */}
      <div className="card">
        <div className="flex flex-wrap gap-3 items-end">
          <div className="relative flex-1 min-w-48">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4"/>
            <input type="text" placeholder="Buscar por nº OS, cliente, equipamento..." value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }}
              className="input-field pl-9"/>
          </div>
          <div className="flex gap-2 items-center">
            <Filter className="w-4 h-4 text-gray-400 flex-shrink-0"/>
            <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="input-field w-36 text-sm"/>
            <span className="text-gray-400 text-xs">até</span>
            <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="input-field w-36 text-sm"/>
            {(dateFrom || dateTo) && (
              <button onClick={() => { setDateFrom(''); setDateTo(''); }}
                className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors" title="Limpar datas">
                <X className="w-4 h-4"/>
              </button>
            )}
          </div>
          {search && (
            <span className="text-xs text-gray-400">
              {filtered.length} de {orders.length} ordens
            </span>
          )}
        </div>
      </div>

      {/* ── Tabela ── */}
      <div className="card overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700 border-b dark:border-gray-600">
              <tr>
                {['Nº OS','Cliente','Equipamento','Técnico','Abertura','Previsão','Prioridade','Valor','Status','Ações'].map(h => (
                  <th key={h}
                    className={`px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-300 uppercase tracking-wider ${h === 'Ações' ? 'text-right' : 'text-left'}`}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-100 dark:divide-gray-700">
              {loading ? (
                <tr><td colSpan={10} className="text-center py-14 text-gray-400">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto"/>
                </td></tr>
              ) : paginated.length === 0 ? (
                <tr><td colSpan={10} className="text-center py-14">
                  <Wrench className="w-10 h-10 text-gray-300 mx-auto mb-2"/>
                  <p className="text-gray-400 text-sm">Nenhuma OS encontrada</p>
                  <button onClick={() => navigate('/app/service-orders/new')}
                    className="mt-2 text-blue-500 text-sm hover:underline">
                    + Criar primeira OS
                  </button>
                </td></tr>
              ) : paginated.map(order => {
                const nextOp  = STATUS_CONFIG[order.status]?.next;
                const vencida = order.data_previsao &&
                  new Date(order.data_previsao + 'T23:59:59') < new Date() &&
                  !['entregue','cancelado','concluido'].includes(order.status);
                const temTelefone = !!order.cliente_telefone;
                const isConsumidor = !order.cliente_id;
                const podeCancelar = !['cancelado','entregue'].includes(order.status);
                const isPdfLoading = pdfLoading === order.id;

                return (
                  <tr key={order.id}
                    className={`hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors ${vencida ? 'bg-orange-50/40 dark:bg-orange-900/10' : ''}`}>

                    {/* Nº OS */}
                    <td className="px-4 py-3">
                      <button onClick={() => navigate(`/app/service-orders/${order.id}`)}
                        className="font-mono font-bold text-blue-600 dark:text-blue-400 text-sm hover:underline">
                        {order.numero_os}
                      </button>
                    </td>

                    {/* Cliente */}
                    <td className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300 max-w-[160px]">
                      <span className="truncate block font-medium" title={order.cliente_nome}>
                        {order.cliente_nome || <span className="text-gray-400 italic text-xs">Consumidor Final</span>}
                      </span>
                      <TagBadges tagsJson={order.tags} />
                    </td>

                    {/* Equipamento */}
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-300 max-w-[130px]">
                      <span className="truncate block" title={[order.marca, order.modelo].filter(Boolean).join(' ') || order.equipamento}>
                        {[order.marca, order.modelo].filter(Boolean).join(' ') || order.equipamento || '—'}
                      </span>
                    </td>

                    {/* Técnico */}
                    <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">
                      {order.funcionario_nome || '—'}
                    </td>

                    {/* Abertura */}
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {fmtDate(order.data_entrada)}
                    </td>

                    {/* Previsão */}
                    <td className="px-4 py-3 text-sm">
                      <span className={vencida ? 'text-orange-500 font-semibold' : 'text-gray-500'}>
                        {fmtDate(order.data_previsao)}
                        {vencida && <span className="ml-1" title="Prazo vencido">⚠️</span>}
                      </span>
                    </td>

                    {/* Prioridade */}
                    <td className="px-4 py-3"><PriorBadge prioridade={order.prioridade}/></td>

                    {/* Valor */}
                    <td className="px-4 py-3 text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {fmtMoney(order.valor_total)}
                    </td>

                    {/* Status */}
                    <td className="px-4 py-3"><StatusBadge status={order.status}/></td>

                    {/* Ações */}
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">

                        {/* 👁️ Visualizar */}
                        <button onClick={() => openDetail(order)} title="Visualizar resumo"
                          className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors">
                          <Eye className="w-4 h-4"/>
                        </button>

                        {/* ▶ Avançar Status */}
                        {nextOp && (
                          <button onClick={() => setAdvanceTarget(order)}
                            title={STATUS_CONFIG[order.status]?.nextLabel}
                            className="p-1.5 rounded-lg text-gray-400 hover:text-teal-600 hover:bg-teal-50 dark:hover:bg-teal-900/30 transition-colors">
                            <ChevronRight className="w-4 h-4"/>
                          </button>
                        )}

                        {/* ✏️ Editar */}
                        <button onClick={() => navigate(`/app/service-orders/${order.id}/edit`)} title="Editar OS"
                          className="p-1.5 rounded-lg text-gray-400 hover:text-yellow-600 hover:bg-yellow-50 dark:hover:bg-yellow-900/30 transition-colors">
                          <Edit2 className="w-4 h-4"/>
                        </button>

                        {/* 📲 WhatsApp + PDF */}
                        <div className="relative group">
                          <button
                            title={isConsumidor ? 'Consumidor Final — sem telefone' : temTelefone ? 'WhatsApp / PDF' : 'Sem telefone cadastrado'}
                            onClick={() => handleWhatsApp(order)}
                            disabled={isConsumidor}
                            className={`p-1.5 rounded-lg transition-colors ${
                              isConsumidor
                                ? 'text-gray-300 cursor-not-allowed'
                                : 'text-gray-400 hover:text-green-600 hover:bg-green-50 dark:hover:bg-green-900/30'
                            }`}>
                            <MessageCircle className="w-4 h-4"/>
                          </button>
                        </div>

                        {/* 📄 PDF */}
                        <button onClick={() => handleDownloadPDF(order)} title="Baixar PDF da OS"
                          disabled={isPdfLoading}
                          className={`p-1.5 rounded-lg transition-colors ${
                            isPdfLoading
                              ? 'text-gray-300 cursor-wait'
                              : 'text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30'
                          }`}>
                          {isPdfLoading
                            ? <div className="w-4 h-4 border-2 border-gray-300 border-t-red-500 rounded-full animate-spin"/>
                            : <FileText className="w-4 h-4"/>
                          }
                        </button>

                        {/* ❌ Cancelar OS (só se não cancelado/entregue) */}
                        {podeCancelar && (
                          <button onClick={() => setCancelTarget(order)} title="Cancelar OS"
                            className="p-1.5 rounded-lg text-gray-400 hover:text-orange-500 hover:bg-orange-50 dark:hover:bg-orange-900/30 transition-colors">
                            <X className="w-4 h-4"/>
                          </button>
                        )}

                        {/* 🗑️ Excluir */}
                        <button onClick={() => setDeleteTarget(order)} title="Excluir OS"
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

        {/* ── Paginação ── */}
        {(totalPages > 1 || filtered.length > 0) && (
          <div className="flex items-center gap-2 px-4 py-3 border-t border-gray-100 dark:border-gray-700">
            <span className="text-xs text-gray-500">{filtered.length} {filtered.length === 1 ? 'ordem' : 'ordens'}</span>
            {totalPages > 1 && (
              <div className="flex gap-1 ml-auto">
                {page > 1 && (
                  <button onClick={() => setPage(p => p - 1)}
                    className="px-3 py-1 text-sm rounded-lg border border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700">‹</button>
                )}
                {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
                  const p = page > 4 ? page - 3 + i : i + 1;
                  if (p < 1 || p > totalPages) return null;
                  return (
                    <button key={p} onClick={() => setPage(p)}
                      className={`w-8 h-8 text-sm rounded-lg font-medium ${page === p ? 'bg-blue-600 text-white' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'}`}>
                      {p}
                    </button>
                  );
                })}
                {page < totalPages && (
                  <button onClick={() => setPage(p => p + 1)}
                    className="px-3 py-1 text-sm rounded-lg border border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700">›</button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ════════════════════════════════════════════════════════════
          MODALS
      ════════════════════════════════════════════════════════════ */}

      {/* ── Modal Visualizar ── */}
      {viewOrder && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b dark:border-gray-700 sticky top-0 bg-white dark:bg-gray-800 rounded-t-2xl">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/40 rounded-full flex items-center justify-center">
                  <Wrench className="w-5 h-5 text-blue-600"/>
                </div>
                <div>
                  <p className="font-bold text-gray-900 dark:text-gray-100">{viewOrder.numero_os}</p>
                  <StatusBadge status={viewOrder.status}/>
                </div>
              </div>
              <button onClick={() => setViewOrder(null)} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg">
                <X className="w-5 h-5 text-gray-500"/>
              </button>
            </div>
            <div className="p-5 space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3">
                {[
                  ['Cliente', viewOrder.cliente_nome || 'Consumidor Final'],
                  ['Técnico', viewOrder.funcionario_nome || '—'],
                  ['Abertura', fmtDate(viewOrder.data_entrada)],
                  ['Previsão', fmtDate(viewOrder.data_previsao)],
                ].map(([l, v]) => (
                  <div key={l}>
                    <p className="text-xs text-gray-400 uppercase tracking-wide">{l}</p>
                    <p className="font-semibold text-gray-800 dark:text-gray-200 mt-0.5">{v}</p>
                  </div>
                ))}
              </div>
              <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-3">
                <p className="text-xs text-gray-400 mb-1">Aparelho</p>
                <p className="font-medium text-gray-800 dark:text-gray-200">
                  {[viewOrder.marca, viewOrder.modelo, viewOrder.cor].filter(Boolean).join(' · ') || viewOrder.equipamento || '—'}
                </p>
                {viewOrder.imei && <p className="text-xs text-gray-400 mt-1">IMEI: {viewOrder.imei}</p>}
              </div>
              {viewOrder.defeito_relatado && (
                <div>
                  <p className="text-xs text-gray-400">Defeito relatado</p>
                  <p className="text-red-500 font-medium mt-0.5">{viewOrder.defeito_relatado}</p>
                </div>
              )}
              <div className="grid grid-cols-2 gap-3 border-t dark:border-gray-700 pt-3">
                <div><p className="text-xs text-gray-400">Valor Total</p><p className="font-bold text-blue-600 text-base">{fmtMoney(viewOrder.valor_total)}</p></div>
                <div><p className="text-xs text-gray-400">Prioridade</p><PriorBadge prioridade={viewOrder.prioridade}/></div>
              </div>
              {/* Ações do modal */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                {STATUS_CONFIG[viewOrder.status]?.next && (
                  <button onClick={() => { setAdvanceTarget(viewOrder); setViewOrder(null); }}
                    className="col-span-2 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-600 text-white text-sm font-semibold flex items-center justify-center gap-2">
                    <ChevronRight className="w-4 h-4"/>{STATUS_CONFIG[viewOrder.status].nextLabel}
                  </button>
                )}
                <button onClick={() => { navigate(`/app/service-orders/${viewOrder.id}`); setViewOrder(null); }}
                  className="py-2.5 rounded-xl border border-blue-300 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 text-sm font-semibold flex items-center justify-center gap-1">
                  <Eye className="w-4 h-4"/>Detalhes Completos
                </button>
                <button onClick={() => { navigate(`/app/service-orders/${viewOrder.id}/edit`); setViewOrder(null); }}
                  className="py-2.5 rounded-xl border border-yellow-300 text-yellow-600 hover:bg-yellow-50 dark:hover:bg-yellow-900/20 text-sm font-semibold flex items-center justify-center gap-1">
                  <Edit2 className="w-4 h-4"/>Editar OS
                </button>
                <button onClick={() => { handleDownloadPDF(viewOrder); setViewOrder(null); }}
                  className="py-2.5 rounded-xl border border-red-300 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 text-sm font-semibold flex items-center justify-center gap-1">
                  <FileText className="w-4 h-4"/>Baixar PDF
                </button>
                <button onClick={() => { handlePrintVias(viewOrder); setViewOrder(null); }}
                  className="py-2.5 rounded-xl border border-gray-300 text-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 text-sm font-semibold flex items-center justify-center gap-1">
                  <Printer className="w-4 h-4"/>Imprimir 2 Vias
                </button>
                {viewOrder.cliente_telefone && (
                  <button onClick={() => { handleWhatsApp(viewOrder); setViewOrder(null); }}
                    className="py-2.5 rounded-xl border border-green-300 text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 text-sm font-semibold flex items-center justify-center gap-1">
                    <MessageCircle className="w-4 h-4"/>WhatsApp
                  </button>
                )}
                {!['cancelado','entregue'].includes(viewOrder.status) && (
                  <button onClick={() => { setCancelTarget(viewOrder); setViewOrder(null); }}
                    className="py-2.5 rounded-xl border border-orange-300 text-orange-500 hover:bg-orange-50 dark:hover:bg-orange-900/20 text-sm font-semibold flex items-center justify-center gap-1">
                    <X className="w-4 h-4"/>Cancelar OS
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Modal Avançar Status ── */}
      {advanceTarget && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center space-y-4">
            <CheckCircle className="w-12 h-12 text-teal-500 mx-auto"/>
            <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">Avançar Status</h2>
            <p className="text-sm text-gray-500">
              <span className="font-semibold">{advanceTarget.numero_os}</span>
              {': '}
              <StatusBadge status={advanceTarget.status}/>
              {' → '}
              <span className="font-semibold text-teal-600">{STATUS_CONFIG[advanceTarget.status]?.nextLabel}</span>
            </p>
            <div className="flex gap-3">
              <button onClick={() => setAdvanceTarget(null)}
                className="flex-1 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 text-sm font-semibold">
                Cancelar
              </button>
              <button onClick={handleAdvance}
                className="flex-1 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-600 text-white text-sm font-semibold">
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Modal Cancelar OS ── */}
      {cancelTarget && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-sm p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-orange-100 dark:bg-orange-900/30 rounded-full flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-orange-500"/>
              </div>
              <div>
                <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">Cancelar OS</h2>
                <p className="text-xs text-gray-500">{cancelTarget.numero_os}</p>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                Motivo do cancelamento <span className="text-gray-400">(opcional)</span>
              </label>
              <textarea rows={3} value={cancelMotivo} onChange={e => setCancelMotivo(e.target.value)}
                placeholder="Ex: cliente desistiu, peça indisponível..."
                className="input-field text-sm resize-none w-full"/>
            </div>
            <div>
              <label className="block text-xs font-medium text-red-500 mb-1">Senha de Autorização</label>
              <input type="password" value={managerPassword} onChange={e => setManagerPassword(e.target.value)}
                placeholder="Senha do gerente/dono" className="input-field text-sm w-full"/>
            </div>
            <div className="flex gap-3">
              <button onClick={() => { setCancelTarget(null); setCancelMotivo(''); setManagerPassword(''); }}
                className="flex-1 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 text-sm font-semibold">
                Voltar
              </button>
              <button onClick={handleCancel}
                className="flex-1 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold">
                Cancelar OS
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Modal Excluir ── */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center space-y-4">
            <div className="w-14 h-14 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto">
              <Trash2 className="w-7 h-7 text-red-500"/>
            </div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">Excluir OS?</h2>
            <p className="text-sm text-gray-500">
              <span className="font-semibold text-gray-700 dark:text-gray-300">{deleteTarget.numero_os}</span>
              {' — '}Esta ação é permanente e não pode ser desfeita.
              {deleteTarget.valor_total > 0 && ' As peças utilizadas terão o estoque restaurado.'}
            </p>
            <div>
              <label className="block text-xs font-medium text-red-500 mb-1 text-left">Senha de Autorização</label>
              <input type="password" value={managerPassword} onChange={e => setManagerPassword(e.target.value)}
                placeholder="Senha do gerente/dono" className="input-field text-sm w-full"/>
            </div>
            <div className="flex gap-3">
              <button onClick={() => { setDeleteTarget(null); setManagerPassword(''); }}
                className="flex-1 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 text-sm font-semibold">
                Cancelar
              </button>
              <button onClick={() => handleDelete(deleteTarget.id)}
                className="flex-1 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 text-white text-sm font-semibold">
                Excluir
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Modal WhatsApp (sem telefone) ── */}
      {whatsTarget && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center space-y-4">
            <MessageCircle className="w-12 h-12 text-gray-300 mx-auto"/>
            <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">Sem telefone cadastrado</h2>
            <p className="text-sm text-gray-500">
              O cliente desta OS não possui telefone cadastrado.
              Deseja abrir o WhatsApp mesmo assim (sem número)?
            </p>
            <div className="flex gap-3">
              <button onClick={() => setWhatsTarget(null)}
                className="flex-1 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 text-sm font-semibold">
                Cancelar
              </button>
              <button onClick={() => {
                window.open('https://wa.me', '_blank');
                setWhatsTarget(null);
              }} className="flex-1 py-2.5 rounded-xl bg-green-500 hover:bg-green-600 text-white text-sm font-semibold">
                Abrir WhatsApp
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default ServiceOrdersList;
