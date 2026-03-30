import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { Phone, MapPin, Clock, Search, ChevronDown, X, Star, Package, Smartphone, MessageCircle, ZoomIn } from 'lucide-react';
import api from '../../services/api';

const fmt = (v) => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

// ── Card de Aparelho ─────────────────────────────────────────────────
const ApareloCard = ({ item, whatsapp, onDetail }) => {
  const condicaoColor = item.condicao === 'NOVO' ? 'bg-blue-500' : 'bg-amber-500';
  const msg = encodeURIComponent(`Olá! Tenho interesse no aparelho:\n*${item.marca} ${item.modelo}* - ${item.armazenamento} ${item.ram ? `/ ${item.ram}` : ''}\nCor: ${item.cor || 'N/A'}\nPreço: ${fmt(item.preco_venda)}\n\nPoderia me dar mais informações?`);
  const wa = `https://wa.me/${whatsapp?.replace(/\D/g, '')}?text=${msg}`;

  return (
    <div className="vitrine-card group">
      <div className="relative overflow-hidden rounded-xl mb-3 bg-gray-900 aspect-[3/4]">
        {item.imagem_url ? (
          <img src={item.imagem_url} alt={`${item.marca} ${item.modelo}`}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Smartphone className="w-16 h-16 text-gray-600" />
          </div>
        )}
        <span className={`absolute top-2 left-2 ${condicaoColor} text-white text-xs font-bold px-2 py-0.5 rounded-full`}>
          {item.condicao || 'SEMINOVO'}
        </span>
        <button onClick={() => onDetail(item)}
          className="absolute bottom-2 right-2 bg-black/60 hover:bg-black/80 text-white p-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-all">
          <ZoomIn className="w-4 h-4" />
        </button>
      </div>
      <div className="px-1">
        <p className="text-xs text-gray-400 uppercase tracking-wider font-medium">{item.marca}</p>
        <h3 className="text-sm font-bold text-white truncate">{item.modelo}</h3>
        <div className="flex flex-wrap gap-1 mt-1 mb-2">
          {item.armazenamento && <span className="text-xs bg-gray-800 text-gray-300 px-1.5 py-0.5 rounded">{item.armazenamento}</span>}
          {item.ram && <span className="text-xs bg-gray-800 text-gray-300 px-1.5 py-0.5 rounded">{item.ram}</span>}
          {item.cor && <span className="text-xs bg-gray-800 text-gray-300 px-1.5 py-0.5 rounded">{item.cor}</span>}
          {item.saude_bateria && <span className="text-xs bg-green-900/60 text-green-400 px-1.5 py-0.5 rounded">🔋 {item.saude_bateria}%</span>}
        </div>
        <p className="text-lg font-black text-green-400 mb-2">{fmt(item.preco_venda)}</p>
        <div className="flex gap-1.5">
          <button onClick={() => onDetail(item)}
            className="flex-1 py-1.5 text-xs font-semibold rounded-lg border border-gray-600 text-gray-300 hover:border-gray-400 hover:text-white transition-all">
            Detalhes
          </button>
          {whatsapp && (
            <a href={wa} target="_blank" rel="noopener noreferrer"
              className="flex-1 py-1.5 text-xs font-semibold rounded-lg bg-green-600 hover:bg-green-500 text-white text-center transition-all flex items-center justify-center gap-1">
              <MessageCircle className="w-3 h-3" /> WhatsApp
            </a>
          )}
        </div>
      </div>
    </div>
  );
};

// ── Card de Produto ──────────────────────────────────────────────────
const ProdutoCard = ({ item, whatsapp, onDetail }) => {
  const ultimaUnidade = item.quantidade <= 1;
  const msg = encodeURIComponent(`Olá! Tenho interesse no produto:\n*${item.produto}*${item.marca ? ` - ${item.marca}` : ''}\nPreço: ${fmt(item.preco_venda)}\n\nPoderia me dar mais informações?`);
  const wa = `https://wa.me/${whatsapp?.replace(/\D/g, '')}?text=${msg}`;

  return (
    <div className="vitrine-card group">
      <div className="relative overflow-hidden rounded-xl mb-3 bg-gray-900 aspect-square">
        {item.imagem_url ? (
          <img src={item.imagem_url} alt={item.produto}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Package className="w-12 h-12 text-gray-600" />
          </div>
        )}
        {ultimaUnidade && (
          <span className="absolute top-2 left-2 bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
            Última unidade!
          </span>
        )}
        {item.categoria_nome && (
          <span className="absolute top-2 right-2 bg-black/60 text-gray-300 text-xs px-2 py-0.5 rounded-full">
            {item.categoria_nome}
          </span>
        )}
      </div>
      <div className="px-1">
        {item.marca && <p className="text-xs text-gray-400 uppercase tracking-wider font-medium">{item.marca}</p>}
        <h3 className="text-sm font-bold text-white truncate">{item.produto}</h3>
        {item.descricao && <p className="text-xs text-gray-500 truncate mt-0.5">{item.descricao}</p>}
        <p className="text-lg font-black text-green-400 my-2">{fmt(item.preco_venda)}</p>
        <div className="flex gap-1.5">
          <button onClick={() => onDetail(item, 'produto')}
            className="flex-1 py-1.5 text-xs font-semibold rounded-lg border border-gray-600 text-gray-300 hover:border-gray-400 hover:text-white transition-all">
            Detalhes
          </button>
          {whatsapp && (
            <a href={wa} target="_blank" rel="noopener noreferrer"
              className="flex-1 py-1.5 text-xs font-semibold rounded-lg bg-green-600 hover:bg-green-500 text-white text-center transition-all flex items-center justify-center gap-1">
              <MessageCircle className="w-3 h-3" /> WhatsApp
            </a>
          )}
        </div>
      </div>
    </div>
  );
};

// ── Modal de Detalhes ────────────────────────────────────────────────
const DetailModal = ({ item, tipo, whatsapp, onClose }) => {
  if (!item) return null;

  const isAparelho = tipo === 'aparelho';
  const msg = isAparelho
    ? encodeURIComponent(`Olá! Tenho interesse no aparelho:\n*${item.marca} ${item.modelo}* - ${item.armazenamento}\nCondição: ${item.condicao}\nPreço: ${fmt(item.preco_venda)}\n\nAinda disponível?`)
    : encodeURIComponent(`Olá! Tenho interesse no produto:\n*${item.produto}*\nPreço: ${fmt(item.preco_venda)}\n\nAinda disponível?`);
  const wa = `https://wa.me/${whatsapp?.replace(/\D/g, '')}?text=${msg}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-gray-900 border border-gray-700 rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto shadow-2xl"
        onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-800">
          <h2 className="font-bold text-white text-base">
            {isAparelho ? `${item.marca} ${item.modelo}` : item.produto}
          </h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-800 text-gray-400"><X className="w-5 h-5" /></button>
        </div>

        {/* Imagem */}
        <div className="bg-gray-950 flex items-center justify-center" style={{ minHeight: '200px' }}>
          {item.imagem_url ? (
            <img src={item.imagem_url} alt="" className="max-h-60 object-contain p-4" />
          ) : (
            <div className="p-8">{isAparelho ? <Smartphone className="w-20 h-20 text-gray-700" /> : <Package className="w-20 h-20 text-gray-700" />}</div>
          )}
        </div>

        {/* Ficha Técnica */}
        <div className="p-4 space-y-2">
          <p className="text-2xl font-black text-green-400 mb-3">{fmt(isAparelho ? item.preco_venda : item.preco_venda)}</p>

          {isAparelho ? (
            <div className="grid grid-cols-2 gap-2 text-sm">
              {[
                ['Marca', item.marca], ['Modelo', item.modelo], ['Condição', item.condicao],
                ['Armazenamento', item.armazenamento], ['RAM', item.ram], ['Cor', item.cor],
                ['Saúde Bateria', item.saude_bateria ? `${item.saude_bateria}%` : null],
                ['IMEI', item.imei]
              ].filter(([, v]) => v).map(([label, value]) => (
                <div key={label} className="bg-gray-800/60 rounded-lg p-2">
                  <p className="text-xs text-gray-500">{label}</p>
                  <p className="text-gray-200 font-medium text-xs">{value}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-2 text-sm">
              {item.descricao && <p className="text-gray-300 text-sm leading-relaxed">{item.descricao}</p>}
              <div className="grid grid-cols-2 gap-2">
                {[
                  ['Categoria', item.categoria_nome], ['Marca', item.marca],
                  ['Cor', item.cor], ['Armazenamento', item.armazenamento],
                  ['Estoque', `${item.quantidade} un.`]
                ].filter(([, v]) => v).map(([label, value]) => (
                  <div key={label} className="bg-gray-800/60 rounded-lg p-2">
                    <p className="text-xs text-gray-500">{label}</p>
                    <p className="text-gray-200 font-medium text-xs">{value}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {item.obs_condicoes && (
            <div className="bg-gray-800/40 rounded-lg p-3 text-sm text-gray-300">
              <p className="text-xs text-gray-500 mb-1">Observações</p>
              {item.obs_condicoes}
            </div>
          )}

          {whatsapp && (
            <a href={wa} target="_blank" rel="noopener noreferrer"
              className="block w-full text-center py-3 bg-green-600 hover:bg-green-500 text-white font-bold rounded-xl transition-all flex items-center justify-center gap-2 mt-2">
              <MessageCircle className="w-5 h-5" /> Falar no WhatsApp
            </a>
          )}
        </div>
      </div>
    </div>
  );
};

// ── Página Principal ─────────────────────────────────────────────────
const VitrinePage = () => {
  const { slug } = useParams();
  const [loja, setLoja] = useState(null);
  const [aba, setAba] = useState('aparelhos');
  const [aparelhos, setAparelhos] = useState([]);
  const [produtos, setProdutos] = useState([]);
  const [marcas, setMarcas] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState(null);
  const [modal, setModal] = useState({ item: null, tipo: null });

  // Filtros
  const [busca, setBusca] = useState('');
  const [filtroMarca, setFiltroMarca] = useState('');
  const [filtroCondicao, setFiltroCondicao] = useState('');
  const [filtroCategoria, setFiltroCategoria] = useState('');
  const [ordem, setOrdem] = useState('');

  // Buscar dados da loja
  useEffect(() => {
    api.get(`/vitrine/${slug}`).then(r => {
      setLoja(r.data);
    }).catch(() => setErro('Vitrine não encontrada ou inativa'));
  }, [slug]);

  // Buscar aparelhos
  const fetchAparelhos = useCallback(() => {
    const params = new URLSearchParams();
    if (busca) params.set('busca', busca);
    if (filtroMarca) params.set('marca', filtroMarca);
    if (filtroCondicao) params.set('condicao', filtroCondicao);
    if (ordem) params.set('ordem', ordem);
    api.get(`/vitrine/${slug}/aparelhos?${params}`).then(r => {
      setAparelhos(r.data.items || []);
      setMarcas(r.data.marcas || []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [slug, busca, filtroMarca, filtroCondicao, ordem]);

  // Buscar produtos
  const fetchProdutos = useCallback(() => {
    const params = new URLSearchParams();
    if (busca) params.set('busca', busca);
    if (filtroCategoria) params.set('categoria', filtroCategoria);
    if (ordem) params.set('ordem', ordem);
    api.get(`/vitrine/${slug}/produtos?${params}`).then(r => {
      setProdutos(r.data.items || []);
      setCategorias(r.data.categorias || []);
    }).catch(() => {});
  }, [slug, busca, filtroCategoria, ordem]);

  useEffect(() => { fetchAparelhos(); fetchProdutos(); }, [fetchAparelhos, fetchProdutos]);

  const waLoja = loja?.whatsapp ? `https://wa.me/${loja.whatsapp.replace(/\D/g, '')}` : null;

  if (loading) return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center">
      <div className="text-center">
        <div className="w-16 h-16 border-4 border-green-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
        <p className="text-gray-400">Carregando vitrine...</p>
      </div>
    </div>
  );

  if (erro) return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center">
      <div className="text-center">
        <div className="text-6xl mb-4">🔒</div>
        <h1 className="text-2xl font-bold text-white mb-2">Vitrine não encontrada</h1>
        <p className="text-gray-400">{erro}</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <style>{`
        .vitrine-card {
          background: #111827;
          border: 1px solid #1f2937;
          border-radius: 1rem;
          padding: 0.75rem;
          transition: all 0.3s;
          cursor: default;
        }
        .vitrine-card:hover {
          border-color: #4b5563;
          transform: translateY(-2px);
          box-shadow: 0 20px 40px rgba(0,0,0,0.4);
        }
        .v-select {
          background: #1f2937;
          border: 1px solid #374151;
          color: #d1d5db;
          font-size: 0.875rem;
          border-radius: 0.5rem;
          padding: 0.5rem 2rem 0.5rem 0.75rem;
          appearance: none;
          cursor: pointer;
          outline: none;
        }
        .v-select:focus { border-color: #22c55e; }
      `}</style>

      {/* Header da Loja */}
      <div className="bg-gradient-to-b from-gray-900 to-gray-950 border-b border-gray-800">
        <div className="max-w-6xl mx-auto px-4 py-8">
          <div className="flex items-start gap-5">
            {/* Logo */}
            <div className="w-20 h-20 rounded-2xl bg-gray-800 border-2 border-gray-700 overflow-hidden flex-shrink-0 flex items-center justify-center">
              {loja?.logo_url ? (
                <img src={loja.logo_url} alt={loja.nome_loja} className="w-full h-full object-cover" />
              ) : (
                <span className="text-3xl font-black text-green-400">{loja?.nome_loja?.charAt(0)}</span>
              )}
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-black text-white">{loja?.nome_loja}</h1>
                  <p className="text-gray-500 text-sm">@{slug}</p>
                </div>
                {waLoja && (
                  <a href={waLoja} target="_blank" rel="noopener noreferrer"
                    className="flex-shrink-0 bg-green-600 hover:bg-green-500 text-white font-bold text-sm px-4 py-2 rounded-xl transition-all flex items-center gap-2">
                    <MessageCircle className="w-4 h-4" /> Contato
                  </a>
                )}
              </div>

              {loja?.bio && <p className="text-gray-300 text-sm mt-2 leading-relaxed">{loja.bio}</p>}

              <div className="flex flex-wrap gap-4 mt-3 text-sm text-gray-400">
                {loja?.endereco && (
                  <span className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5 text-green-500" />{loja.endereco}</span>
                )}
                {loja?.telefone && (
                  <span className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5 text-green-500" />{loja.telefone}</span>
                )}
                {loja?.horario_funcionamento && (
                  <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5 text-green-500" />{loja.horario_funcionamento}</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Abas */}
      <div className="border-b border-gray-800 sticky top-0 bg-gray-950 z-10">
        <div className="max-w-6xl mx-auto px-4">
          <div className="flex gap-0">
            {[
              { key: 'aparelhos', icon: Smartphone, label: 'Aparelhos', count: aparelhos.length },
              { key: 'produtos', icon: Package, label: 'Produtos', count: produtos.length }
            ].map(({ key, icon: Icon, label, count }) => (
              <button key={key} onClick={() => setAba(key)}
                className={`flex items-center gap-2 px-5 py-3.5 text-sm font-semibold border-b-2 transition-all ${
                  aba === key ? 'border-green-500 text-green-400' : 'border-transparent text-gray-500 hover:text-gray-300'
                }`}>
                <Icon className="w-4 h-4" />
                {label}
                <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${
                  aba === key ? 'bg-green-500/20 text-green-400' : 'bg-gray-800 text-gray-500'
                }`}>{count}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Filtros */}
      <div className="max-w-6xl mx-auto px-4 py-4">
        <div className="flex flex-wrap gap-2">
          {/* Busca */}
          <div className="relative flex-1 min-w-[180px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
            <input value={busca} onChange={e => setBusca(e.target.value)}
              placeholder={aba === 'aparelhos' ? "Buscar aparelho..." : "Buscar produto..."}
              className="w-full bg-gray-800 border border-gray-700 text-gray-200 text-sm rounded-lg pl-9 pr-3 py-2 focus:outline-none focus:border-green-500 placeholder:text-gray-600" />
          </div>

          {/* Filtros por aba */}
          <div className="relative">
            <select value={aba === 'aparelhos' ? filtroMarca : filtroCategoria}
              onChange={e => aba === 'aparelhos' ? setFiltroMarca(e.target.value) : setFiltroCategoria(e.target.value)}
              className="v-select pr-8">
              <option value="">{aba === 'aparelhos' ? 'Todas as marcas' : 'Todas categorias'}</option>
              {aba === 'aparelhos'
                ? marcas.map(m => <option key={m} value={m}>{m}</option>)
                : categorias.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)
              }
            </select>
            <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none" />
          </div>

          {aba === 'aparelhos' && (
            <div className="relative">
              <select value={filtroCondicao} onChange={e => setFiltroCondicao(e.target.value)} className="v-select pr-8">
                <option value="">Condição</option>
                <option value="NOVO">Novo</option>
                <option value="SEMINOVO">Seminovo</option>
                <option value="USADO">Usado</option>
              </select>
              <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none" />
            </div>
          )}

          <div className="relative">
            <select value={ordem} onChange={e => setOrdem(e.target.value)} className="v-select pr-8">
              <option value="">Ordenar</option>
              <option value="menor_preco">Menor preço</option>
              <option value="maior_preco">Maior preço</option>
              <option value="recentes">Mais recentes</option>
            </select>
            <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none" />
          </div>

          {/* Limpar filtros */}
          {(busca || filtroMarca || filtroCondicao || filtroCategoria || ordem) && (
            <button onClick={() => { setBusca(''); setFiltroMarca(''); setFiltroCondicao(''); setFiltroCategoria(''); setOrdem(''); }}
              className="flex items-center gap-1.5 px-3 py-2 text-sm text-red-400 hover:text-red-300 border border-red-800/50 hover:border-red-700 rounded-lg transition-all">
              <X className="w-3.5 h-3.5" /> Limpar
            </button>
          )}
        </div>
      </div>

      {/* Grid de itens */}
      <div className="max-w-6xl mx-auto px-4 pb-12">
        {aba === 'aparelhos' && (
          <>
            {aparelhos.length === 0 ? (
              <div className="text-center py-16">
                <Smartphone className="w-16 h-16 text-gray-700 mx-auto mb-4" />
                <p className="text-gray-500 text-lg">Nenhum aparelho disponível</p>
                <p className="text-gray-600 text-sm mt-1">Volte mais tarde para conferir novidades</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                {aparelhos.map(item => (
                  <ApareloCard key={item.id} item={item} whatsapp={loja?.whatsapp}
                    onDetail={i => setModal({ item: i, tipo: 'aparelho' })} />
                ))}
              </div>
            )}
          </>
        )}

        {aba === 'produtos' && (
          <>
            {produtos.length === 0 ? (
              <div className="text-center py-16">
                <Package className="w-16 h-16 text-gray-700 mx-auto mb-4" />
                <p className="text-gray-500 text-lg">Nenhum produto disponível</p>
                <p className="text-gray-600 text-sm mt-1">Volte mais tarde para conferir novidades</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                {produtos.map(item => (
                  <ProdutoCard key={item.id} item={item} whatsapp={loja?.whatsapp}
                    onDetail={(i) => setModal({ item: i, tipo: 'produto' })} />
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* Modal de Detalhes */}
      {modal.item && (
        <DetailModal item={modal.item} tipo={modal.tipo} whatsapp={loja?.whatsapp}
          onClose={() => setModal({ item: null, tipo: null })} />
      )}

      {/* Footer */}
      <div className="border-t border-gray-800 py-4 text-center text-xs text-gray-600">
        Powered by <span className="text-green-500 font-semibold">A2-PDV</span>
      </div>
    </div>
  );
};

export default VitrinePage;
