import { useState, useEffect, useRef } from 'react';
import { toast } from 'react-toastify';
import { Save, Upload, Store, Palette, FileText, Building2, Clock, Share2, MessageCircle } from 'lucide-react';
import api from '../../services/api';
import { useStore } from '../../context/StoreContext';

const StoreSettings = () => {
  const { updateLogo, updateSettings: updateStoreContext } = useStore();
  const [settings, setSettings] = useState({
    nome_loja: '',
    logo_url: '',
    endereco: '',
    telefone: '',
    email_contato: '',
    cor_primaria: '#0066cc',
    cor_secundaria: '#004499',
    mensagem_recibo: '',
    cnpj: '',
    inscricao_estadual: '',
    horario_funcionamento: '',
    redes_sociais: {},
    msg_whatsapp: {
      aguardando: 'Olá {nome_cliente}, o orçamento da sua OS {numero_os} ({aparelho}) está aguardando aprovação. Valor: {valor_total}.',
      aprovado: 'Olá {nome_cliente}, o orçamento da sua OS {numero_os} foi aprovado! Já estamos providenciando o reparo.',
      concluido: 'Olá {nome_cliente}, temos boas notícias! Seu aparelho {aparelho} (OS {numero_os}) está pronto para retirada.'
    }
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await api.get('/settings');
      const data = response.data;
      if (data.redes_sociais && typeof data.redes_sociais === 'string') {
        try {
          data.redes_sociais = JSON.parse(data.redes_sociais);
        } catch {
          data.redes_sociais = {};
        }
      }
      if (data.msg_whatsapp && typeof data.msg_whatsapp === 'string') {
        try {
          data.msg_whatsapp = JSON.parse(data.msg_whatsapp);
        } catch {
          data.msg_whatsapp = settings.msg_whatsapp; // keep defaults
        }
      } else if (!data.msg_whatsapp) {
        data.msg_whatsapp = settings.msg_whatsapp;
      }
      setSettings(data);
    } catch (error) {
      console.error('Erro ao buscar configurações:', error);
      toast.error('Erro ao carregar configurações');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setSettings(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSocialChange = (platform, value) => {
    setSettings(prev => ({
      ...prev,
      redes_sociais: {
        ...prev.redes_sociais,
        [platform]: value
      }
    }));
  };

  const handleWhatsappChange = (statusKey, value) => {
    setSettings(prev => ({
      ...prev,
      msg_whatsapp: {
        ...prev.msg_whatsapp,
        [statusKey]: value
      }
    }));
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Por favor, selecione uma imagem válida');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      toast.error('A imagem deve ter no máximo 2MB');
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('image', file);  // multer espera o campo 'image'
      
      const uploadResponse = await api.post('/upload/image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      const logoUrl = uploadResponse.data.url;
      setSettings(prev => ({ ...prev, logo_url: logoUrl }));
      updateLogo(logoUrl);
      
      toast.success('Logo atualizada com sucesso!');
    } catch (error) {
      console.error('Erro ao fazer upload:', error);
      toast.error('Erro ao fazer upload da logo');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    
    try {
      await api.put('/settings', settings);
      updateStoreContext(settings);
      toast.success('Configurações salvas com sucesso!');
    } catch (error) {
      console.error('Erro ao salvar:', error);
      toast.error('Erro ao salvar configurações');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Configurações da Loja</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">Personalize sua loja e suas preferências</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="card">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-primary-100 dark:bg-primary-900/30 rounded-lg">
              <Store className="w-5 h-5 text-primary-600 dark:text-primary-400" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Informações Básicas</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Logo da Loja
              </label>
              <div className="flex items-center gap-6">
                <div className="w-24 h-24 bg-gray-100 dark:bg-gray-800 rounded-xl flex items-center justify-center overflow-hidden border-2 border-dashed border-gray-300 dark:border-gray-600">
                  {settings.logo_url ? (
                    <img 
                      src={settings.logo_url} 
                      alt="Logo" 
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <Store className="w-10 h-10 text-gray-400" />
                  )}
                </div>
                <div>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleLogoUpload}
                    accept="image/*"
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    className="btn-secondary flex items-center gap-2"
                  >
                    {uploading ? (
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary-600"></div>
                    ) : (
                      <Upload className="w-4 h-4" />
                    )}
                    {uploading ? 'Enviando...' : 'Enviar Logo'}
                  </button>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">PNG, JPG ou WEBP. Máximo 2MB.</p>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Nome da Loja
              </label>
              <input
                type="text"
                name="nome_loja"
                value={settings.nome_loja}
                onChange={handleChange}
                className="input-field"
                placeholder="Minha Loja"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                CNPJ
              </label>
              <input
                type="text"
                name="cnpj"
                value={settings.cnpj}
                onChange={handleChange}
                className="input-field"
                placeholder="00.000.000/0000-00"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Inscrição Estadual
              </label>
              <input
                type="text"
                name="inscricao_estadual"
                value={settings.inscricao_estadual}
                onChange={handleChange}
                className="input-field"
                placeholder="000.000.000.000"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Telefone
              </label>
              <input
                type="tel"
                name="telefone"
                value={settings.telefone}
                onChange={handleChange}
                className="input-field"
                placeholder="(00) 00000-0000"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Email de Contato
              </label>
              <input
                type="email"
                name="email_contato"
                value={settings.email_contato}
                onChange={handleChange}
                className="input-field"
                placeholder="contato@minhaloja.com"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Endereço
              </label>
              <input
                type="text"
                name="endereco"
                value={settings.endereco}
                onChange={handleChange}
                className="input-field"
                placeholder="Rua Exemplo, 123 - Bairro - Cidade/UF"
              />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
              <Palette className="w-5 h-5 text-purple-600 dark:text-purple-400" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Cores e Aparência</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Cor Primária
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  name="cor_primaria"
                  value={settings.cor_primaria}
                  onChange={handleChange}
                  className="w-12 h-12 rounded-lg border border-gray-300 dark:border-gray-600 cursor-pointer"
                />
                <input
                  type="text"
                  value={settings.cor_primaria}
                  onChange={handleChange}
                  name="cor_primaria"
                  className="input-field flex-1"
                  placeholder="#0066cc"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Cor Secundária
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  name="cor_secundaria"
                  value={settings.cor_secundaria}
                  onChange={handleChange}
                  className="w-12 h-12 rounded-lg border border-gray-300 dark:border-gray-600 cursor-pointer"
                />
                <input
                  type="text"
                  value={settings.cor_secundaria}
                  onChange={handleChange}
                  name="cor_secundaria"
                  className="input-field flex-1"
                  placeholder="#004499"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg">
              <Clock className="w-5 h-5 text-green-600 dark:text-green-400" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Horário e Recibo</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Horário de Funcionamento
              </label>
              <input
                type="text"
                name="horario_funcionamento"
                value={settings.horario_funcionamento}
                onChange={handleChange}
                className="input-field"
                placeholder="Seg-Sex: 8h-18h | Sáb: 8h-12h"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Mensagem do Recibo
              </label>
              <input
                type="text"
                name="mensagem_recibo"
                value={settings.mensagem_recibo}
                onChange={handleChange}
                className="input-field"
                placeholder="Obrigado pela preferência!"
              />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
              <Share2 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Redes Sociais</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Instagram
              </label>
              <input
                type="text"
                value={settings.redes_sociais?.instagram || ''}
                onChange={(e) => handleSocialChange('instagram', e.target.value)}
                className="input-field"
                placeholder="@minhaloja"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Facebook
              </label>
              <input
                type="text"
                value={settings.redes_sociais?.facebook || ''}
                onChange={(e) => handleSocialChange('facebook', e.target.value)}
                className="input-field"
                placeholder="facebook.com/minhaloja"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                WhatsApp
              </label>
              <input
                type="text"
                value={settings.redes_sociais?.whatsapp || ''}
                onChange={(e) => handleSocialChange('whatsapp', e.target.value)}
                className="input-field"
                placeholder="(00) 00000-0000"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Website
              </label>
              <input
                type="url"
                value={settings.redes_sociais?.website || ''}
                onChange={(e) => handleSocialChange('website', e.target.value)}
                className="input-field"
                placeholder="https://www.minhaloja.com.br"
              />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg">
              <MessageCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Mensagens Automáticas (WhatsApp)</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Variáveis disponíveis: {'{nome_cliente}, {numero_os}, {aparelho}, {valor_total}'}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Status: Aguardando Aprovação
              </label>
              <textarea
                value={settings.msg_whatsapp?.aguardando || ''}
                onChange={(e) => handleWhatsappChange('aguardando', e.target.value)}
                className="input-field h-24 resize-none"
                placeholder="Olá {nome_cliente}, o orçamento..."
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Status: Aprovado (Em Andamento)
              </label>
              <textarea
                value={settings.msg_whatsapp?.aprovado || ''}
                onChange={(e) => handleWhatsappChange('aprovado', e.target.value)}
                className="input-field h-24 resize-none"
                placeholder="Olá {nome_cliente}, seu orçamento foi aprovado..."
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Status: Concluído (Pronto para Retirada)
              </label>
              <textarea
                value={settings.msg_whatsapp?.concluido || ''}
                onChange={(e) => handleWhatsappChange('concluido', e.target.value)}
                className="input-field h-24 resize-none"
                placeholder="Olá {nome_cliente}, seu aparelho está pronto..."
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="btn-primary flex items-center gap-2 px-6"
          >
            {saving ? (
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
            ) : (
              <Save className="w-5 h-5" />
            )}
            {saving ? 'Salvando...' : 'Salvar Configurações'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default StoreSettings;
