import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Save, X, Percent } from 'lucide-react';
import api from '../../services/api';
import { toast } from 'react-toastify';

const MachineForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditing = Boolean(id);

  const [formData, setFormData] = useState({
    nome: '',
    taxa_debito: 0,
    taxa_credito_vista: 0,
    taxa_credito_2x: 0,
    taxa_credito_3x: 0,
    taxa_credito_4x: 0,
    taxa_credito_5x: 0,
    taxa_credito_6x: 0,
    taxa_credito_7x: 0,
    taxa_credito_8x: 0,
    taxa_credito_9x: 0,
    taxa_credito_10x: 0,
    taxa_credito_11x: 0,
    taxa_credito_12x: 0
  });
  const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(isEditing);

  useEffect(() => {
    if (isEditing) {
      fetchMachine();
    }
  }, [id]);

  const fetchMachine = async () => {
    try {
      const response = await api.get(`/machines/${id}`);
      const machine = response.data;
      setFormData({
        nome: machine.nome || '',
        taxa_debito: machine.taxa_debito || 0,
        taxa_credito_vista: machine.taxa_credito_vista || 0,
        taxa_credito_2x: machine.taxa_credito_2x || 0,
        taxa_credito_3x: machine.taxa_credito_3x || 0,
        taxa_credito_4x: machine.taxa_credito_4x || 0,
        taxa_credito_5x: machine.taxa_credito_5x || 0,
        taxa_credito_6x: machine.taxa_credito_6x || 0,
        taxa_credito_7x: machine.taxa_credito_7x || 0,
        taxa_credito_8x: machine.taxa_credito_8x || 0,
        taxa_credito_9x: machine.taxa_credito_9x || 0,
        taxa_credito_10x: machine.taxa_credito_10x || 0,
        taxa_credito_11x: machine.taxa_credito_11x || 0,
        taxa_credito_12x: machine.taxa_credito_12x || 0
      });
    } catch (error) {
      console.error('Erro ao carregar maquininha:', error);
      toast.error('Erro ao carregar maquininha');
      navigate('/app/machines');
    } finally {
      setLoadingData(false);
    }
  };

  const handleChange = (field, value) => {
    if (field === 'nome') {
      setFormData({ ...formData, [field]: value });
    } else {
      setFormData({ ...formData, [field]: parseFloat(value) || 0 });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isEditing) {
        await api.put(`/machines/${id}`, formData);
        toast.success('Maquininha atualizada com sucesso!');
      } else {
        await api.post('/machines', formData);
        toast.success('Maquininha cadastrada com sucesso!');
      }
      navigate('/app/tools/machines');
    } catch (error) {
      console.error('Erro ao salvar maquininha:', error);
      toast.error(error.response?.data?.error || 'Erro ao salvar maquininha');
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
            {isEditing ? 'Editar Maquininha' : 'Nova Maquininha'}
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            {isEditing ? 'Atualize as taxas da maquininha' : 'Configure uma nova maquininha de cartão'}
          </p>
        </div>
        <button
          onClick={() => navigate('/app/tools/machines')}
          className="btn-secondary flex items-center gap-2"
        >
          <X className="w-5 h-5" />
          Cancelar
        </button>
      </div>

      <form onSubmit={handleSubmit} className="max-w-4xl">
        <div className="card space-y-6">
          <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200 border-b dark:border-gray-700 pb-2">
            Informações da Maquininha
          </h2>

          <div>
            <label htmlFor="nome" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Nome da Maquininha *
            </label>
            <input
              id="nome"
              type="text"
              required
              value={formData.nome}
              onChange={(e) => handleChange('nome', e.target.value)}
              className="input-field"
              placeholder="Ex: Stone, PagSeguro, Cielo..."
            />
          </div>

          <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200 border-b dark:border-gray-700 pb-2 pt-4">
            Taxas Principais
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                <Percent className="w-4 h-4 inline mr-1" />
                Taxa Débito (%)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={formData.taxa_debito}
                onChange={(e) => handleChange('taxa_debito', e.target.value)}
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                <Percent className="w-4 h-4 inline mr-1" />
                Taxa Crédito à Vista (%)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={formData.taxa_credito_vista}
                onChange={(e) => handleChange('taxa_credito_vista', e.target.value)}
                className="input-field"
              />
            </div>
          </div>

          <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200 border-b dark:border-gray-700 pb-2 pt-4">
            Taxas Crédito Parcelado
          </h2>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {[2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((parcela) => (
              <div key={parcela}>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {parcela}x (%)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData[`taxa_credito_${parcela}x`]}
                  onChange={(e) => handleChange(`taxa_credito_${parcela}x`, e.target.value)}
                  className="input-field"
                />
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t dark:border-gray-700">
            <button
              type="button"
              onClick={() => navigate('/app/tools/machines')}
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

export default MachineForm;
