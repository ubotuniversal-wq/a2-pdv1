import { useState, useEffect } from 'react';
import { Settings, Save, Gift, Award, Percent, Calendar } from 'lucide-react';
import api from '../../services/api';
import { toast } from 'react-toastify';

const LoyaltySettings = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [config, setConfig] = useState({
    ativo: false,
    pontos_por_real: 1,
    minimo_resgate: 100,
    validade_pontos_dias: 365,
    bonus_aniversario: 0
  });

  useEffect(() => {
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    try {
      const response = await api.get('/loyalty/config');
      setConfig({
        ativo: response.data.ativo === 1,
        pontos_por_real: response.data.pontos_por_real || 1,
        minimo_resgate: response.data.minimo_resgate || 100,
        validade_pontos_dias: response.data.validade_pontos_dias || 365,
        bonus_aniversario: response.data.bonus_aniversario || 0
      });
    } catch (error) {
      console.error('Erro ao carregar configurações:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.put('/loyalty/config', config);
      toast.success('Configurações salvas com sucesso!');
    } catch (error) {
      toast.error('Erro ao salvar configurações');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="text-center py-8">Carregando...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Programa de Fidelidade</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">Configure o programa de pontos e recompensas</p>
      </div>

      <div className="card">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold flex items-center gap-2 dark:text-gray-100">
            <Settings className="w-5 h-5" />
            Configurações Gerais
          </h2>
          <label className="flex items-center gap-3 cursor-pointer">
            <span className="text-sm text-gray-600 dark:text-gray-400">
              {config.ativo ? 'Ativo' : 'Desativado'}
            </span>
            <div className="relative">
              <input
                type="checkbox"
                checked={config.ativo}
                onChange={(e) => setConfig({ ...config, ativo: e.target.checked })}
                className="sr-only"
              />
              <div className={`w-14 h-8 rounded-full transition-colors ${config.ativo ? 'bg-green-500' : 'bg-gray-300 dark:bg-gray-600'}`}>
                <div className={`absolute top-1 w-6 h-6 bg-white rounded-full shadow transition-transform ${config.ativo ? 'translate-x-7' : 'translate-x-1'}`} />
              </div>
            </div>
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-xl">
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg">
                <Gift className="w-5 h-5 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <h3 className="font-medium dark:text-gray-100">Pontos por Real</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">Quantos pontos o cliente ganha por R$ 1 gasto</p>
              </div>
            </div>
            <input
              type="number"
              min="0.1"
              step="0.1"
              value={config.pontos_por_real}
              onChange={(e) => setConfig({ ...config, pontos_por_real: parseFloat(e.target.value) || 0 })}
              className="input-field"
            />
          </div>

          <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-xl">
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                <Award className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <h3 className="font-medium dark:text-gray-100">Mínimo para Resgate</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">Pontos mínimos para resgatar prêmios</p>
              </div>
            </div>
            <input
              type="number"
              min="1"
              value={config.minimo_resgate}
              onChange={(e) => setConfig({ ...config, minimo_resgate: parseInt(e.target.value) || 0 })}
              className="input-field"
            />
          </div>

          <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-xl">
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2 bg-orange-100 dark:bg-orange-900/30 rounded-lg">
                <Calendar className="w-5 h-5 text-orange-600 dark:text-orange-400" />
              </div>
              <div>
                <h3 className="font-medium dark:text-gray-100">Validade dos Pontos</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">Dias até os pontos expirarem (0 = sem validade)</p>
              </div>
            </div>
            <input
              type="number"
              min="0"
              value={config.validade_pontos_dias}
              onChange={(e) => setConfig({ ...config, validade_pontos_dias: parseInt(e.target.value) || 0 })}
              className="input-field"
            />
          </div>

          <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-xl">
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
                <Percent className="w-5 h-5 text-purple-600 dark:text-purple-400" />
              </div>
              <div>
                <h3 className="font-medium dark:text-gray-100">Bônus de Aniversário</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">Pontos extras no aniversário do cliente</p>
              </div>
            </div>
            <input
              type="number"
              min="0"
              value={config.bonus_aniversario}
              onChange={(e) => setConfig({ ...config, bonus_aniversario: parseInt(e.target.value) || 0 })}
              className="input-field"
            />
          </div>
        </div>

        <div className="mt-6">
          <button
            onClick={handleSave}
            disabled={saving}
            className="btn-primary flex items-center gap-2"
          >
            <Save className="w-5 h-5" />
            {saving ? 'Salvando...' : 'Salvar Configurações'}
          </button>
        </div>
      </div>

      <div className="card bg-blue-50 dark:bg-blue-900/20">
        <h3 className="font-semibold text-blue-800 dark:text-blue-300 mb-2">Como funciona</h3>
        <ul className="text-sm text-blue-700 dark:text-blue-400 space-y-1">
          <li>Clientes acumulam pontos automaticamente ao fazer compras.</li>
          <li>Os pontos podem ser trocados por prêmios configurados na aba "Prêmios".</li>
          <li>Clientes atingem níveis (Bronze, Prata, Ouro, Diamante) conforme acumulam pontos.</li>
          <li>Configure a validade para incentivar os clientes a usarem os pontos.</li>
        </ul>
      </div>
    </div>
  );
};

export default LoyaltySettings;
