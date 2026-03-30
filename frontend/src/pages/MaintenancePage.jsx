import { Wrench, Clock, RefreshCw } from 'lucide-react';

const MaintenancePage = ({ message }) => {
  const handleRefresh = () => {
    window.location.reload();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8 text-center">
        <div className="w-20 h-20 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <Wrench className="w-10 h-10 text-orange-600 animate-pulse" />
        </div>
        
        <h1 className="text-2xl font-bold text-gray-900 mb-4">
          Sistema em Manutenção
        </h1>
        
        <p className="text-gray-600 mb-6">
          {message || 'Estamos realizando melhorias no sistema. Por favor, aguarde alguns instantes e tente novamente.'}
        </p>
        
        <div className="flex items-center justify-center gap-2 text-sm text-gray-500 mb-6">
          <Clock className="w-4 h-4" />
          <span>Voltaremos em breve</span>
        </div>
        
        <button
          onClick={handleRefresh}
          className="inline-flex items-center gap-2 px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
          Tentar Novamente
        </button>
        
        <p className="mt-6 text-xs text-gray-400">
          Se o problema persistir, entre em contato com o suporte.
        </p>
      </div>
    </div>
  );
};

export default MaintenancePage;
