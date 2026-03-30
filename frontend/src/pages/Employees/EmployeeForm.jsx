import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Save, X, Eye, EyeOff } from 'lucide-react';
import api from '../../services/api';
import { toast } from 'react-toastify';

const EmployeeForm = () => {
  const [formData, setFormData] = useState({
    nome: '',
    email: '',
    funcao: 'vendedor',
    senha: '',
  });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await api.post('/employees', formData);
      toast.success('Funcionário cadastrado com sucesso!');
      navigate('/app/employees');
    } catch (error) {
      console.error('Erro ao cadastrar funcionário:', error);
      toast.error(error.response?.data?.error || 'Erro ao cadastrar funcionário');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Novo Funcionário</h1>
          <p className="text-gray-600 mt-1">Cadastre um novo membro da equipe</p>
        </div>
        <button
          onClick={() => navigate('/app/employees')}
          className="btn-secondary flex items-center gap-2"
        >
          <X className="w-5 h-5" />
          Cancelar
        </button>
      </div>

      <form onSubmit={handleSubmit} className="max-w-2xl">
        <div className="card space-y-4">
          <div>
            <label htmlFor="nome" className="block text-sm font-medium text-gray-700 mb-2">
              Nome Completo *
            </label>
            <input
              id="nome"
              name="nome"
              type="text"
              required
              value={formData.nome}
              onChange={handleChange}
              className="input-field"
              placeholder="João Silva"
            />
          </div>

          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
              Email *
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              value={formData.email}
              onChange={handleChange}
              className="input-field"
              placeholder="joao@exemplo.com"
            />
          </div>

          <div>
            <label htmlFor="funcao" className="block text-sm font-medium text-gray-700 mb-2">
              Função *
            </label>
            <select
              id="funcao"
              name="funcao"
              required
              value={formData.funcao}
              onChange={handleChange}
              className="input-field"
            >
              <option value="vendedor">Vendedor</option>
              <option value="tecnico">Técnico</option>
              <option value="gerente">Gerente</option>
            </select>
          </div>

          <div>
            <label htmlFor="senha" className="block text-sm font-medium text-gray-700 mb-2">
              Senha de Acesso
            </label>
            <div className="relative">
              <input
                id="senha"
                name="senha"
                type={showPassword ? 'text' : 'password'}
                value={formData.senha}
                onChange={handleChange}
                className="input-field pr-10"
                placeholder="Deixe em branco se não precisar de login"
                minLength={6}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Se definida, o funcionário poderá fazer login no sistema. Mínimo 6 caracteres.
            </p>
          </div>
        </div>

        <div className="flex gap-4 mt-6">
          <button
            type="submit"
            disabled={loading}
            className="btn-primary flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
            ) : (
              <>
                <Save className="w-5 h-5" />
                Cadastrar Funcionário
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => navigate('/app/employees')}
            className="btn-secondary"
          >
            Cancelar
          </button>
        </div>
      </form>
    </div>
  );
};

export default EmployeeForm;


