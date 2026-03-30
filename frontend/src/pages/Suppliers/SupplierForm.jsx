import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Save, X, MapPin, Loader2 } from 'lucide-react';
import api from '../../services/api';
import { toast } from 'react-toastify';
import useCep from '../../hooks/useCep';


const SupplierForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditing = Boolean(id);

  const [formData, setFormData] = useState({
    nome: '',
    cnpj: '',
    email: '',
    telefone: '',
    endereco: '',
    numero: '',
    complemento: '',
    bairro: '',
    cidade: '',
    estado: '',
    cep: '',
    contato_nome: '',
    contato_telefone: '',
    observacoes: ''
  });
  const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(isEditing);

  useEffect(() => {
    if (isEditing) {
      fetchSupplier();
    }
  }, [id]);

  const fetchSupplier = async () => {
    try {
      const response = await api.get(`/suppliers/${id}`);
      const supplier = response.data;
      setFormData({
        nome: supplier.nome || '',
        cnpj: supplier.cnpj || '',
        email: supplier.email || '',
        telefone: supplier.telefone || '',
        endereco: supplier.endereco || '',
        numero: supplier.numero || '',
        complemento: supplier.complemento || '',
        bairro: supplier.bairro || '',
        cidade: supplier.cidade || '',
        estado: supplier.estado || '',
        cep: supplier.cep || '',
        contato_nome: supplier.contato_nome || '',
        contato_telefone: supplier.contato_telefone || '',
        observacoes: supplier.observacoes || ''
      });
    } catch (error) {
      console.error('Erro ao carregar fornecedor:', error);
      toast.error('Erro ao carregar fornecedor');
      navigate('/app/suppliers');
    } finally {
      setLoadingData(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  // Hook de busca automática por CEP
  const onCepSuccess = useCallback((addr) => {
    setFormData(f => ({ ...f, endereco: addr.endereco, bairro: addr.bairro, cidade: addr.cidade, estado: addr.estado }));
    toast.success('Endereço preenchido automaticamente!');
  }, []);
  const { buscandoCep, cepErro, buscarCep } = useCep(onCepSuccess);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isEditing) {
        await api.put(`/suppliers/${id}`, formData);
        toast.success('Fornecedor atualizado com sucesso!');
      } else {
        await api.post('/suppliers', formData);
        toast.success('Fornecedor cadastrado com sucesso!');
      }
      navigate('/app/suppliers');
    } catch (error) {
      console.error('Erro ao salvar fornecedor:', error);
      toast.error(error.response?.data?.error || 'Erro ao salvar fornecedor');
    } finally {
      setLoading(false);
    }
  };

  if (loadingData) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">
            {isEditing ? 'Editar Fornecedor' : 'Novo Fornecedor'}
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            {isEditing ? 'Atualize os dados do fornecedor' : 'Cadastre um novo fornecedor'}
          </p>
        </div>
        <button
          onClick={() => navigate('/app/suppliers')}
          className="btn-secondary flex items-center gap-2"
        >
          <X className="w-5 h-5" />
          Cancelar
        </button>
      </div>

      <form onSubmit={handleSubmit} className="max-w-4xl">
        <div className="card space-y-6">
          <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200 border-b dark:border-gray-700 pb-2">
            Informações do Fornecedor
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="nome" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Nome *
              </label>
              <input
                id="nome"
                name="nome"
                type="text"
                required
                value={formData.nome}
                onChange={handleChange}
                className="input-field"
                placeholder="Nome do fornecedor"
              />
            </div>

            <div>
              <label htmlFor="cnpj" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                CNPJ
              </label>
              <input
                id="cnpj"
                name="cnpj"
                type="text"
                value={formData.cnpj}
                onChange={handleChange}
                className="input-field"
                placeholder="00.000.000/0000-00"
              />
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                className="input-field"
                placeholder="email@fornecedor.com"
              />
            </div>

            <div>
              <label htmlFor="telefone" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Telefone
              </label>
              <input
                id="telefone"
                name="telefone"
                type="text"
                value={formData.telefone}
                onChange={handleChange}
                className="input-field"
                placeholder="(00) 00000-0000"
              />
            </div>

          {/* ─── Seção de Endereço com CEP primeiro ─── */}
            <div className="md:col-span-2">
              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-4 space-y-4">
                <div className="flex items-center gap-2 mb-1">
                  <MapPin className="w-4 h-4 text-blue-600" />
                  <span className="text-sm font-semibold text-blue-700 dark:text-blue-400">Endereço — digite o CEP para preencher automaticamente</span>
                </div>

                {/* Linha 1: CEP + Cidade + Estado */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label htmlFor="cep" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">CEP</label>
                    <div className="relative">
                      <input
                        id="cep" name="cep" type="text"
                        value={formData.cep}
                        onChange={(e) => {
                          handleChange(e);
                          buscarCep(e.target.value);
                        }}
                        className={`input-field pr-9 ${cepErro ? 'border-red-400' : ''}`}
                        placeholder="00000-000"
                        maxLength={9}
                      />
                      {buscandoCep && (
                        <Loader2 className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-500 animate-spin" />
                      )}
                    </div>
                    {cepErro && <p className="text-xs text-red-500 mt-1">{cepErro}</p>}
                  </div>

                  <div>
                    <label htmlFor="cidade" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Cidade</label>
                    <input id="cidade" name="cidade" type="text" value={formData.cidade} onChange={handleChange}
                      className="input-field" placeholder="Cidade" />
                  </div>

                  <div>
                    <label htmlFor="estado" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Estado (UF)</label>
                    <input id="estado" name="estado" type="text" value={formData.estado} onChange={handleChange}
                      className="input-field" placeholder="UF" maxLength={2} />
                  </div>
                </div>

                {/* Linha 2: Logradouro + Número */}
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  <div className="sm:col-span-3">
                    <label htmlFor="endereco" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Logradouro</label>
                    <input id="endereco" name="endereco" type="text" value={formData.endereco} onChange={handleChange}
                      className="input-field" placeholder="Rua, Avenida..." />
                  </div>
                  <div>
                    <label htmlFor="numero" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Número</label>
                    <input id="numero" name="numero" type="text" value={formData.numero} onChange={handleChange}
                      className="input-field" placeholder="Ex: 10" />
                  </div>
                </div>

                {/* Linha 3: Bairro + Complemento */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="bairro" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Bairro</label>
                    <input id="bairro" name="bairro" type="text" value={formData.bairro} onChange={handleChange}
                      className="input-field" placeholder="Bairro" />
                  </div>
                  <div>
                    <label htmlFor="complemento" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Complemento</label>
                    <input id="complemento" name="complemento" type="text" value={formData.complemento} onChange={handleChange}
                      className="input-field" placeholder="Próximo a..., Apto, Bloco..." />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200 border-b dark:border-gray-700 pb-2 pt-4">
            Contato
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="contato_nome" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Nome do Contato
              </label>
              <input
                id="contato_nome"
                name="contato_nome"
                type="text"
                value={formData.contato_nome}
                onChange={handleChange}
                className="input-field"
                placeholder="Nome do responsável"
              />
            </div>

            <div>
              <label htmlFor="contato_telefone" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Telefone do Contato
              </label>
              <input
                id="contato_telefone"
                name="contato_telefone"
                type="text"
                value={formData.contato_telefone}
                onChange={handleChange}
                className="input-field"
                placeholder="(00) 00000-0000"
              />
            </div>

            <div className="md:col-span-2">
              <label htmlFor="observacoes" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Observações
              </label>
              <textarea
                id="observacoes"
                name="observacoes"
                rows={4}
                value={formData.observacoes}
                onChange={handleChange}
                className="input-field resize-none"
                placeholder="Observações adicionais..."
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t dark:border-gray-700">
            <button
              type="button"
              onClick={() => navigate('/app/suppliers')}
              className="btn-secondary"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className="btn-primary flex items-center gap-2"
            >
              <Save className="w-5 h-5" />
              {loading ? 'Salvando...' : (isEditing ? 'Atualizar' : 'Cadastrar')}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default SupplierForm;
