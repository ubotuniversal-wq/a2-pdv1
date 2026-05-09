import { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Save, ArrowLeft, User, Smartphone, CheckSquare, Plus, Calendar, FileText, ClipboardList, Printer, Camera, Tag, DollarSign, X as XIcon, Lock, Eye, EyeOff } from 'lucide-react';
import api from '../../services/api';
import { toast } from 'react-toastify';

const BRANDS = {
  'Apple': ['iPhone 6','iPhone 6S','iPhone 7','iPhone 7 Plus','iPhone 8','iPhone 8 Plus','iPhone X','iPhone XR','iPhone XS','iPhone 11','iPhone 12','iPhone 12 Pro','iPhone 13','iPhone 13 Pro','iPhone 14','iPhone 14 Pro','iPhone 15','iPhone 15 Pro','iPhone 16'],
  'Samsung': ['Galaxy A10','Galaxy A20','Galaxy A30','Galaxy A51','Galaxy A52','Galaxy A53','Galaxy A54','Galaxy A55','Galaxy S21','Galaxy S22','Galaxy S23','Galaxy S24'],
  'Motorola': ['Moto G5','Moto G6','Moto G7','Moto G8','Moto G9','Moto G10','Moto G20','Moto G30','Moto G32','Moto G42','Moto G52','Moto G62','Moto G82','Moto E6i','Moto E7'],
  'Xiaomi': ['Redmi 9','Redmi 10','Redmi Note 9','Redmi Note 10','Redmi Note 11','Redmi Note 12','Poco X3','Poco X5','Poco M4'],
  'LG': ['K11','K22','K40','K50','K61','Q60'],
  'Outro': []
};
const COLOR_OPTIONS = ['Preto','Branco','Azul','Vermelho','Verde','Dourado','Prata','Roxo','Rosa','Cinza','Laranja','Outro'];
const CATEGORIAS = ['Smartphone','Tablet','Notebook','Desktop','Smartwatch','Fone de ouvido','Console','Camera','Outro'];
// ── Checklist Visual com 3 estados ──────────────────────────────────
const CHECKLIST_ITEMS = [
  // ── Funcional ──────────────────────────────────────────────────────────────
  { id: 'display',       label: 'Tela / Display',              emoji: '📺', grupo: 'Funcional', tooltip: 'Verifique se a tela exibe imagem sem manchas, listras ou pixels mortos.' },
  { id: 'touch',         label: 'Touch funcional',             emoji: '👆', grupo: 'Funcional', tooltip: 'Teste se o touchscreen responde em todas as áreas da tela.' },
  { id: 'cam_traseira',  label: 'Câmera traseira',             emoji: '📸', grupo: 'Funcional', tooltip: 'Verifique se a câmera traseira captura imagens sem distorção.' },
  { id: 'cam_frontal',   label: 'Câmera frontal',              emoji: '🤳', grupo: 'Funcional', tooltip: 'Verifique se a câmera frontal/selfie está funcionando.' },
  { id: 'microfone',     label: 'Microfone',                   emoji: '🎙️', grupo: 'Funcional', tooltip: 'Teste se o microfone capta áudio sem chiado ou falha.' },
  { id: 'alto_falante',  label: 'Alto-falante',                emoji: '🔊', grupo: 'Funcional', tooltip: 'Verifique se o alto-falante externo reproduz o som corretamente.' },
  { id: 'fone_escuta',   label: 'Fone de escuta',              emoji: '📞', grupo: 'Funcional', tooltip: 'Verifique se o fone/alto-falante de chamada (próximo ao ouvido) está funcionando.' },
  { id: 'wifi',          label: 'Wi-Fi',                       emoji: '📶', grupo: 'Funcional', tooltip: 'Teste a conexão Wi-Fi — conectar e navegar.' },
  { id: 'bluetooth',     label: 'Bluetooth',                   emoji: '🔵', grupo: 'Funcional', tooltip: 'Verifique se o Bluetooth pareia com outros dispositivos.' },
  { id: 'bateria',       label: 'Bateria',                     emoji: '🔋', grupo: 'Funcional', tooltip: 'Verifique o estado e a porcentagem da bateria ao dar entrada.' },
  { id: 'conector',      label: 'Carregamento',                emoji: '🔌', grupo: 'Funcional', tooltip: 'Teste se o aparelho carrega ao conectar o cabo.' },
  { id: 'botao_power',   label: 'Botões físicos',              emoji: '⏻',  grupo: 'Funcional', tooltip: 'Verifique os botões Power e Volume — se clicam e respondem.' },
  { id: 'sinal_rede',    label: 'Sensor de proximidade',       emoji: '📡', grupo: 'Funcional', tooltip: 'Verifique se a tela apaga ao aproximar o aparelho do rosto durante chamada.' },
  { id: 'biometria',     label: 'Biometria',                   emoji: '🔑', grupo: 'Funcional', tooltip: 'Teste a leitura de digital do aparelho.' },
  { id: 'face_id',       label: 'Face ID',                     emoji: '🔐', grupo: 'Funcional', tooltip: 'Teste o reconhecimento facial do aparelho.' },
  // ── Físico ─────────────────────────────────────────────────────────────────
  { id: 'tampa_traseira', label: 'Tampa traseira arranhada ou trincada', emoji: '🪟', grupo: 'Físico', tooltip: 'Verifique se a tampa traseira possui arranhões, trincas ou danos visíveis.' },
  { id: 'carcaca',       label: 'Carcaça arranhada ou danificada', emoji: '📱', grupo: 'Físico', tooltip: 'Verifique se a carcaça/tampa traseira possui arranhões, amassados, trincas ou qualquer dano físico visível antes do início do reparo.' },
  { id: 'tela_trincada', label: 'Tela Trincada',               emoji: '💔', grupo: 'Físico', tooltip: 'Registre se a tela possui trincas ou rachaduras.' },
  { id: 'tela_arranhada',label: 'Tela arranhada',              emoji: '🔍', grupo: 'Físico', tooltip: 'Verifique e registre se a tela possui riscos, arranhões ou marcas visíveis antes do reparo.' },
  { id: 'tela_manchada', label: 'Tela Manchada',               emoji: '🌫️', grupo: 'Físico',   tooltip: 'Registre manchas internas ou queimados na tela.' },
  // ── Atenção ────────────────────────────────────────────────────────────────
  { id: 'nao_liga',      label: 'Não Liga',                    emoji: '❌', grupo: 'Especial', tooltip: 'Marque se o aparelho não liga ao dar entrada.' },
  { id: 'sem_sinal',     label: 'Sem Sinal',                   emoji: '📵', grupo: 'Especial', tooltip: 'Marque se o aparelho entra mas não encontra rede celular.' },
];

// Para impressao (retrocompatibilidade com o sistema antigo)
const CHECKLIST_ESPECIAL = [{ id: 'impossivel_testar', label: 'Impossivel de testar', badge: 'Sem sinal / nao liga' }];
const CHECKLIST_FUNCIONAL = [
  'Aparelho nao liga','Bateria','Biometria','Bluetooth',
  'Botao power','Botoes de volume','Camera frontal','Camera traseira',
  'Conector de carga','Display','Face ID','Microfone','Sinal de rede','Touch','Wi-Fi'
];
const CHECKLIST_FISICO = ['Carcaca','Tampa traseira','Contem arranhado','Trinca','Avaria','Tela manchada'];

const VALIDADE_OPCOES = [
  { label: '24h', dias: 1 },{ label: '7d', dias: 7 },{ label: '30d', dias: 30 },
  { label: '60d', dias: 60 },{ label: '90d', dias: 90 },{ label: '6m', dias: 180 },{ label: '1 ano', dias: 365 },
];

const TAGS_CONFIG = [
  { id: 'normal',          label: 'Normal',          cls: 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-600' },
  { id: 'urgente',         label: '⚡ Urgente',       cls: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 border-red-300 dark:border-red-700' },
  { id: 'em_andamento',    label: '🔧 Em andamento',  cls: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 border-blue-300 dark:border-blue-700' },
  { id: 'garantia',        label: '🛡️ Garantia',      cls: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 border-green-300 dark:border-green-700' },
  { id: 'vip',             label: '⭐ VIP',            cls: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400 border-yellow-300 dark:border-yellow-700' },
  { id: 'aguardando_peca', label: '📦 Aguard. Peça',  cls: 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-600' },
];
const addDias = (dias) => { const d = new Date(); d.setDate(d.getDate()+dias); return d.toISOString().split('T')[0]; };
const formatarData = (iso) => { if (!iso) return ''; const [y,m,d] = iso.split('-'); return `${d}/${m}/${y}`; };

const ServiceOrderForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditing = !!id;
  const today = new Date().toISOString().split('T')[0];

  const [clients, setClients] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [savedOrder, setSavedOrder] = useState(null); // dados da OS apos salvar
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [storeInfo, setStoreInfo] = useState(null);
  const [isConsumidor, setIsConsumidor] = useState(false);
  const [clientSearch, setClientSearch] = useState('');
  const [showClientDropdown, setShowClientDropdown] = useState(false);
  const [showModeloSug, setShowModeloSug] = useState(false);
  const [checklistObs, setChecklistObs] = useState({});
  const [validadePreset, setValidadePreset] = useState('24h');
  const clientRef = useRef(null);
  const modeloRef = useRef(null);
  const printRef = useRef(null);

  const [formData, setFormData] = useState({
    tipo: 'os',
    cliente_id:'', funcionario_id:'',
    marca:'', modelo:'', imei:'', imei2:'', cor:'', categoria:'',
    defeito_relatado:'', checklist:[], anotacoes_checkin:'',
    checklistEstados: {},
    observacoes:'', data_previsao: today,
    validade_orcamento: addDias(1),
    status:'aguardando',
    // Novos campos
    taxa_analise: '',
    taxa_ciente: false,
    tags: [],
    fotos: [], // uploads locais (base64 preview)
    // Senha do dispositivo
    senha_dispositivo: '',
    senha_padrao_grade: null,
    senha_conta_online: '',
  });

  useEffect(() => {
    fetchClients(); fetchEmployees(); if (isEditing) fetchOrder();
    api.get('/settings').then(r => setStoreInfo(r.data)).catch(() => {});
  }, [id]);
  useEffect(() => {
    const h = (e) => {
      if (clientRef.current && !clientRef.current.contains(e.target)) setShowClientDropdown(false);
      if (modeloRef.current && !modeloRef.current.contains(e.target)) setShowModeloSug(false);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const fetchClients = async () => { try { const r = await api.get('/clients'); setClients(r.data.clientes || r.data); } catch {} };
  const fetchEmployees = async () => {
    try { const r = await api.get('/employees'); const d = r.data.funcionarios || r.data; setEmployees(Array.isArray(d) ? d.filter(e => e.ativo !== 0) : []); } catch {}
  };
  const fetchOrder = async () => {
    try {
      const r = await api.get(`/service-orders/${id}`);
      const o = r.data;
      let checklist = [];
      let checklistEstados = {};
      try {
        checklist = o.checklist ? (typeof o.checklist==='string' ? JSON.parse(o.checklist) : o.checklist) : [];
        // tenta carregar checklistEstados se existir
        checklistEstados = o.checklist_estados ? (typeof o.checklist_estados==='string' ? JSON.parse(o.checklist_estados) : o.checklist_estados) : {};
      } catch {}
      setFormData({
        tipo:o.tipo||'os', cliente_id:o.cliente_id||'', funcionario_id:o.funcionario_id||'',
        marca:o.marca||'', modelo:o.modelo||'', imei:o.imei||'', imei2:o.imei2||'',
        cor:o.cor||'', categoria:o.categoria||'',
        defeito_relatado:o.defeito_relatado||'', checklist, checklistEstados,
        anotacoes_checkin:o.anotacoes_checkin||'', observacoes:o.observacoes||'',
        data_previsao:o.data_previsao||today, validade_orcamento:o.validade_orcamento||'',
        status:o.status||'aguardando',
        taxa_analise: o.taxa_analise || '',
        taxa_ciente: !!o.taxa_ciente,
        tags: (() => { try { return JSON.parse(o.tags || '[]'); } catch { return []; } })(),
        fotos: [],
        senha_dispositivo: o.senha_dispositivo || '',
        senha_padrao_grade: (() => { try { return o.senha_padrao_grade ? JSON.parse(o.senha_padrao_grade) : null; } catch { return null; } })(),
        senha_conta_online: o.senha_conta_online || '',
      });
      if (!o.cliente_id) setIsConsumidor(true);
      setClientSearch(o.cliente_nome||'');
      setValidadePreset('custom');
    } catch { toast.error('Erro ao carregar OS'); navigate('/app/service-orders'); }
  };

  const filteredClients = clientSearch
    ? clients.filter(c => c.nome?.toLowerCase().includes(clientSearch.toLowerCase()) || c.telefone?.includes(clientSearch)).slice(0,8)
    : [];

  // Toggle do checklist visual — 3 estados: 0 nao testado -> 1 OK -> 2 Defeito -> 0
  const toggleChecklistEstado = (itemId) => {
    setFormData(prev => {
      const atual = prev.checklistEstados?.[itemId] || 0;
      const proximo = (atual + 1) % 3;
      const novosEstados = { ...prev.checklistEstados, [itemId]: proximo };
      // atualiza checklist antigo para manter retrocompatibilidade (salva itens com defeito)
      const checklistSimples = CHECKLIST_ITEMS
        .filter(i => novosEstados[i.id] === 2)
        .map(i => i.label);
      return { ...prev, checklistEstados: novosEstados, checklist: checklistSimples };
    });
  };

  const toggleTag = (tagId) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.includes(tagId) ? prev.tags.filter(t => t !== tagId) : [...prev.tags, tagId]
    }));
  };

  const handleFotoUpload = (e) => {
    const files = Array.from(e.target.files);
    files.forEach(file => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        setFormData(prev => ({ ...prev, fotos: [...prev.fotos, { name: file.name, url: ev.target.result }] }));
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const removeFoto = (idx) => {
    setFormData(prev => ({ ...prev, fotos: prev.fotos.filter((_, i) => i !== idx) }));
  };

  // Retrocompatibilidade: toggleChecklist antigo mantido para nao quebrar nada
  const toggleChecklist = (item) => {
    const isActive = formData.checklist.includes(item);
    setFormData(prev => ({ ...prev, checklist: isActive ? prev.checklist.filter(i=>i!==item) : [...prev.checklist, item] }));
    if (isActive) setChecklistObs(prev => { const n={...prev}; delete n[item]; return n; });
  };

  const set = (field, value) => setFormData(prev => ({ ...prev, [field]: value }));
  const handleSetValidade = (opcao) => { setValidadePreset(opcao.label); set('validade_orcamento', addDias(opcao.dias)); };

  const handleSubmit = async (e) => {
    e.preventDefault(); setLoading(true);
    try {
      // Gera checklist legível para impressão e retrocompatibilidade
      const checklistItens = CHECKLIST_ITEMS
        .filter(i => (formData.checklistEstados?.[i.id] || 0) > 0)
        .map(i => {
          const estado = formData.checklistEstados[i.id];
          return `${i.label}: ${estado === 1 ? 'OK' : 'DEFEITO'}`;
        });
      const payload = {
        ...formData,
        checklist: JSON.stringify(checklistItens),
        checklist_estados: JSON.stringify(formData.checklistEstados || {}),
        cliente_id: isConsumidor ? null : formData.cliente_id||null,
        tags: JSON.stringify(formData.tags || []),
        taxa_analise: formData.taxa_analise || null,
        taxa_ciente: formData.taxa_ciente ? 1 : 0,
        // Serializar array do padrão de grade para string JSON
        senha_padrao_grade: formData.senha_padrao_grade
          ? JSON.stringify(formData.senha_padrao_grade)
          : null,
        fotos: undefined, // fotos sao salvas separadamente via upload
        checklistEstados: undefined, // enviado via checklist_estados acima
      };
      let saved;
      if (isEditing) {
        const r = await api.put(`/service-orders/${id}`, payload);
        saved = r.data;
        toast.success('OS atualizada!');
        navigate(`/app/service-orders/${id}`);
      } else {
        const r = await api.post('/service-orders', payload);
        saved = r.data;
        const osId = saved.osId || saved.id || saved.os_id;
        const clienteNome = isConsumidor ? 'Consumidor Final' : (clients.find(c=>c.id==formData.cliente_id)?.nome || '');
        const funcNome = employees.find(e=>e.id==formData.funcionario_id)?.nome || '';
        setSavedOrder({
          ...payload,
          id: osId,
          numero_os: saved.numero_os || `OS-${osId}`,
          cliente_nome: clienteNome,
          funcionario_nome: funcNome,
          checklist: checklistItens,
          checklistEstados: formData.checklistEstados || {},
          checklistObs,
          _redirectId: osId, // usado para redirecionar após fechar modal
        });
        setShowPrintModal(true);
      }
    } catch (error) { toast.error(error.response?.data?.error || 'Erro ao salvar'); }
    finally { setLoading(false); }
  };

  // Impressao da folha A4 dividida ao meio (2 vias)
  const handlePrint = () => {
    const html = gerarHTMLImpressao();
    if (!html) return;
    const janela = window.open('','_blank','width=900,height=700');
    if (!janela) { toast.error('Permita popups para imprimir'); return; }
    janela.document.write(`
      <html><head><title>Entrada OS</title>
      <style>
        @page { size: A4; margin: 0; }
        * { box-sizing: border-box; font-family: Arial, sans-serif; }
        body { margin: 0; padding: 0; }
        .page { width: 210mm; min-height: 297mm; padding: 8mm; }
        .via { width: 100%; height: 138mm; border: 1px solid #ccc; padding: 6mm; position: relative; overflow: hidden; }
        .via + .via { margin-top: 4mm; border-top: 2px dashed #999; }
        .row { display: flex; gap: 8mm; margin-bottom: 2.5mm; }
        .field { flex: 1; }
        .label { font-size: 7pt; color: #999; text-transform: uppercase; letter-spacing: 0.5px; }
        .value { font-size: 9pt; font-weight: 600; border-bottom: 1px solid #ddd; padding-bottom: 1mm; min-height: 5mm; }
        .checklist-grid { display: grid; grid-template-columns: repeat(3,1fr); gap: 1.5mm; margin: 3mm 0; }
        .check-item { font-size: 7.5pt; display: flex; align-items: center; gap: 1.5mm; }
        .assinaturas { display: flex; gap: 10mm; margin-top: 5mm; }
        .assin { flex: 1; border-top: 1px solid #333; padding-top: 1mm; font-size: 7.5pt; color: #555; text-align: center; }
        .via-label { position: absolute; top: 2mm; right: 3mm; font-size: 7pt; color: #aaa; }
        .divider { border: none; border-top: 1px solid #eee; margin: 2mm 0; }
      </style>
      </head><body>
      ${html}
      </body></html>
    `);
    janela.document.close();
    janela.focus();
    setTimeout(() => { janela.print(); }, 600);
  };

  const gerarHTMLImpressao = () => {
    if (!savedOrder) return '';

    // Cabeçalho da loja
    const nomeLoja = storeInfo?.nome_loja || storeInfo?.tenant_info?.nome_loja || 'A2 TECH';
    const cnpj     = storeInfo?.cnpj || '';
    const endereco = storeInfo?.endereco || '';
    const telefone = storeInfo?.telefone || '';
    const email    = storeInfo?.email_contato || '';
    // Converte URL relativa para absoluta (necessário para funcionar na janela popup de impressão)
    const rawLogo  = storeInfo?.logo_url || '';
    const logoUrl  = rawLogo && !rawLogo.startsWith('http') ? `${window.location.origin}${rawLogo}` : rawLogo;

    // Checklist com estados
    const checkItems = CHECKLIST_ITEMS.map(item => {
      const estado = (savedOrder.checklistEstados || {})[item.id] || 0;
      const cor = estado === 1 ? '#16a34a' : estado === 2 ? '#dc2626' : '#9ca3af';
      const label = estado === 1 ? 'OK' : estado === 2 ? 'DEF' : '-';
      if (estado === 0) return ''; // omite não testados
      return `<div class="check-item"><span style="background:${cor};color:white;padding:0 2mm;border-radius:2mm;font-size:6pt;font-weight:bold;margin-right:1.5mm">${label}</span>${item.emoji} ${item.label}</div>`;
    }).filter(Boolean).join('');

    // Tags
    const tagsArr = (() => {
      try {
        const t = typeof savedOrder.tags === 'string' ? JSON.parse(savedOrder.tags) : (savedOrder.tags || []);
        const CORES = { urgente:'#ef4444', vip:'#8b5cf6', garantia:'#10b981', aguardando_peca:'#f59e0b', em_andamento:'#3b82f6', normal:'#6b7280' };
        return t.map(tag => `<span style="background:${CORES[tag]||'#6b7280'}22;color:${CORES[tag]||'#6b7280'};border:1px solid ${CORES[tag]||'#6b7280'}55;padding:0.5mm 2mm;border-radius:3mm;font-size:7pt;font-weight:bold">${tag}</span>`).join(' ');
      } catch { return ''; }
    })();

    const tipoLabel = savedOrder.tipo === 'os' ? 'ORDEM DE SERVIÇO' : 'ORÇAMENTO';
    const badgeColor = savedOrder.tipo === 'os' ? '#1d4ed8' : '#c2410c';

    const headerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;border-bottom:2px solid #e5e7eb;padding-bottom:3mm;margin-bottom:3mm;">
        <div style="display:flex;align-items:center;gap:3mm;">
          ${logoUrl ? `<img src="${logoUrl}" style="height:12mm;width:auto;object-fit:contain;" />` : `<div style="width:12mm;height:12mm;background:#1d4ed8;border-radius:2mm;display:flex;align-items:center;justify-content:center;color:white;font-weight:bold;font-size:8pt">A2</div>`}
          <div>
            <div style="font-size:12pt;font-weight:bold;color:#111;">${nomeLoja}</div>
            ${cnpj ? `<div style="font-size:7pt;color:#666;">CNPJ: ${cnpj}</div>` : ''}
            ${endereco ? `<div style="font-size:7pt;color:#666;">End.: ${endereco}</div>` : ''}
            ${email ? `<div style="font-size:7pt;color:#666;">E-mail: ${email}${telefone ? `&nbsp;&nbsp;Fone: ${telefone}` : ''}</div>` : (telefone ? `<div style="font-size:7pt;color:#666;">Fone: ${telefone}</div>` : '')}
          </div>
        </div>
        <div style="text-align:right;background:${badgeColor}12;border:1.5px solid ${badgeColor}33;border-radius:2mm;padding:2mm 4mm;">
          <div style="font-size:8pt;font-weight:bold;color:${badgeColor};">${tipoLabel}</div>
          <div style="font-size:11pt;font-weight:900;color:${badgeColor};">${savedOrder.numero_os}</div>
          <div style="font-size:7.5pt;color:#555;">Data: ${formatarData(new Date().toISOString().split('T')[0])}</div>
          ${savedOrder.tipo === 'orcamento' && savedOrder.validade_orcamento ? `<div style="font-size:7pt;color:#c2410c;">Válido até: ${formatarData(savedOrder.validade_orcamento)}</div>` : ''}
        </div>
      </div>`;

    const viaHTML = (numVia) => `
      <div class="via">
        <div class="via-label">${numVia}ª VIA — ${numVia===1?'CLIENTE':'EMPRESA'}</div>
        ${headerHTML}
        ${tagsArr ? `<div style="margin-bottom:2mm;display:flex;gap:2mm;flex-wrap:wrap">${tagsArr}</div>` : ''}
        <div class="row">
          <div class="field"><div class="label">Cliente</div><div class="value">${savedOrder.cliente_nome || 'Consumidor Final'}</div></div>
          <div class="field"><div class="label">Técnico</div><div class="value">${savedOrder.funcionario_nome || '-'}</div></div>
          ${savedOrder.categoria ? `<div class="field"><div class="label">Categoria</div><div class="value">${savedOrder.categoria}</div></div>` : ''}
        </div>
        <div class="row">
          <div class="field"><div class="label">Marca / Modelo</div><div class="value">${[savedOrder.marca, savedOrder.modelo].filter(Boolean).join(' ') || '-'}</div></div>
          <div class="field"><div class="label">IMEI 1</div><div class="value">${savedOrder.imei||'-'}</div></div>
          <div class="field"><div class="label">IMEI 2</div><div class="value">${savedOrder.imei2||'-'}</div></div>
          <div class="field"><div class="label">Cor</div><div class="value">${savedOrder.cor||'-'}</div></div>
        </div>
        <div class="row">
          <div class="field"><div class="label">Defeito relatado</div><div class="value">${savedOrder.defeito_relatado||'-'}</div></div>
          <div class="field"><div class="label">Serviços a realizar</div><div class="value">${savedOrder.observacoes||'-'}</div></div>
        </div>
        <hr class="divider"/>
        <div style="font-size:7.5pt;font-weight:bold;margin-bottom:1.5mm;color:#555;text-transform:uppercase;letter-spacing:0.5px;">Check-list de Entrada</div>
        ${checkItems ? `<div class="checklist-grid">${checkItems}</div>` : '<div style="font-size:7.5pt;color:#aaa;font-style:italic">Nenhum item marcado</div>'}
        ${savedOrder.anotacoes_checkin ? `<div style="font-size:7.5pt;color:#666;margin-top:1mm;">Obs: ${savedOrder.anotacoes_checkin}</div>` : ''}
        <div class="assinaturas">
          <div class="assin">Assinatura do Cliente</div>
          <div class="assin">Assinatura do Responsável</div>
        </div>
      </div>`;

    return `<div class="page">${viaHTML(1)}${viaHTML(2)}</div>`;

  };

  // Fecha modal pos-salvar: imprime se solicitado e vai para DETALHE da OS
  const handleModalClose = (imprimir) => {
    setShowPrintModal(false);
    if (imprimir) handlePrint();
    // Redireciona para a tela de detalhe da OS para continuar o fluxo (análise + peças)
    const redirectId = savedOrder?._redirectId || savedOrder?.id;
    if (redirectId) {
      navigate(`/app/service-orders/${redirectId}`);
    } else {
      navigate('/app/service-orders');
    }
  };


  const inp = "w-full border-b border-gray-200 dark:border-gray-600 pb-2 text-sm bg-transparent text-gray-900 dark:text-white outline-none focus:border-blue-500 transition-colors placeholder-gray-400";
  const sel = "w-full border-b border-gray-200 dark:border-gray-600 pb-2 text-sm bg-transparent text-gray-900 dark:text-white outline-none focus:border-blue-500 transition-colors";
  const lbl = "text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wide block mb-1";
  const divider = "border-t border-gray-100 dark:border-gray-700 my-5";
  const secTitle = "text-sm font-bold text-gray-600 dark:text-gray-300 flex items-center gap-2 mb-4";
  const isOS = formData.tipo === 'os';

  // ── Componente toggle compacto do checklist (3 estados) ──
  const CheckCard = ({ item }) => {
    const estado = formData.checklistEstados?.[item.id] || 0;
    // 0 = não testado (cinza) | 1 = OK (verde) | 2 = Defeito (vermelho)
    const colors = [
      { track: 'bg-gray-200 dark:bg-gray-600', thumb: 'translate-x-0.5', dot: 'bg-gray-400', label: null },
      { track: 'bg-green-500',                 thumb: 'translate-x-5',   dot: 'bg-white',    label: 'OK' },
      { track: 'bg-red-500',                   thumb: 'translate-x-10',  dot: 'bg-white',    label: 'Defeito' },
    ][estado];
    return (
      <button type="button" onClick={() => toggleChecklistEstado(item.id)}
        title="Clique: Não testado → OK → Defeito"
        className="flex items-center justify-between w-full px-2 py-1.5 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/40 transition-colors select-none group">
        {/* Label com emoji */}
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-base leading-none shrink-0">{item.emoji}</span>
          <span className={`text-xs font-medium truncate ${
            estado === 1 ? 'text-green-600 dark:text-green-400' :
            estado === 2 ? 'text-red-600 dark:text-red-400' :
            'text-gray-600 dark:text-gray-400'
          }`}>{item.label}</span>
        </div>
        {/* Toggle switch */}
        <div className="flex items-center gap-1.5 shrink-0">
          {colors.label && (
            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
              estado === 1 ? 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400' :
                            'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400'
            }`}>{colors.label}</span>
          )}
          <div className={`relative w-12 h-5 rounded-full transition-colors duration-200 ${colors.track}`}>
            <div className={`absolute top-0.5 w-4 h-4 rounded-full shadow transition-all duration-200 ${colors.thumb} ${colors.dot}`} />
          </div>
        </div>
      </button>
    );
  };

  // ── Estado de visibilidade da senha ──
  const [showSenha, setShowSenha] = useState(false);

  // ── Componente de Grade 3×3 para Padrão de Desbloqueio ──
  const PatternGrid = () => {
    const PTS = [
      {id:0,x:30,y:30},{id:1,x:90,y:30},{id:2,x:150,y:30},
      {id:3,x:30,y:90},{id:4,x:90,y:90},{id:5,x:150,y:90},
      {id:6,x:30,y:150},{id:7,x:90,y:150},{id:8,x:150,y:150},
    ];
    const pattern = formData.senha_padrao_grade || [];
    const togglePt = (id) => {
      const idx = pattern.indexOf(id);
      let np;
      if (idx !== -1) {
        if (idx === pattern.length - 1) np = pattern.slice(0, -1);
        else return;
      } else { np = [...pattern, id]; }
      set('senha_padrao_grade', np.length > 0 ? np : null);
    };
    return (
      <div className="flex flex-col items-start gap-2">
        <svg width="180" height="180" viewBox="0 0 180 180"
          className="bg-gray-900 rounded-2xl border border-gray-700 select-none cursor-pointer">
          {pattern.length > 1 && pattern.map((id, i) => {
            if (i === 0) return null;
            const a = PTS[pattern[i-1]], b = PTS[id];
            return <line key={`l${i}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#3b82f6" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />;
          })}
          {PTS.map(p => {
            const order = pattern.indexOf(p.id);
            const sel = order !== -1;
            const first = order === 0;
            return (
              <g key={p.id} onClick={() => togglePt(p.id)}>
                <circle cx={p.x} cy={p.y} r="18" fill="transparent" />
                <circle cx={p.x} cy={p.y} r={sel ? 10 : 7}
                  fill={sel ? '#3b82f6' : '#4b5563'}
                  stroke={sel ? '#93c5fd' : '#6b7280'}
                  strokeWidth={first ? 2.5 : 1.5} />
                {first && <circle cx={p.x} cy={p.y} r="14" fill="none" stroke="#3b82f6" strokeWidth="1.5" opacity="0.5" />}
                {sel && <text x={p.x} y={p.y+3.5} textAnchor="middle" fontSize="8" fontWeight="bold" fill="white">{order+1}</text>}
              </g>
            );
          })}
        </svg>
        <div className="flex items-center gap-2">
          {pattern.length > 0
            ? <><button type="button" onClick={() => set('senha_padrao_grade', null)} className="text-xs text-red-400 hover:text-red-600 transition-colors underline">Limpar padrão</button>
                <span className="text-xs text-blue-500 font-medium">{pattern.length} ponto{pattern.length>1?'s':''}</span></>
            : <span className="text-xs text-gray-500 italic">Toque nos pontos para desenhar o padrão</span>
          }
        </div>
      </div>
    );
  };

  return (
    <div className="bg-gray-50 dark:bg-gray-900 pb-8 p-5">
      <form onSubmit={handleSubmit}>
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-6">

          {/* TITULO + TIPO */}
          <div className="flex items-start justify-between mb-5">
            <div className="flex items-center gap-4">
              <div>
                <h1 className="text-xl font-bold text-gray-900 dark:text-white">
                  {isEditing ? (isOS?'Editar OS':'Editar Orcamento') : (isOS?'Nova Ordem de Servico':'Novo Orcamento')}
                </h1>
                <p className="text-sm text-gray-400 mt-0.5">Assistencia tecnica</p>
              </div>
              <div className="flex items-center gap-1 bg-gray-100 dark:bg-gray-700 rounded-xl p-1 ml-2">
                <button type="button" onClick={() => set('tipo','os')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${isOS?'bg-white dark:bg-gray-600 text-blue-600 dark:text-blue-400 shadow-sm':'text-gray-500 dark:text-gray-400 hover:text-gray-700'}`}>
                  <ClipboardList className="w-3.5 h-3.5" /> Ordem de Servico
                </button>
                <button type="button" onClick={() => set('tipo','orcamento')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${!isOS?'bg-white dark:bg-gray-600 text-orange-500 dark:text-orange-400 shadow-sm':'text-gray-500 dark:text-gray-400 hover:text-gray-700'}`}>
                  <FileText className="w-3.5 h-3.5" /> Orcamento
                </button>
              </div>
              <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${isOS?'bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400':'bg-orange-100 dark:bg-orange-900/40 text-orange-500 dark:text-orange-400'}`}>
                {isOS ? '🔧 O.S.' : '📋 Orcamento'}
              </span>
            </div>
            <button type="button" onClick={() => navigate('/app/service-orders')}
              className="flex items-center gap-2 border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 px-4 py-2 rounded-lg text-sm font-semibold transition-colors">
              <ArrowLeft className="w-4 h-4" /> Cancelar
            </button>
          </div>

          <div className={divider} style={{marginTop:'0'}} />

          {/* CLIENTE */}
          <div className={secTitle}><User className="w-4 h-4 text-blue-500" /> Cliente</div>
          <div className="grid grid-cols-12 gap-x-5 gap-y-4">
            <div className="col-span-4" ref={clientRef}>
              <label className={lbl}>Nome do cliente</label>
              {isConsumidor ? (
                <p className="text-sm text-gray-400 italic border-b border-gray-200 dark:border-gray-600 pb-2">Servico sem cliente identificado</p>
              ) : (
                <div className="relative">
                  <input type="text" id="clientSearch" placeholder="Pesquisar por nome ou telefone..."
                    value={clientSearch}
                    onChange={e=>{ setClientSearch(e.target.value); setShowClientDropdown(true); if(!e.target.value) set('cliente_id',''); }}
                    onFocus={()=>setShowClientDropdown(true)}
                    className="w-full border-b-2 border-blue-400 focus:border-blue-600 pb-2 text-sm bg-transparent text-gray-900 dark:text-white outline-none"/>
                  {showClientDropdown && filteredClients.length > 0 && (
                    <div className="absolute top-full left-0 right-0 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-xl z-50 max-h-48 overflow-y-auto mt-1">
                      {filteredClients.map(c=>(
                        <button key={c.id} type="button"
                          onClick={()=>{ set('cliente_id',c.id); setClientSearch(c.nome); setShowClientDropdown(false); }}
                          className="w-full text-left px-4 py-2.5 hover:bg-gray-50 dark:hover:bg-gray-700 border-b border-gray-50 last:border-0">
                          <p className="font-medium text-gray-900 dark:text-white text-sm">{c.nome}</p>
                          {c.telefone && <p className="text-xs text-gray-400">{c.telefone}</p>}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
              <div className="flex items-center gap-3 mt-2">
                <div onClick={()=>{ setIsConsumidor(!isConsumidor); setClientSearch(''); set('cliente_id',''); }}
                  className={`w-10 h-5 rounded-full relative cursor-pointer transition-colors ${isConsumidor?'bg-green-500':'bg-gray-200 dark:bg-gray-600'}`}>
                  <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${isConsumidor?'translate-x-5':'translate-x-0.5'}`}/>
                </div>
                <span className="text-xs text-gray-500">Consumidor final</span>
                <button type="button" onClick={()=>navigate('/app/clients/new')}
                  className="flex items-center gap-1 bg-blue-500 hover:bg-blue-600 text-white text-xs px-3 py-1.5 rounded-lg font-semibold">
                  <Plus className="w-3 h-3"/> Cadastrar cliente
                </button>
              </div>
            </div>
            <div className="col-span-3">
              <label className={lbl}>Tecnico / Responsavel</label>
              <select value={formData.funcionario_id} onChange={e=>set('funcionario_id',e.target.value)} className={sel}>
                <option value="">Selecione o tecnico...</option>
                {employees.map(e=><option key={e.id} value={e.id}>{e.nome}</option>)}
              </select>
            </div>
            <div className="col-span-2">
              <label className={lbl}>Data de entrada</label>
              <p className="text-sm text-gray-700 dark:text-gray-300 border-b border-gray-200 dark:border-gray-600 pb-2 font-medium">{formatarData(today)}</p>
            </div>
            <div className="col-span-3">
              <label className={lbl}>Categoria</label>
              <select value={formData.categoria} onChange={e=>set('categoria',e.target.value)} className={sel}>
                <option value="">Selecione...</option>{CATEGORIAS.map(c=><option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>

          <div className={divider}/>

          {/* APARELHO */}
          <div className={secTitle}><Smartphone className="w-4 h-4 text-blue-500"/> Aparelho</div>
          <div className="grid grid-cols-12 gap-x-5 gap-y-4">
            <div className="col-span-2">
              <label className={lbl}>Marca</label>
              <select value={formData.marca} onChange={e=>setFormData(p=>({...p,marca:e.target.value,modelo:''}))} className={sel}>
                <option value="">Selecione...</option>{Object.keys(BRANDS).map(b=><option key={b} value={b}>{b}</option>)}
              </select>
            </div>
            <div className="col-span-3" ref={modeloRef}>
              <label className={lbl}>Modelo</label>
              <div className="relative">
                <input
                  type="text"
                  name="device"
                  placeholder="Digite ou selecione o modelo..."
                  value={formData.modelo}
                  onChange={e => { set('modelo', e.target.value); setShowModeloSug(true); }}
                  onFocus={() => setShowModeloSug(true)}
                  className={inp}
                  autoComplete="off"
                />
                {formData.modelo && (
                  <button type="button" onClick={() => { set('modelo', ''); setShowModeloSug(false); }}
                    className="absolute right-1 top-1/2 -translate-y-1/2 text-gray-300 hover:text-gray-500 transition-colors">
                    <XIcon className="w-3 h-3"/>
                  </button>
                )}
                {showModeloSug && (() => {
                  const pool = formData.marca && BRANDS[formData.marca]?.length > 0
                    ? BRANDS[formData.marca]
                    : Object.values(BRANDS).flat();
                  const sugs = formData.modelo
                    ? pool.filter(m => m.toLowerCase().includes(formData.modelo.toLowerCase()))
                    : pool.slice(0, 10);
                  if (!sugs.length) return null;
                  return (
                    <div className="absolute z-30 top-full left-0 right-0 mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-xl shadow-xl max-h-52 overflow-y-auto">
                      {sugs.map(m => (
                        <button key={m} type="button"
                          onMouseDown={() => { set('modelo', m); setShowModeloSug(false); }}
                          className={`w-full text-left px-3 py-2 text-sm hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors ${
                            formData.modelo === m ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 font-medium' : 'text-gray-700 dark:text-gray-300'
                          }`}>
                          {m}
                        </button>
                      ))}
                    </div>
                  );
                })()}
              </div>
            </div>
            <div className="col-span-2">
              <label className={lbl}>IMEI 1</label>
              <input type="text" placeholder="IMEI principal" value={formData.imei} onChange={e=>set('imei',e.target.value)} className={inp}/>
            </div>
            <div className="col-span-2">
              <label className={lbl}>IMEI 2</label>
              <input type="text" placeholder="IMEI secundario" value={formData.imei2} onChange={e=>set('imei2',e.target.value)} className={inp}/>
            </div>
            <div className="col-span-1">
              <label className={lbl}>Cor</label>
              <select value={formData.cor} onChange={e=>set('cor',e.target.value)} className={sel}>
                <option value="">...</option>{COLOR_OPTIONS.map(c=><option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="col-span-6">
              <label className={lbl}>Problema informado pelo cliente</label>
              <input type="text" placeholder="Ex: tela quebrada, bateria ruim..." value={formData.defeito_relatado} onChange={e=>set('defeito_relatado',e.target.value)} className={inp}/>
            </div>
            <div className="col-span-6">
              <label className={lbl}>Descricao dos servicos</label>
              <input type="text" placeholder="Servicos que serao realizados..." value={formData.observacoes} onChange={e=>set('observacoes',e.target.value)} className={inp}/>
            </div>
          </div>{/* fim grid col-span aparelho */}

          <div className={divider}/>

          {/* Tags */}
          <div>
            <div className={secTitle}><Tag className="w-4 h-4 text-blue-500"/> Etiquetas da OS</div>
            <div className="flex flex-wrap gap-2">
              {TAGS_CONFIG.map(tag => {
                const ativo = formData.tags.includes(tag.id);
                return (
                  <button key={tag.id} type="button" onClick={() => toggleTag(tag.id)}
                    className={`px-3 py-1.5 rounded-full border text-xs font-semibold transition-all ${
                      ativo ? tag.cls + ' shadow-sm scale-105' : 'border-gray-200 dark:border-gray-700 text-gray-400 dark:text-gray-500 hover:border-gray-400'
                    }`}>
                    {tag.label}
                  </button>
                );
              })}
            </div>
            {formData.tags.length > 0 && (
              <p className="text-xs text-gray-400 mt-2">{formData.tags.length} etiqueta(s) selecionada(s)</p>
            )}
          </div>

          <div className={divider}/>

          {/* SENHA DO DISPOSITIVO */}
          <div className="mb-5">
            {/* Honeypot: impede autofill do Chrome nos campos de senha abaixo */}
            <input type="text" name="fake-username" style={{display:'none'}} autoComplete="username" readOnly/>
            <input type="password" name="fake-password" style={{display:'none'}} autoComplete="current-password" readOnly/>
            <div className={secTitle}><Lock className="w-4 h-4 text-blue-500"/> Senha do Dispositivo</div>
            <div className="grid grid-cols-12 gap-x-8">
              {/* Campos de texto */}
              <div className="col-span-7 space-y-4">
                <div>
                  <label className={lbl}>PIN / Senha de desbloqueio</label>
                  <div className="relative flex items-center">
                    <input
                      type={showSenha ? 'text' : 'password'}
                      value={formData.senha_dispositivo}
                      onChange={e => set('senha_dispositivo', e.target.value)}
                      placeholder="PIN numérico ou senha alfanumérica"
                      className={inp + ' pr-8'}
                      autoComplete="new-password"
                      data-lpignore="true"
                      data-form-type="other"
                    />
                    <button type="button" onClick={() => setShowSenha(v => !v)}
                      className="absolute right-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors">
                      {showSenha ? <EyeOff className="w-4 h-4"/> : <Eye className="w-4 h-4"/>}
                    </button>
                  </div>
                </div>
                <div>
                  <label className={lbl}>iCloud / Google Account</label>
                  <input
                    type="text"
                    value={formData.senha_conta_online}
                    onChange={e => set('senha_conta_online', e.target.value)}
                    placeholder="Email + senha da conta online (opcional)"
                    className={inp}
                  />
                </div>
              </div>
              {/* Grade de padrão */}
              <div className="col-span-5">
                <label className={lbl + ' mb-2'}>Padrão de desbloqueio</label>
                <PatternGrid />
              </div>
            </div>
          </div>

          <div className={divider}/>

          {/* CHECKLIST VISUAL + VALIDADE */}
          <div className="grid grid-cols-12 gap-x-8">
            <div className="col-span-8">
              <div className={secTitle}><CheckSquare className="w-4 h-4 text-blue-500"/> Check-list de Entrada</div>

              {/* Legenda */}
              <div className="flex items-center gap-4 mb-3 text-xs text-gray-400">
                <span className="flex items-center gap-1"><span className="inline-block w-3 h-3 rounded bg-gray-300 dark:bg-gray-600"></span> Não testado</span>
                <span className="flex items-center gap-1"><span className="inline-block w-3 h-3 rounded bg-green-500"></span> OK</span>
                <span className="flex items-center gap-1"><span className="inline-block w-3 h-3 rounded bg-red-500"></span> Defeito</span>
                <span className="text-gray-300 dark:text-gray-600 ml-1">— Clique para alternar</span>
              </div>

              <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Funcional</p>
              <div className="grid grid-cols-2 mb-3 border border-gray-100 dark:border-gray-700 rounded-xl overflow-hidden divide-y divide-gray-100 dark:divide-gray-700">
                {CHECKLIST_ITEMS.filter(i => i.grupo === 'Funcional').map(item => <CheckCard key={item.id} item={item}/>)}
              </div>

              <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Condição Física</p>
              <div className="grid grid-cols-2 mb-3 border border-gray-100 dark:border-gray-700 rounded-xl overflow-hidden divide-y divide-gray-100 dark:divide-gray-700">
                {CHECKLIST_ITEMS.filter(i => i.grupo === 'Físico').map(item => <CheckCard key={item.id} item={item}/>)}
              </div>

              <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Atenção</p>
              <div className="grid grid-cols-2 mb-3 border border-gray-100 dark:border-gray-700 rounded-xl overflow-hidden divide-y divide-gray-100 dark:divide-gray-700">
                {CHECKLIST_ITEMS.filter(i => i.grupo === 'Especial').map(item => <CheckCard key={item.id} item={item}/>)}
              </div>

              {Object.values(formData.checklistEstados || {}).some(v => v === 2) && (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-3 mb-3">
                  <p className="text-xs font-bold text-red-600 dark:text-red-400 mb-1.5">⚠️ Avarias identificadas:</p>
                  <div className="flex flex-wrap gap-1.5">
                    {CHECKLIST_ITEMS.filter(i => (formData.checklistEstados?.[i.id] || 0) === 2).map(i => (
                      <span key={i.id} className="text-xs bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-400 px-2 py-0.5 rounded-full font-medium">
                        {i.emoji} {i.label}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <input type="text" placeholder="Observações gerais do check-in..."
                value={formData.anotacoes_checkin} onChange={e=>set('anotacoes_checkin',e.target.value)}
                className="w-full border-b border-gray-200 dark:border-gray-600 pb-2 text-sm bg-transparent text-gray-500 dark:text-gray-400 outline-none focus:border-blue-500 placeholder-gray-400"/>

              {/* UPLOAD DE FOTOS */}
              <div className="mt-5">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Camera className="w-3.5 h-3.5"/> Fotos do Aparelho
                  </p>
                  <label className="flex items-center gap-1.5 cursor-pointer bg-blue-50 dark:bg-blue-900/20 hover:bg-blue-100 dark:hover:bg-blue-900/40 text-blue-600 dark:text-blue-400 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors">
                    <Camera className="w-3.5 h-3.5"/> Adicionar Foto
                    <input type="file" accept="image/*" multiple className="sr-only" onChange={handleFotoUpload}/>
                  </label>
                </div>
                {formData.fotos.length === 0 ? (
                  <label className="flex flex-col items-center justify-center border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-xl py-6 cursor-pointer hover:border-blue-400 hover:bg-blue-50/50 dark:hover:bg-blue-900/10 transition-colors">
                    <Camera className="w-8 h-8 text-gray-300 dark:text-gray-600 mb-2"/>
                    <p className="text-xs text-gray-400">Clique para adicionar fotos do aparelho</p>
                    <p className="text-xs text-gray-300 dark:text-gray-600 mt-0.5">Documenta avarias e estado de entrada</p>
                    <input type="file" accept="image/*" multiple className="sr-only" onChange={handleFotoUpload}/>
                  </label>
                ) : (
                  <div className="grid grid-cols-4 gap-2">
                    {formData.fotos.map((foto, idx) => (
                      <div key={idx} className="relative group rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700" style={{paddingTop:'75%'}}>
                        <img src={foto.url} alt={foto.name} className="absolute inset-0 w-full h-full object-cover"/>
                        <button type="button" onClick={() => removeFoto(idx)}
                          className="absolute top-1 right-1 w-5 h-5 bg-red-500 hover:bg-red-600 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <XIcon className="w-3 h-3"/>
                        </button>
                      </div>
                    ))}
                    <label className="flex flex-col items-center justify-center border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-lg cursor-pointer hover:border-blue-400 transition-colors" style={{minHeight:'80px'}}>
                      <Plus className="w-5 h-5 text-gray-300 dark:text-gray-600"/>
                      <span className="text-xs text-gray-300 mt-1">+</span>
                      <input type="file" accept="image/*" multiple className="sr-only" onChange={handleFotoUpload}/>
                    </label>
                  </div>
                )}
              </div>
            </div>

            <div className="col-span-1 flex justify-center pt-8">
              <div className="w-px bg-gray-100 dark:bg-gray-700 h-full"/>
            </div>

            {/* VALIDADE (so para orcamento) + SALVAR */}
            <div className="col-span-3 flex flex-col justify-between">
              <div>
                {!isOS && (
                  <div className="mb-6">
                    <label className={lbl+' mb-2'}>Validade do orcamento</label>
                    <div className="flex flex-wrap gap-2 mb-3">
                      {VALIDADE_OPCOES.map(op=>(
                        <button key={op.label} type="button" onClick={()=>handleSetValidade(op)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${validadePreset===op.label?'bg-orange-500 border-orange-500 text-white':'bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:border-orange-400 hover:text-orange-500'}`}>
                          {op.label}
                        </button>
                      ))}
                      <label className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${validadePreset==='custom'?'bg-orange-500 border-orange-500 text-white':'bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:border-orange-400 hover:text-orange-500'}`}>
                        <Calendar className="w-3.5 h-3.5"/>
                        <span>Data</span>
                        <input type="date" value={formData.validade_orcamento}
                          onChange={e=>{setValidadePreset('custom');set('validade_orcamento',e.target.value);}}
                          className="sr-only"/>
                      </label>
                    </div>
                    {formData.validade_orcamento && (
                      <p className="text-sm text-gray-600 dark:text-gray-300 flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-orange-400"/>
                        Valido ate: <span className="font-semibold">{formatarData(formData.validade_orcamento)}</span>
                      </p>
                    )}
                  </div>
                )}
                {isOS && (
                  <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl">
                    <p className="text-xs text-blue-500 font-semibold mb-1">Ordem de Servico</p>
                    <p className="text-xs text-blue-400">Apos salvar voce podera adicionar pecas e servicos realizados na proxima tela.</p>
                  </div>
                )}
              </div>
              <div className="flex justify-end">
                <button type="submit" disabled={loading}
                  className={`text-white px-8 py-3 rounded-xl font-bold text-sm transition-colors flex items-center gap-2 shadow-md ${isOS?'bg-teal-500 hover:bg-teal-600 disabled:bg-teal-300':'bg-orange-500 hover:bg-orange-600 disabled:bg-orange-300'}`}>
                  {loading ? 'Salvando...' : <><Save className="w-4 h-4"/> {isOS ? 'SALVAR O.S.' : 'SALVAR ORCAMENTO'}</>}
                </button>
              </div>
            </div>
          </div>

        </div>
      </form>

      {/* MODAL POS-SALVAR: Imprimir? */}
      {showPrintModal && savedOrder && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-sm">
            <div className="p-6">
              <div className={`w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4 ${isOS?'bg-blue-100 dark:bg-blue-900/40':'bg-orange-100 dark:bg-orange-900/40'}`}>
                {isOS ? <ClipboardList className={`w-7 h-7 ${isOS?'text-blue-500':'text-orange-500'}`}/> : <FileText className="w-7 h-7 text-orange-500"/>}
              </div>
              <h3 className="text-center font-bold text-gray-900 dark:text-white text-lg mb-1">
                {isOS ? 'O.S. criada!' : 'Orcamento criado!'}
              </h3>
              <p className="text-center text-sm text-gray-500 mb-1">{savedOrder.numero_os}</p>
              {savedOrder.cliente_nome && <p className="text-center text-xs text-gray-400 mb-5">{savedOrder.cliente_nome}</p>}
              <p className="text-center text-sm text-gray-600 dark:text-gray-300 mb-6">
                Deseja imprimir a folha de entrada?
              </p>
              <div className="flex gap-3">
                <button onClick={()=>handleModalClose(false)}
                  className="flex-1 border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 py-2.5 rounded-xl font-semibold text-sm hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                  Agora nao
                </button>
                <button onClick={()=>handleModalClose(true)}
                  className={`flex-1 text-white py-2.5 rounded-xl font-semibold text-sm transition-colors flex items-center justify-center gap-2 ${isOS?'bg-blue-500 hover:bg-blue-600':'bg-orange-500 hover:bg-orange-600'}`}>
                  <Printer className="w-4 h-4"/> Imprimir
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ServiceOrderForm;
