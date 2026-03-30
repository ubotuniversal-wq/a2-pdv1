import { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import { Store, Link2, Copy, Check, ExternalLink, Eye, EyeOff, MessageCircle } from 'lucide-react';
import api from '../../services/api';

const VitrineSettings = () => {
  const [config, setConfig] = useState({ slug: '', bio: '', ativo: true, whatsapp: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [slugErro, setSlugErro] = useState('');

  const baseUrl = window.location.origin;
  const vitrineUrl = config.slug ? `${baseUrl}/vitrine/${config.slug}` : null;

  useEffect(() => {
    api.get('/settings/vitrine').then(r => {
      setConfig({ slug: r.data.slug || '', bio: r.data.bio || '', ativo: r.data.ativo !== false, whatsapp: r.data.whatsapp || '' });
    }).catch(() => toast.error('Erro ao carregar configurações da vitrine'))
      .finally(() => setLoading(false));
  }, []);

  const handleSlugChange = (e) => {
    const val = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '');
    setConfig(prev => ({ ...prev, slug: val }));
    setSlugErro('');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!config.slug) {
      setSlugErro('Digite um endereço para sua vitrine');
      return;
    }
    if (config.slug.length < 3) {
      setSlugErro('O endereço deve ter pelo menos 3 caracteres');
      return;
    }
    setSaving(true);
    try {
      await api.put('/settings/vitrine', config);
      toast.success('Vitrine configurada com sucesso! 🎉');
    } catch (err) {
      const msg = err.response?.data?.error || 'Erro ao salvar';
      if (msg.includes('já está em uso')) setSlugErro(msg);
      else toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const copyLink = () => {
    if (!vitrineUrl) return;
    navigator.clipboard.writeText(vitrineUrl);
    setCopied(true);
    toast.success('Link copiado!');
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) return (
    <div className="flex justify-center py-16"><div className="animate-spin w-8 h-8 border-2 border-primary-600 border-t-transparent rounded-full"></div></div>
  );

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Vitrine da Loja</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">Configure sua vitrine pública e compartilhe com seus clientes</p>
      </div>

      {/* Preview do link */}
      {vitrineUrl ? (
        <div className="card bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 border-green-200 dark:border-green-800">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center">
              <Store className="w-4 h-4 text-white" />
            </div>
            <div>
              <p className="font-semibold text-green-800 dark:text-green-300 text-sm">Sua Vitrine está ativa!</p>
              <p className="text-xs text-green-600 dark:text-green-500">Compartilhe este link com seus clientes</p>
            </div>
          </div>
          <div className="flex items-center gap-2 bg-white dark:bg-gray-900 rounded-xl border border-green-200 dark:border-green-800 px-3 py-2">
            <Link2 className="w-4 h-4 text-green-500 flex-shrink-0" />
            <span className="text-sm text-gray-700 dark:text-gray-300 truncate flex-1 font-mono">{vitrineUrl}</span>
            <button onClick={copyLink}
              className="flex-shrink-0 p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-all text-gray-500 hover:text-green-500">
              {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
            </button>
            <a href={vitrineUrl} target="_blank" rel="noopener noreferrer"
              className="flex-shrink-0 p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-all text-gray-500 hover:text-blue-500">
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>
      ) : (
        <div className="card border-dashed border-2 border-gray-300 dark:border-gray-700 text-center py-8">
          <Store className="w-12 h-12 text-gray-400 mx-auto mb-3" />
          <p className="text-gray-500 dark:text-gray-400 font-medium">Vitrine não configurada</p>
          <p className="text-sm text-gray-400 dark:text-gray-500">Configure um endereço abaixo para ativar sua vitrine</p>
        </div>
      )}

      {/* Formulário */}
      <form onSubmit={handleSave} className="card space-y-5">
        {/* Toggle ativo */}
        <div className="flex items-center justify-between">
          <div>
            <p className="font-semibold text-gray-900 dark:text-white">Vitrine ativa</p>
            <p className="text-sm text-gray-500 dark:text-gray-400">Quando desativada, o link fica inacessível</p>
          </div>
          <button type="button" onClick={() => setConfig(p => ({ ...p, ativo: !p.ativo }))}
            className={`relative w-12 h-6 rounded-full transition-colors ${config.ativo ? 'bg-green-500' : 'bg-gray-300 dark:bg-gray-600'}`}>
            <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${config.ativo ? 'translate-x-6' : 'translate-x-0.5'}`} />
          </button>
        </div>

        {/* Slug */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
            Endereço da vitrine *
          </label>
          <div className="flex items-center gap-0 rounded-xl border overflow-hidden focus-within:ring-2 focus-within:ring-primary-500 border-gray-300 dark:border-gray-600">
            <span className="bg-gray-100 dark:bg-gray-800 px-3 py-2.5 text-sm text-gray-500 dark:text-gray-400 whitespace-nowrap border-r border-gray-300 dark:border-gray-600">
              {window.location.host}/vitrine/
            </span>
            <input value={config.slug} onChange={handleSlugChange}
              placeholder="nome-da-loja"
              className="flex-1 bg-transparent px-3 py-2.5 text-sm text-gray-900 dark:text-white focus:outline-none" />
          </div>
          {slugErro && <p className="text-red-500 text-xs mt-1">{slugErro}</p>}
          <p className="text-xs text-gray-400 mt-1">Apenas letras minúsculas, números e hifens. Ex: <span className="font-mono">a2tech</span></p>
        </div>

        {/* WhatsApp */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
            WhatsApp para contato
          </label>
          <div className="flex items-center gap-2 rounded-xl border px-3 py-2.5 border-gray-300 dark:border-gray-600 focus-within:ring-2 focus-within:ring-primary-500">
            <MessageCircle className="w-4 h-4 text-green-500 flex-shrink-0" />
            <input value={config.whatsapp} onChange={e => setConfig(p => ({ ...p, whatsapp: e.target.value }))}
              placeholder="84987049879 (com DDD e código do país)"
              className="flex-1 bg-transparent text-sm text-gray-900 dark:text-white focus:outline-none" />
          </div>
          <p className="text-xs text-gray-400 mt-1">Número que aparece no botão "Falar no WhatsApp" de cada produto</p>
        </div>

        {/* Bio */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
            Descrição da loja
          </label>
          <textarea value={config.bio} onChange={e => setConfig(p => ({ ...p, bio: e.target.value }))}
            rows={3} placeholder="Especialistas em celulares e acessórios. Atendemos com qualidade e rapidez..."
            className="input-field resize-none" />
          <p className="text-xs text-gray-400 mt-1">Aparece no topo da vitrine para os clientes</p>
        </div>

        <button type="submit" disabled={saving}
          className="btn-primary w-full flex items-center justify-center gap-2 py-2.5">
          {saving ? <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full" /> : <Store className="w-4 h-4" />}
          {saving ? 'Salvando...' : 'Salvar Vitrine'}
        </button>
      </form>

      {/* Dica de uso */}
      <div className="card bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800">
        <h3 className="font-semibold text-blue-800 dark:text-blue-300 mb-2">💡 Como usar a Vitrine</h3>
        <ol className="space-y-1.5 text-sm text-blue-700 dark:text-blue-400 list-decimal list-inside">
          <li>Configure o endereço e WhatsApp acima</li>
          <li>Acesse <strong>Estoque → Produtos</strong> e ative os itens que quer exibir (toggle "Na Vitrine")</li>
          <li>Acesse <strong>Estoque → Aparelhos</strong> e faça o mesmo</li>
          <li>Compartilhe o link com seus clientes!</li>
        </ol>
      </div>
    </div>
  );
};

export default VitrineSettings;
