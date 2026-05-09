import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useStore } from '../../context/StoreContext';
import { Menu, Sun, Moon, User, Clock, Store, Bell } from 'lucide-react';
import SystemNotifications from '../SystemNotifications';

const Header = ({ toggleSidebar }) => {
  const { user, isBlocked } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { storeSettings } = useStore();

  const getDaysRemaining = () => {
    if (!user?.trial_ends_at) return null;
    const trialEnd = new Date(user.trial_ends_at);
    const now = new Date();
    const diff = Math.ceil((trialEnd - now) / (1000 * 60 * 60 * 24));
    return diff > 0 ? diff : 0;
  };

  const daysRemaining = getDaysRemaining();
  const isTrial = user?.status === 'trial';
  const showTrialBanner = isTrial && daysRemaining !== null;
  const storeName = storeSettings?.nome_loja;
  const logoUrl = storeSettings?.logo_url;

  return (
    <header className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 px-4 lg:px-6 py-4 sticky top-0 z-30">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={toggleSidebar}
            className="lg:hidden p-2 rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition"
          >
            <Menu className="w-6 h-6" />
          </button>
          
          {storeName && (
            <div className="hidden lg:flex items-center gap-2">
              {logoUrl ? (
                <img 
                  src={logoUrl} 
                  alt={storeName} 
                  className="h-8 w-8 object-contain rounded-lg"
                />
              ) : (
                <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-blue-600 rounded-lg flex items-center justify-center">
                  <Store className="w-4 h-4 text-white" />
                </div>
              )}
              <span className="font-semibold text-gray-900 dark:text-white">{storeName}</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-3">
          {showTrialBanner && (
            <div className="hidden sm:flex items-center gap-2 bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 px-4 py-2 rounded-xl text-sm font-medium">
              <Clock className="w-4 h-4" />
              <span>{daysRemaining} dias de teste restantes</span>
            </div>
          )}

          <button
            id="themeToggle"
            aria-label="Alternar Tema"
            onClick={toggleTheme}
            className="p-2.5 rounded-xl text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition"
            title={isDark ? 'Modo Claro' : 'Modo Escuro'}
          >
            {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>

          <SystemNotifications />

          <div className="flex items-center gap-3 pl-3 border-l border-gray-200 dark:border-gray-700">
            <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-blue-600 rounded-xl flex items-center justify-center text-white font-semibold shadow-lg shadow-primary-500/20">
              {user?.nome?.charAt(0)?.toUpperCase() || <User className="w-5 h-5" />}
            </div>
            <div className="hidden md:block">
              <p className="text-sm font-semibold text-gray-900 dark:text-white truncate max-w-[150px]">
                {user?.nome || 'Usuário'}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {user?.status === 'ativo' ? (
                  <span className="text-green-600 dark:text-green-400">Conta Ativa</span>
                ) : user?.status === 'trial' ? (
                  <span className="text-amber-600 dark:text-amber-400">Período de Teste</span>
                ) : user?.status === 'bloqueado' || user?.status === 'cancelado' ? (
                  <span className="text-red-600 dark:text-red-400">Bloqueado</span>
                ) : (
                  <span className="text-gray-500">{user?.status || 'trial'}</span>
                )}
              </p>
            </div>
          </div>
        </div>
      </div>

      {showTrialBanner && daysRemaining <= 3 && (
        <div className="mt-3 sm:hidden">
          <div className="flex items-center justify-between bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 px-4 py-3 rounded-xl text-sm">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4" />
              <span>{daysRemaining} dias restantes</span>
            </div>
            <a 
              href="https://wa.me/5584987049879?text=Ol%C3%A1%2C%20quero%20ativar%20minha%20conta%20A2-PDV"
              target="_blank"
              rel="noopener noreferrer"
              className="text-amber-800 dark:text-amber-300 font-semibold hover:underline"
            >
              Ativar
            </a>
          </div>
        </div>
      )}
    </header>
  );
};

export default Header;
