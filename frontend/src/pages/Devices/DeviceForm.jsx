import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Save, X, Smartphone, Search, Image } from 'lucide-react';
import api from '../../services/api';
import { toast } from 'react-toastify';

const TIPOS        = ['CELULAR', 'NOTEBOOK', 'TABLET', 'SMARTWATCH', 'COMPUTADOR'];
const CONDICOES    = ['NOVO', 'SEMINOVO'];
const CORES        = ['PRETO', 'BRANCO', 'AZUL', 'VERMELHO', 'VERDE', 'AMARELO', 'ROSA', 'ROXO', 'CINZA', 'PRATA', 'DOURADO', 'LARANJA', 'VINHO', 'OUTRA'];
const RAMS         = ['1 GB', '2 GB', '3 GB', '4 GB', '6 GB', '8 GB', '12 GB', '16 GB', '32 GB', '64 GB'];
const ARMAZENAMENTOS = ['16 GB', '32 GB', '64 GB', '128 GB', '256 GB', '512 GB', '1 TB', '2 TB'];

const MARCAS_MODELOS = {
  APPLE: ['iPhone 6', 'iPhone 6S', 'iPhone 7', 'iPhone 7 Plus', 'iPhone 8', 'iPhone 8 Plus', 'iPhone X', 'iPhone XR', 'iPhone XS', 'iPhone XS Max', 'iPhone 11', 'iPhone 11 Pro', 'iPhone 11 Pro Max', 'iPhone 12', 'iPhone 12 Mini', 'iPhone 12 Pro', 'iPhone 12 Pro Max', 'iPhone 13', 'iPhone 13 Mini', 'iPhone 13 Pro', 'iPhone 13 Pro Max', 'iPhone 14', 'iPhone 14 Plus', 'iPhone 14 Pro', 'iPhone 14 Pro Max', 'iPhone 15', 'iPhone 15 Plus', 'iPhone 15 Pro', 'iPhone 15 Pro Max', 'iPad', 'iPad Air', 'iPad Mini', 'iPad Pro', 'MacBook Air', 'MacBook Pro', 'Apple Watch'],
  SAMSUNG: ['Galaxy A03', 'Galaxy A03S', 'Galaxy A04', 'Galaxy A05', 'Galaxy A10', 'Galaxy A10S', 'Galaxy A11', 'Galaxy A12', 'Galaxy A13', 'Galaxy A14', 'Galaxy A20', 'Galaxy A21S', 'Galaxy A22', 'Galaxy A23', 'Galaxy A24', 'Galaxy A30', 'Galaxy A31', 'Galaxy A32', 'Galaxy A33', 'Galaxy A34', 'Galaxy A50', 'Galaxy A51', 'Galaxy A52', 'Galaxy A52S', 'Galaxy A53', 'Galaxy A54', 'Galaxy A70', 'Galaxy A71', 'Galaxy A72', 'Galaxy A73', 'Galaxy S21', 'Galaxy S21 Plus', 'Galaxy S21 Ultra', 'Galaxy S22', 'Galaxy S22 Plus', 'Galaxy S22 Ultra', 'Galaxy S23', 'Galaxy S23 Plus', 'Galaxy S23 Ultra', 'Galaxy S24', 'Galaxy S24 Plus', 'Galaxy S24 Ultra', 'Galaxy Note 10', 'Galaxy Note 20'],
  MOTOROLA: ['Moto C', 'Moto C Plus', 'Moto E5', 'Moto E6', 'Moto E6i', 'Moto E7', 'Moto E7 Plus', 'Moto E7 Power', 'Moto E20', 'Moto E22', 'Moto E32', 'Moto E40', 'Moto G4', 'Moto G5', 'Moto G6', 'Moto G7', 'Moto G7 Play', 'Moto G7 Power', 'Moto G8', 'Moto G8 Plus', 'Moto G8 Power', 'Moto G9', 'Moto G9 Play', 'Moto G9 Plus', 'Moto G9 Power', 'Moto G10', 'Moto G20', 'Moto G22', 'Moto G30', 'Moto G31', 'Moto G32', 'Moto G42', 'Moto G51', 'Moto G52', 'Moto G53', 'Moto G54', 'Moto G60', 'Moto G62', 'Moto G72', 'Moto G73', 'Moto G84', 'Edge 20', 'Edge 30', 'Edge 40'],
  XIAOMI: ['Redmi 9', 'Redmi 9A', 'Redmi 9C', 'Redmi 9T', 'Redmi 10', 'Redmi 10C', 'Redmi 12', 'Redmi 12C', 'Redmi Note 9', 'Redmi Note 9S', 'Redmi Note 9 Pro', 'Redmi Note 10', 'Redmi Note 10S', 'Redmi Note 10 Pro', 'Redmi Note 11', 'Redmi Note 11S', 'Redmi Note 11 Pro', 'Redmi Note 12', 'Redmi Note 12S', 'Redmi Note 12 Pro', 'Redmi Note 13', 'Poco X3', 'Poco X4', 'Poco X5', 'Poco M4', 'Poco M5'],
  LG: ['K22', 'K41S', 'K51S', 'K52', 'K61', 'K62', 'Q60', 'Velvet', 'Wing'],
  ASUS: ['ZenFone 5', 'ZenFone 6', 'ZenFone 7', 'ZenFone 8', 'ROG Phone 5', 'ROG Phone 6', 'ROG Phone 7'],
  REALME: ['Realme 5', 'Realme 6', 'Realme 7', 'Realme 8', 'Realme 9', 'Realme 10', 'Realme C11', 'Realme C21', 'Realme C31', 'Realme C35'],
  HUAWEI: ['P20', 'P30', 'P40', 'P50', 'Mate 20', 'Mate 30', 'Nova 5T', 'Nova 7', 'Y6', 'Y7', 'Y9'],
  POSITIVO: ['Twist 4', 'Twist 5', 'Twist 6', 'S520', 'S560'],
  MULTILASER: ['MS50G', 'MS60X', 'MS70', 'F Pro', 'G Max'],
  ALCATEL: ['1S', '3L', '1V'],
  OUTRA: ['Outro modelo'],
};
const MARCAS = Object.keys(MARCAS_MODELOS).sort();

const DeviceForm = () => {
  const navigate  = useNavigate();
  const { id }    = useParams();
  const isEditing = Boolean(id);

  const [loading,         setLoading]         = useState(false);
  const [loadingData,     setLoadingData]      = useState(isEditing);
  const [suppliers,       setSuppliers]        = useState([]);
  const [supplierSearch,  setSupplierSearch]   = useState('');
  const [showSupplierList,setShowSupplierList] = useState(false);
  const [modelSearch,     setModelSearch]      = useState('');
  const [showModelList,   setShowModelList]    = useState(false);
  const [imagePreview,    setImagePreview]     = useState(null);
  const [imageFile,       setImageFile]        = useState(null);
  const [existingImage,   setExistingImage]    = useState(null);
  const [uploadingImage,  setUploadingImage]   = useState(false);

  const [form, setForm] = useState({
    data_entrada: new Date().toISOString().split('T')[0],
    fornecedor_id: '', tipo: '', condicao: '', marca: '', modelo: '',
    cor: '', ram: '', armazenamento: '', imei: '', numero_serie: '',
    saude_bateria: '', reparado: 'NAO', custo_reparo: '',
    obs_condicoes: '', obs_reparos: '',
  });
  const [precoCompraDigits,  setPrecoCompraDigits]  = useState('0');
  const [precoVendaDigits,   setPrecoVendaDigits]   = useState('0');
  const [custoReparoDigits,  setCustoReparoDigits]  = useState('0');

  const fmt   = (d) => (parseFloat(d || 0) / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 });
  const toNum = (d) => parseFloat(d || 0) / 100;
  const set   = (f, v) => setForm(p => ({ ...p, [f]: v }));

  // Carregar fornecedores e dados se estiver editando
  useEffect(() => {
    api.get('/suppliers').then(r => setSuppliers(r.data.fornecedores || r.data || [])).catch(() => {});
    if (isEditing) fetchDevice();
  }, [id]);

  const fetchDevice = async () => {
    try {
      setLoadingData(true);
      const r    = await api.get(`/devices/${id}`);
      const d    = r.data;
      setForm({
        data_entrada:   d.data_entrada?.split('T')[0] || new Date().toISOString().split('T')[0],
        fornecedor_id:  d.fornecedor_id || '',
        tipo:           d.tipo || '',
        condicao:       d.condicao || '',
        marca:          d.marca || '',
        modelo:         d.modelo || '',
        cor:            d.cor || '',
        ram:            d.ram || '',
        armazenamento:  d.armazenamento || '',
        imei:           d.imei || '',
        numero_serie:   d.numero_serie || '',
        saude_bateria:  d.saude_bateria ? String(d.saude_bateria) : '',
        reparado:       d.reparado || 'NAO',
        custo_reparo:   d.custo_reparo || '',
        obs_condicoes:  d.obs_condicoes || '',
        obs_reparos:    d.obs_reparos || '',
      });
      setModelSearch(d.modelo || '');
      setSupplierSearch(d.fornecedor_nome || '');
      setPrecoCompraDigits(String(Math.round(parseFloat(d.preco_compra || 0) * 100)));
      setPrecoVendaDigits(String(Math.round(parseFloat(d.preco_venda || 0) * 100)));
      setCustoReparoDigits(String(Math.round(parseFloat(d.custo_reparo || 0) * 100)));
      if (d.imagem_url) setExistingImage(d.imagem_url);
    } catch (err) {
      console.error('Erro ao carregar aparelho:', err);
      toast.error('Erro ao carregar dados do aparelho');
      navigate('/app/devices');
    } finally { setLoadingData(false); }
  };

  const filteredSuppliers = useMemo(() =>
    suppliers.filter(s => !supplierSearch || s.nome?.toLowerCase().includes(supplierSearch.toLowerCase())),
    [suppliers, supplierSearch]);

  const modelosFiltrados = useMemo(() => {
    const all = form.marca ? (MARCAS_MODELOS[form.marca] || []) : [];
    return modelSearch ? all.filter(m => m.toLowerCase().includes(modelSearch.toLowerCase())) : all;
  }, [form.marca, modelSearch]);

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) { toast.error('Máx 10MB'); return; }
    setImageFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setImagePreview(reader.result);
    reader.readAsDataURL(file);
  };

  const uploadImage = async () => {
    if (!imageFile) return existingImage || null;
    setUploadingImage(true);
    try {
      const fd = new FormData();
      fd.append('image', imageFile);
      const r = await api.post('/upload/product-image', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      return r.data.url;
    } catch { toast.error('Erro ao enviar foto'); return existingImage || null; }
    finally { setUploadingImage(false); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const imagem_url = await uploadImage();
      const payload = {
        ...form,
        preco_compra:  toNum(precoCompraDigits),
        preco_venda:   toNum(precoVendaDigits),
        custo_reparo:  form.reparado === 'SIM' ? toNum(custoReparoDigits) : 0,
        saude_bateria: form.saude_bateria ? parseInt(form.saude_bateria) : null,
        fornecedor_id: form.fornecedor_id || null,
        imagem_url,
      };

      if (isEditing) {
        await api.put(`/devices/${id}`, payload);
        toast.success('Aparelho atualizado!');
      } else {
        await api.post('/devices', payload);
        toast.success('Aparelho cadastrado!');
      }
      navigate('/app/devices');
    } catch (err) { toast.error(err.response?.data?.error || 'Erro ao salvar'); }
    finally { setLoading(false); }
  };

  const previewSrc = imagePreview || existingImage;

  if (loadingData) return (
    <div className="flex items-center justify-center h-96">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-500"/>
    </div>
  );

  return (
    <div className="flex flex-col overflow-hidden" style={{ height: 'calc(100vh - 80px)' }}>
      {/* Header */}
      <div className="flex justify-between items-center mb-3 flex-shrink-0">
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <Smartphone className="w-5 h-5 text-teal-500"/>
            {isEditing ? `Editar Aparelho #${id}` : 'Lançar Aparelho no Estoque'}
          </h1>
          <p className="text-xs text-gray-400">
            {isEditing ? 'Atualize as informações do aparelho' : 'Exclusivo para aparelhos — não use para acessórios'}
          </p>
        </div>
        <button type="button" onClick={() => navigate('/app/devices')}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-50 text-sm">
          <X className="w-4 h-4"/>Cancelar
        </button>
      </div>

      <form onSubmit={handleSubmit} className="flex-1 overflow-hidden">
        <div className="card p-4 h-full flex flex-col gap-3">

          {/* Linha 1: Data + Fornecedor + Foto */}
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2 grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Data de Entrada *</label>
                <input type="date" required value={form.data_entrada}
                  onChange={e => set('data_entrada', e.target.value)} className="input-field text-sm"/>
              </div>
              <div className="relative">
                <label className="block text-xs font-medium text-gray-600 mb-1">De quem está comprando?</label>
                <input type="text" placeholder="Buscar fornecedor..." value={supplierSearch}
                  onChange={e => { setSupplierSearch(e.target.value); setShowSupplierList(true); set('fornecedor_id', ''); }}
                  onFocus={() => setShowSupplierList(true)}
                  onBlur={() => setTimeout(() => setShowSupplierList(false), 200)}
                  className="input-field text-sm"/>
                {showSupplierList && filteredSuppliers.length > 0 && (
                  <div className="absolute z-20 top-full left-0 right-0 bg-white dark:bg-gray-800 border border-gray-200 rounded-lg shadow-lg max-h-32 overflow-y-auto">
                    {filteredSuppliers.map(s => (
                      <div key={s.id} className="px-3 py-1.5 text-sm cursor-pointer hover:bg-teal-50 dark:hover:bg-gray-700"
                        onMouseDown={() => { set('fornecedor_id', s.id); setSupplierSearch(s.nome); setShowSupplierList(false); }}>
                        {s.nome}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
            {/* Foto */}
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Foto do Aparelho</label>
              {previewSrc ? (
                <div className="relative h-16">
                  <img src={previewSrc} alt="Preview" className="w-full h-full object-cover rounded-lg border"/>
                  <button type="button" onClick={() => { setImageFile(null); setImagePreview(null); setExistingImage(null); }}
                    className="absolute top-0.5 right-0.5 bg-red-500 text-white p-0.5 rounded-full">
                    <X className="w-3 h-3"/>
                  </button>
                </div>
              ) : (
                <label className="border-2 border-dashed border-gray-300 rounded-lg hover:border-teal-400 cursor-pointer flex items-center justify-center gap-2 h-16 text-gray-400 hover:text-teal-500 transition-colors">
                  <Image className="w-5 h-5"/>
                  <span className="text-xs">Clique para selecionar</span>
                  <input type="file" accept="image/jpeg,image/jpg,image/png,image/webp" onChange={handleImageChange} className="hidden"/>
                </label>
              )}
            </div>
          </div>

          {/* Linha 2: Tipo + Condição + Marca + Modelo */}
          <div className="grid grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Tipo *</label>
              <select required value={form.tipo} onChange={e => set('tipo', e.target.value)} className="input-field text-sm">
                <option value="">Selecione</option>
                {TIPOS.map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Condição *</label>
              <select required value={form.condicao} onChange={e => set('condicao', e.target.value)} className="input-field text-sm">
                <option value="">Selecione</option>
                {CONDICOES.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Marca</label>
              <select value={form.marca} onChange={e => { set('marca', e.target.value); set('modelo', ''); setModelSearch(''); }} className="input-field text-sm">
                <option value="">Selecione</option>
                {MARCAS.map(m => <option key={m}>{m}</option>)}
              </select>
            </div>
            <div className="relative">
              <label className="block text-xs font-medium text-gray-600 mb-1">Modelo</label>
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-gray-400 pointer-events-none"/>
                <input type="text" placeholder={form.marca ? 'Buscar...' : 'Selecione marca'}
                  disabled={!form.marca}
                  value={form.modelo || modelSearch}
                  onChange={e => { setModelSearch(e.target.value); set('modelo', e.target.value); setShowModelList(true); }}
                  onFocus={() => setShowModelList(true)}
                  onBlur={() => setTimeout(() => setShowModelList(false), 200)}
                  className="input-field text-sm pl-7 disabled:opacity-50"/>
              </div>
              {form.marca && showModelList && modelosFiltrados.length > 0 && (
                <div className="absolute z-20 top-full left-0 right-0 bg-white dark:bg-gray-800 border border-gray-200 rounded-lg shadow-lg max-h-36 overflow-y-auto">
                  {modelosFiltrados.map(m => (
                    <div key={m} className="px-3 py-1.5 text-sm cursor-pointer hover:bg-teal-50 dark:hover:bg-gray-700"
                      onMouseDown={() => { set('modelo', m); setModelSearch(m); setShowModelList(false); }}>{m}</div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Linha 3: Cor + RAM + Armazenamento + IMEI + Série + Bateria */}
          <div className="grid grid-cols-6 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Cor</label>
              <select value={form.cor} onChange={e => set('cor', e.target.value)} className="input-field text-sm">
                <option value="">Selecione</option>
                {CORES.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">RAM</label>
              <select value={form.ram} onChange={e => set('ram', e.target.value)} className="input-field text-sm">
                <option value="">Selecione</option>
                {RAMS.map(r => <option key={r}>{r}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Armazenamento</label>
              <select value={form.armazenamento} onChange={e => set('armazenamento', e.target.value)} className="input-field text-sm">
                <option value="">Selecione</option>
                {ARMAZENAMENTOS.map(a => <option key={a}>{a}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">IMEI</label>
              <input type="text" placeholder="352099001761481" maxLength={20}
                value={form.imei} onChange={e => set('imei', e.target.value)} className="input-field text-sm"/>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Nº de Série</label>
              <input type="text" placeholder="C02XG3JHJGH6"
                value={form.numero_serie} onChange={e => set('numero_serie', e.target.value)} className="input-field text-sm"/>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Bateria (%)</label>
              <input type="number" min="1" max="100" placeholder="1-100"
                value={form.saude_bateria} onChange={e => set('saude_bateria', e.target.value)} className="input-field text-sm"/>
            </div>
          </div>

          {/* Linha 4: Compra + Venda + Reparado + Custo Reparo */}
          <div className="grid grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Preço de Compra *</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">R$</span>
                <input required type="text" value={fmt(precoCompraDigits)}
                  onChange={e => { const d = e.target.value.replace(/\D/g, ''); setPrecoCompraDigits(d || '0'); }}
                  className="input-field text-sm pl-8"/>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Preço de Venda *</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">R$</span>
                <input required type="text" value={fmt(precoVendaDigits)}
                  onChange={e => { const d = e.target.value.replace(/\D/g, ''); setPrecoVendaDigits(d || '0'); }}
                  className="input-field text-sm pl-8"/>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Reparado?</label>
              <select value={form.reparado} onChange={e => set('reparado', e.target.value)} className="input-field text-sm">
                <option value="NAO">NÃO</option>
                <option value="SIM">SIM</option>
              </select>
            </div>
            {form.reparado === 'SIM' && (
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Custo do Reparo</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">R$</span>
                  <input type="text" value={fmt(custoReparoDigits)}
                    onChange={e => { const d = e.target.value.replace(/\D/g, ''); setCustoReparoDigits(d || '0'); }}
                    className="input-field text-sm pl-8"/>
                </div>
              </div>
            )}
          </div>

          {/* Linha 5: Observações + Botão */}
          <div className="flex gap-3 items-end">
            <div className="flex-1">
              <label className="block text-xs font-medium text-gray-600 mb-1">Condições do Aparelho</label>
              <textarea rows={2} placeholder="Ex: Riscos leves na tela..."
                value={form.obs_condicoes} onChange={e => set('obs_condicoes', e.target.value)}
                className="input-field text-sm resize-none w-full"/>
            </div>
            {form.reparado === 'SIM' && (
              <div className="flex-1">
                <label className="block text-xs font-medium text-gray-600 mb-1">Reparos Realizados</label>
                <textarea rows={2} placeholder="Ex: Tela substituída..."
                  value={form.obs_reparos} onChange={e => set('obs_reparos', e.target.value)}
                  className="input-field text-sm resize-none w-full"/>
              </div>
            )}
            <button type="submit" disabled={loading || uploadingImage}
              className="btn-primary flex items-center gap-2 disabled:opacity-50 px-6 py-2.5 whitespace-nowrap">
              {loading || uploadingImage
                ? <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"/>
                : <><Save className="w-4 h-4"/>{isEditing ? 'Salvar Alterações' : 'Salvar Aparelho'}</>
              }
            </button>
          </div>

        </div>
      </form>
    </div>
  );
};

export default DeviceForm;
