import { useState, useEffect, useRef } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { Save, X, Upload, Image, Loader2, RefreshCw, TrendingUp, Package, Wrench, Search, CheckCircle2, AlertCircle } from "lucide-react";
import api from "../../services/api";
import { toast } from "react-toastify";

const StockForm = ({ defaultTipo = 'produto' }) => {
  const { id }    = useParams();
  const isEditing = Boolean(id);
  const navigate  = useNavigate();
  const location  = useLocation();

  // Lê ?tipo=peca da URL para pré-selecionar tipo ao criar nova peça
  const tipoFromQuery = new URLSearchParams(location.search).get('tipo') || defaultTipo;
  const [tipo, setTipo]  = useState(tipoFromQuery);
  const [formData, setFormData] = useState({
    produto: "", descricao: "", quantidade: "", preco_unitario: "", preco_venda: "",
    codigo_barras: "", categoria_id: "", estoque_minimo: "5",
    marca: "", compatibilidade: "",
  });
  const [precoUnitarioDigits, setPrecoUnitarioDigits] = useState("0");
  const [precoVendaDigits,    setPrecoVendaDigits]    = useState("0");
  const [loading,          setLoading]          = useState(false);
  const [loadingData,      setLoadingData]      = useState(isEditing);
  const [loadingCategories,setLoadingCategories]= useState(true);
  const [uploadingImage,   setUploadingImage]   = useState(false);
  const [categories,       setCategories]       = useState([]);
  const [selectedMainCategory, setSelectedMainCategory] = useState("");
  const [imagePreview,  setImagePreview]  = useState(null);
  const [imageFile,     setImageFile]     = useState(null);
  const [existingImage, setExistingImage] = useState(null);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupResult, setLookupResult] = useState(null); // { fonte, nome } | null | 'not_found'
  const lookupTimer = useRef(null);

  const mainCategories = categories.filter(c => c.categoria_pai_id === null);
  const subcategories  = categories.filter(c => c.categoria_pai_id === parseInt(selectedMainCategory));

  const fmt   = (digits) => (parseFloat(digits || 0) / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 });
  const toNum = (digits) => parseFloat(digits || 0) / 100;

  const precoCusto = toNum(precoUnitarioDigits);
  const precoVenda = toNum(precoVendaDigits);
  const margem = precoCusto > 0 && precoVenda > 0 ? (((precoVenda - precoCusto) / precoCusto) * 100).toFixed(1) : null;
  const valorTotal = (parseInt(formData.quantidade) || 0) * precoCusto;
  const valorVenda  = (parseInt(formData.quantidade) || 0) * precoVenda;

  useEffect(() => {
    // Carrega categorias PRIMEIRO, depois busca o item
    // para garantir que o select de categoria seja preenchido
    fetchCategories().then(() => {
      if (isEditing) fetchItem();
    });
  }, [id]);

  const fetchCategories = async () => {
    setLoadingCategories(true);
    try { const r = await api.get("/categories"); setCategories(r.data); }
    catch { toast.error("Erro ao carregar categorias"); }
    finally { setLoadingCategories(false); }
    return true; // permite encadeamento .then()
  };

  const fetchItem = async () => {
    try {
      setLoadingData(true);
      const r = await api.get(`/stock/${id}`);
      // Backend retorna o objeto diretamente (sem wrapper)
      // NÃO usar r.data.produto pois "produto" é o campo com o nome do item (string)
      const item = r.data;
      setTipo(item.tipo || 'produto');
      setFormData({
        produto:         item.produto || '',
        descricao:       item.descricao || '',
        quantidade:      String(item.quantidade ?? ''),
        preco_unitario:  String(item.preco_unitario || ''),
        preco_venda:     String(item.preco_venda || ''),
        codigo_barras:   item.codigo_barras || '',
        categoria_id:    item.categoria_id || '',
        estoque_minimo:  String(item.estoque_minimo ?? 5),
        marca:           item.marca || '',
        compatibilidade: item.compatibilidade || '',
      });
      // Converter para dígitos inteiros para os inputs mascarados de preço
      setPrecoUnitarioDigits(String(Math.round(parseFloat(item.preco_unitario || 0) * 100)));
      setPrecoVendaDigits(String(Math.round(parseFloat(item.preco_venda || 0) * 100)));
      // Preencher categoria pai/sub
      if (item.categoria_pai_id) setSelectedMainCategory(String(item.categoria_pai_id));
      else if (item.categoria_id) setSelectedMainCategory(String(item.categoria_id));
      // Imagem existente
      if (item.imagem_url) setExistingImage(item.imagem_url);
    } catch (err) {
      console.error('Erro ao carregar item:', err);
      toast.error('Erro ao carregar produto');
      navigate('/app/stock');
    }
    finally { setLoadingData(false); }

  };

  const generateBarcode = () => {
    setFormData(f => ({ ...f, codigo_barras: Math.floor(Math.random() * 9.0e+12 + 1.0e+12).toString() }));
    setLookupResult(null);
  };

  const lookupByBarcode = async (code) => {
    if (!code || code.length < 8) { setLookupResult(null); return; }
    setLookupLoading(true);
    setLookupResult(null);
    try {
      const res = await api.get(`/stock/barcode-lookup/${code}`);
      const data = res.data;
      setLookupResult({ fonte: data.fonte, nome: data.nome });

      // Auto-preencher campos ainda vazios
      setFormData(f => ({
        ...f,
        produto:   f.produto   || data.nome        || f.produto,
        descricao: f.descricao || data.descricao   || f.descricao,
        marca:     f.marca     || data.marca        || f.marca,
      }));

      // Auto-preencher imagem se ainda não há nenhuma
      if (data.imagem_url && !imageFile && !existingImage && !imagePreview) {
        setExistingImage(data.imagem_url);
      }

    } catch (err) {
      if (err.response?.status === 404) {
        setLookupResult('not_found');
      }
      // erros de rede: silencioso
    } finally {
      setLookupLoading(false);
    }
  };

  const handleBarcodeChange = (e) => {
    const value = e.target.value;
    setFormData(f => ({ ...f, codigo_barras: value }));
    setLookupResult(null);
    // Debounce: espera 600ms após o usuário parar de digitar
    if (lookupTimer.current) clearTimeout(lookupTimer.current);
    if (value.length >= 8) {
      lookupTimer.current = setTimeout(() => lookupByBarcode(value), 600);
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { toast.error("Imagem muito grande. Máx 5MB"); return; }
    const allowed = ["image/jpeg","image/jpg","image/png","image/gif","image/webp"];
    if (!allowed.includes(file.type)) { toast.error("Use: JPG, PNG, GIF ou WEBP"); return; }
    setImageFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setImagePreview(reader.result);
    reader.readAsDataURL(file);
  };

  const uploadImage = async () => {
    if (!imageFile) return existingImage;
    setUploadingImage(true);
    try {
      const fd = new FormData(); fd.append("image", imageFile);
      const r = await api.post("/upload/product-image", fd, { headers: { "Content-Type": "multipart/form-data" } });
      return r.data.url; // backend retorna { url, filename }
    } catch { toast.error("Erro no upload da imagem"); return existingImage; }
    finally { setUploadingImage(false); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault(); setLoading(true);
    try {
      const imageUrl = await uploadImage();
      const payload = {
        ...formData,
        tipo,
        preco_unitario: precoCusto,
        preco_venda:    precoVenda,
        quantidade:     parseInt(formData.quantidade) || 0,
        estoque_minimo: parseInt(formData.estoque_minimo) || 5,
        categoria_id:   formData.categoria_id || null,
        imagem_url:     imageUrl || null,
        marca:          tipo === 'peca' ? (formData.marca || null) : null,
        compatibilidade:tipo === 'peca' ? (formData.compatibilidade || null) : null,
      };

      if (isEditing) {
        await api.put(`/stock/${id}`, payload);
        toast.success(tipo === 'peca' ? 'Peça atualizada!' : 'Produto atualizado!');
      } else {
        await api.post("/stock", payload);
        toast.success(tipo === 'peca' ? 'Peça adicionada ao estoque!' : 'Produto adicionado!');
      }
      navigate("/app/stock");
    } catch (err) { toast.error(err.response?.data?.error || "Erro ao salvar"); }
    finally { setLoading(false); }
  };

  if (loadingData) return (
    <div className="flex items-center justify-center h-96">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"/>
    </div>
  );

  const previewSrc = imagePreview || existingImage;

  return (
    <div className="flex flex-col overflow-hidden" style={{ height: 'calc(100vh - 80px)' }}>

      {/* Header */}
      <div className="flex justify-between items-center mb-4 flex-shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
            {isEditing
              ? (tipo === 'peca' ? `Editar Peça #${id}` : `Editar Produto #${id}`)
              : (tipo === 'peca' ? 'Nova Peça' : 'Novo Produto')
            }
          </h1>
          <p className="text-gray-500 text-sm">
            {isEditing ? 'Atualize as informações' : (tipo === 'peca' ? 'Adicione uma peça ao estoque' : 'Adicione um produto ao estoque')}
          </p>
        </div>
        <button onClick={() => navigate("/app/stock")}
          className="flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-50 text-sm">
          <X className="w-4 h-4"/>Cancelar
        </button>
      </div>

      <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto">
        <div className="card p-4 flex flex-col gap-4">

          {/* Toggle Tipo (só aparece em criação; edição mantém o tipo existente) */}
          {!isEditing && (
            <div className="flex gap-2">
              <button type="button" onClick={() => setTipo('produto')}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg border-2 font-semibold text-sm transition-all
                  ${tipo === 'produto' ? 'border-blue-500 bg-blue-500 text-white' : 'border-gray-200 text-gray-500 hover:border-blue-300'}`}>
                <Package className="w-4 h-4"/>Produto
              </button>
              <button type="button" onClick={() => setTipo('peca')}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg border-2 font-semibold text-sm transition-all
                  ${tipo === 'peca' ? 'border-orange-500 bg-orange-500 text-white' : 'border-gray-200 text-gray-500 hover:border-orange-300'}`}>
                <Wrench className="w-4 h-4"/>Peça
              </button>
            </div>
          )}

          {/* Linha 1: Nome + Imagem */}
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2 space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  {tipo === 'peca' ? 'Nome da Peça *' : 'Nome do Produto *'}
                </label>
                <input required type="text"
                  placeholder={tipo === 'peca' ? 'Ex: Tela iPhone 14 Pro Original' : 'Ex: Cabo USB Tipo C 2m'}
                  value={formData.produto}
                  onChange={e => setFormData(f => ({ ...f, produto: e.target.value }))}
                  className="input-field text-sm"/>
              </div>
              {/* Descrição */}
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Descrição</label>
                <textarea rows={2} placeholder="Descrição opcional do produto..."
                  value={formData.descricao}
                  onChange={e => setFormData(f => ({ ...f, descricao: e.target.value }))}
                  className="input-field text-sm resize-none"/>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Código de Barras</label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      placeholder="Digite ou cole o código de barras"
                      value={formData.codigo_barras}
                      onChange={handleBarcodeChange}
                      className="input-field text-sm w-full pr-8"
                    />
                    {lookupLoading && (
                      <Loader2 className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-500 animate-spin" />
                    )}
                  </div>
                  <button type="button"
                    onClick={() => lookupByBarcode(formData.codigo_barras)}
                    disabled={lookupLoading || formData.codigo_barras.length < 8}
                    title="Buscar produto na internet"
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-500 hover:bg-blue-600 disabled:opacity-40 text-white text-xs font-medium whitespace-nowrap transition-colors">
                    {lookupLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin"/> : <Search className="w-3.5 h-3.5"/>}
                    Buscar
                  </button>
                  <button type="button" onClick={generateBarcode}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-600 text-xs font-medium border border-gray-200 whitespace-nowrap">
                    <RefreshCw className="w-3.5 h-3.5"/>Gerar
                  </button>
                </div>
                {/* Resultado do lookup */}
                {lookupResult && lookupResult !== 'not_found' && (
                  <div className="mt-1.5 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-green-50 border border-green-200 text-xs">
                    <CheckCircle2 className="w-3.5 h-3.5 text-green-600 flex-shrink-0"/>
                    <span className="text-green-800 font-medium">Encontrado</span>
                    <span className="text-green-700">· {lookupResult.nome}</span>
                    <span className="ml-auto text-green-500 text-[10px]">via {lookupResult.fonte}</span>
                  </div>
                )}
                {lookupResult === 'not_found' && (
                  <div className="mt-1.5 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-50 border border-orange-200 text-xs">
                    <AlertCircle className="w-3.5 h-3.5 text-orange-500 flex-shrink-0"/>
                    <span className="text-orange-700">Produto não encontrado — preencha manualmente</span>
                  </div>
                )}
              </div>
            </div>

            {/* Imagem */}
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Imagem</label>
              {previewSrc ? (
                <div className="relative h-24">
                  <img src={previewSrc} alt="Preview" className="w-full h-full object-cover rounded-lg border"/>
                  <button type="button" onClick={() => { setImageFile(null); setImagePreview(null); setExistingImage(null); }}
                    className="absolute top-1 right-1 bg-red-500 text-white p-0.5 rounded-full hover:bg-red-600">
                    <X className="w-3 h-3"/>
                  </button>
                </div>
              ) : (
                <label className="border-2 border-dashed border-gray-300 rounded-lg text-center hover:border-primary-400 transition-colors cursor-pointer flex flex-col items-center justify-center h-24 gap-1">
                  <Image className="w-7 h-7 text-gray-300"/>
                  <p className="text-xs text-gray-400">Clique para selecionar</p>
                  <input type="file" accept="image/jpeg,image/jpg,image/png,image/gif,image/webp" onChange={handleImageChange} className="hidden"/>
                </label>
              )}
            </div>
          </div>

          {/* Campos exclusivos de PEÇA */}
          {tipo === 'peca' && (
            <div className="grid grid-cols-2 gap-3 p-3 bg-orange-50 dark:bg-orange-900/10 rounded-xl border border-orange-200 dark:border-orange-800">
              <div className="col-span-2">
                <p className="text-xs font-semibold text-orange-700 dark:text-orange-400 mb-2 flex items-center gap-1">
                  <Wrench className="w-3 h-3"/>Informações da Peça
                </p>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Marca</label>
                <input type="text" placeholder="Ex: Apple, Samsung, Genérico..."
                  value={formData.marca}
                  onChange={e => setFormData(f => ({ ...f, marca: e.target.value }))}
                  className="input-field text-sm"/>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Compatibilidade</label>
                <input type="text" placeholder="Ex: iPhone 13 / 14 / 14 Pro"
                  value={formData.compatibilidade}
                  onChange={e => setFormData(f => ({ ...f, compatibilidade: e.target.value }))}
                  className="input-field text-sm"/>
              </div>
            </div>
          )}

          {/* Categoria */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Categoria</label>
              {loadingCategories
                ? <div className="input-field flex items-center gap-2 text-gray-400 text-sm"><Loader2 className="w-3 h-3 animate-spin"/>...</div>
                : <select value={selectedMainCategory}
                    onChange={e => { setSelectedMainCategory(e.target.value); setFormData(f => ({ ...f, categoria_id: e.target.value ? parseInt(e.target.value) : '' })); }}
                    className="input-field text-sm">
                    <option value="">Selecione</option>
                    {mainCategories.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}
                  </select>
              }
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Subcategoria</label>
              <select disabled={!selectedMainCategory || subcategories.length === 0}
                value={formData.categoria_id !== parseInt(selectedMainCategory) ? formData.categoria_id : ''}
                onChange={e => setFormData(f => ({ ...f, categoria_id: e.target.value ? parseInt(e.target.value) : parseInt(selectedMainCategory) }))}
                className="input-field text-sm">
                <option value="">{!selectedMainCategory ? 'Selecione categoria' : subcategories.length === 0 ? 'Sem subcategorias' : 'Selecione'}</option>
                {subcategories.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}
              </select>
            </div>
          </div>

          {/* Qtd + Preços */}
          <div className="grid grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Quantidade *</label>
              <input required type="number" min="0" placeholder="0" value={formData.quantidade}
                onChange={e => setFormData(f => ({ ...f, quantidade: e.target.value }))}
                className="input-field text-sm"/>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Est. Mínimo</label>
              <input type="number" min="0" placeholder="5" value={formData.estoque_minimo}
                onChange={e => setFormData(f => ({ ...f, estoque_minimo: e.target.value }))}
                className="input-field text-sm"/>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Preço de Custo *</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">R$</span>
                <input required type="text" value={fmt(precoUnitarioDigits)}
                  onChange={e => { const d = e.target.value.replace(/\D/g, ''); setPrecoUnitarioDigits(d || '0'); }}
                  className="input-field text-sm pl-8" placeholder="0,00"/>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Preço de Venda</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">R$</span>
                <input type="text" value={fmt(precoVendaDigits)}
                  onChange={e => { const d = e.target.value.replace(/\D/g, ''); setPrecoVendaDigits(d || '0'); }}
                  className="input-field text-sm pl-8" placeholder="0,00"/>
              </div>
            </div>
          </div>

          {/* Resumo + Botão */}
          <div className="flex items-center gap-3 pt-2 border-t dark:border-gray-700">
            {/* Card 1 – Valor em Estoque (custo) */}
            <div className="bg-gray-50 dark:bg-gray-700 rounded-lg px-4 py-2">
              <p className="text-xs text-gray-500">Valor Total em Estoque</p>
              <p className="text-base font-bold text-primary-600">R$ {valorTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
            </div>
            {/* Card 2 – Margem */}
            {margem !== null && (
              <div className={`rounded-lg px-4 py-2 ${parseFloat(margem) >= 0 ? 'bg-green-50 dark:bg-green-900/20' : 'bg-red-50'}`}>
                <p className="text-xs text-gray-500 flex items-center gap-1"><TrendingUp className="w-3 h-3"/>Margem</p>
                <p className={`text-base font-bold ${parseFloat(margem) >= 0 ? 'text-green-600' : 'text-red-600'}`}>{margem}%</p>
              </div>
            )}
            {/* Card 3 – Valor de Venda total */}
            {precoVenda > 0 && (
              <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg px-4 py-2">
                <p className="text-xs text-gray-500 flex items-center gap-1"><TrendingUp className="w-3 h-3"/>Valor de Venda</p>
                <p className="text-base font-bold text-blue-600">R$ {valorVenda.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
              </div>
            )}
            <div className="flex-1"/>
            <button type="submit" disabled={loading || uploadingImage}
              className="btn-primary flex items-center gap-2 disabled:opacity-50 px-6 py-2.5">
              {loading || uploadingImage
                ? <><Loader2 className="w-4 h-4 animate-spin"/>{uploadingImage ? 'Enviando...' : 'Salvando...'}</>
                : <><Save className="w-4 h-4"/>{isEditing ? 'Salvar Alterações' : (tipo === 'peca' ? 'Adicionar Peça' : 'Adicionar Produto')}</>
              }
            </button>
          </div>

        </div>
      </form>
    </div>
  );
};

export default StockForm;
