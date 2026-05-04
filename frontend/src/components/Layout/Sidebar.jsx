import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useStore } from '../../context/StoreContext';
import { usePermissions } from '../../hooks/usePermissions';
import {
  LayoutDashboard, ShoppingCart, Package, Users, UserCircle,
  DollarSign, LogOut, ChevronDown, ChevronLeft, ChevronRight,
  X, Shield, ShieldCheck, Tag, Plus, List, HelpCircle, MessageCircle,
  Smartphone, Settings, Truck, Wrench, CreditCard, QrCode,
  FileText, Store, Receipt, CalendarCheck, Gift
} from 'lucide-react';



const SIDEBAR_COLLAPSED_KEY = 'a2tech_sidebar_collapsed';

const Sidebar = ({ isOpen, setIsOpen, isCollapsed, setIsCollapsed }) => {
  const location = useLocation();
  const { logout, isAdmin } = useAuth();
  const { isDark } = useTheme();
  const { storeSettings } = useStore();
  const perms = usePermissions();
  const [expandedMenus, setExpandedMenus] = useState({});
  const [hoveredItem, setHoveredItem] = useState(null);

  useEffect(() => {
    const saved = localStorage.getItem(SIDEBAR_COLLAPSED_KEY);
    if (saved !== null) setIsCollapsed(JSON.parse(saved));
  }, [setIsCollapsed]);

  const toggleCollapsed = () => {
    const newValue = !isCollapsed;
    setIsCollapsed(newValue);
    localStorage.setItem(SIDEBAR_COLLAPSED_KEY, JSON.stringify(newValue));
  };

  const toggleMenu = (menu) => {
    if (isCollapsed) return;
    setExpandedMenus(prev => ({ ...prev, [menu]: !prev[menu] }));
  };

  // Filtrar menus de acordo com as permissões
  const allMenuItems = [
    { title: 'Dashboard', icon: LayoutDashboard, path: '/app/dashboard' },
    {
      title: 'Vendas', icon: ShoppingCart,
      submenu: [
        { title: 'Nova Venda', icon: Plus, path: '/app/sales/new' },
        { title: 'Listar Vendas', icon: List, path: '/app/sales' },
      ]
    },
    perms.podeGerenciarEstoque && {
      title: 'Estoque', icon: Package,
      submenu: [
        { title: 'Produtos', icon: Package, path: '/app/stock' },
        { title: 'Adicionar Produto', icon: Plus, path: '/app/stock/new' },
        { title: 'Categorias', icon: Tag, path: '/app/stock/categories' },
      ]
    },
    perms.podeVerAparelhos && {
      title: 'Aparelhos', icon: Smartphone,
      submenu: [
        { title: 'Lista de Aparelhos', icon: List, path: '/app/devices' },
        { title: 'Lançar Aparelho', icon: Plus, path: '/app/devices/new' },
      ]
    },
    { title: 'Clientes', icon: UserCircle, path: '/app/clients' },
    perms.podeVerFornecedores && { title: 'Fornecedores', icon: Truck, path: '/app/suppliers' },
    perms.podeGerenciarFuncionarios && {
      title: 'Funcionários', icon: Users,
      submenu: [
        { title: 'Lista', icon: Users, path: '/app/employees' },
        { title: 'Adicionar', icon: Plus, path: '/app/employees/new' },
      ]
    },
    {
      title: 'Ordens de Serviço', icon: Wrench,
      submenu: [
        { title: 'Nova OS', icon: Plus, path: '/app/service-orders/new' },
        { title: 'Listar OS', icon: List, path: '/app/service-orders' },
        { title: 'Catálogo de Serviços', icon: Tag, path: '/app/service-orders/services' },
      ]
    },
    { title: 'Agenda', icon: CalendarCheck, path: '/app/tasks' },
    {
      title: 'Fidelidade', icon: Gift,
      submenu: [
        { title: 'Clientes / Pontos', icon: Users, path: '/app/loyalty' },
        { title: 'Prêmios', icon: Gift, path: '/app/loyalty/rewards' },
        { title: 'Configurações', icon: Settings, path: '/app/loyalty/settings' },
      ]
    },
    perms.podeVerFinanceiro && {
      title: 'Financeiro', icon: DollarSign,
      submenu: [
        { title: 'Resumo', icon: DollarSign, path: '/app/financial' },
        { title: 'Fechamento de Caixa', icon: List, path: '/app/financial/cash-closing' },
        { title: 'Contas a Pagar', icon: FileText, path: '/app/financial/bills' },
      ]
    },
    perms.podeVerRelatorios && {
      title: 'Ferramentas', icon: Settings,
      submenu: [
        { title: 'Garantias', icon: Shield, path: '/app/tools/warranties' },
        { title: 'Formas de Pagamento', icon: CreditCard, path: '/app/tools/payment-methods' },
        { title: 'Maquininhas', icon: Smartphone, path: '/app/tools/machines' },
        { title: 'Gerador PIX', icon: QrCode, path: '/app/tools/pix-generator' },
        { title: 'Relatórios', icon: FileText, path: '/app/tools/reports' },
      ]
    },
    perms.podeAcessarConfiguracoes && { title: 'Configurações', icon: Settings, path: '/app/settings' },
    { title: 'Garantias', icon: ShieldCheck, path: '/app/garantias' },
    perms.podeAcessarConfiguracoes && { title: 'Fiscal', icon: Receipt, path: '/app/fiscal' },
    perms.podeVerVitrine && { title: 'Vitrine', icon: Store, path: '/app/vitrine' },
  ].filter(Boolean);

  const menuItems = allMenuItems;

  if (isAdmin()) menuItems.push({ title: 'Painel Admin', icon: Shield, path: '/app/admin' });

  const isActive = (path) => location.pathname === path;
  const isMenuActive = (submenu) => submenu?.some(item => location.pathname === item.path);
  const storeName = storeSettings?.nome_loja || 'A2-PDV';
  const logoUrl = storeSettings?.logo_url;

  const Tooltip = ({ children, text }) => {
    if (!isCollapsed) return children;
    return (
      <div className="relative">
        {children}
        {hoveredItem === text && (
          <div className="absolute left-full ml-2 top-1/2 -translate-y-1/2 z-50 px-2.5 py-1.5 bg-gray-900 dark:bg-gray-700 text-white text-xs rounded-lg whitespace-nowrap shadow-lg pointer-events-none">
            {text}
            <div className="absolute right-full top-1/2 -translate-y-1/2 border-4 border-transparent border-r-gray-900 dark:border-r-gray-700" />
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      {isOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 lg:hidden backdrop-blur-sm" onClick={() => setIsOpen(false)} />
      )}

      <aside className={`
        fixed top-0 left-0 z-50 h-screen
        ${isCollapsed ? 'w-16' : 'w-60'}
        bg-white dark:bg-gray-900 shadow-xl dark:shadow-gray-900/50
        transform transition-all duration-300 ease-in-out
        lg:translate-x-0 lg:static
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        flex flex-col
      `}>

        {/* Logo */}
        <div className={`flex items-center ${isCollapsed ? 'justify-center' : 'justify-between'} px-3 py-3 border-b border-gray-100 dark:border-gray-800`}>
          {!isCollapsed && (
            <div className="flex items-center gap-2">
              {logoUrl
                ? <img src={logoUrl} alt={storeName} className="h-8 w-8 object-contain rounded-lg" onError={e => { e.target.style.display='none'; }} />
                : <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-blue-600 rounded-lg flex items-center justify-center"><Smartphone className="w-4 h-4 text-white" /></div>
              }
              <div>
                <h1 className="text-sm font-bold text-gray-900 dark:text-white truncate max-w-[120px]">{storeName}</h1>
                <p className="text-xs text-gray-400">Sistema de Gestão</p>
              </div>
            </div>
          )}
          {isCollapsed && (
            logoUrl
              ? <img src={logoUrl} alt={storeName} className="h-8 w-8 object-contain rounded-lg" />
              : <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-blue-600 rounded-lg flex items-center justify-center"><Smartphone className="w-4 h-4 text-white" /></div>
          )}
          <button onClick={() => setIsOpen(false)} className="lg:hidden text-gray-400 hover:text-gray-600 p-1"><X className="w-5 h-5" /></button>
        </div>

        {/* Toggle collapse */}
        <button onClick={toggleCollapsed}
          className="hidden lg:flex items-center justify-center mx-auto my-1.5 p-1.5 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all">
          {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto px-2 pb-2 space-y-0.5">
          {menuItems.map((item, index) => (
            <div key={index}>
              {item.submenu ? (
                <div>
                  <Tooltip text={item.title}>
                    <button
                      onClick={() => toggleMenu(item.title)}
                      onMouseEnter={() => setHoveredItem(item.title)}
                      onMouseLeave={() => setHoveredItem(null)}
                      className={`flex items-center ${isCollapsed ? 'justify-center' : 'justify-between'} w-full px-2.5 py-2 rounded-lg transition-all text-sm
                        ${isMenuActive(item.submenu)
                          ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400 font-medium'
                          : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'}`}>
                      <div className="flex items-center gap-2.5">
                        <item.icon className="w-4 h-4 flex-shrink-0" />
                        {!isCollapsed && <span>{item.title}</span>}
                      </div>
                      {!isCollapsed && <ChevronDown className={`w-3.5 h-3.5 transition-transform ${expandedMenus[item.title] ? 'rotate-180' : ''}`} />}
                    </button>
                  </Tooltip>
                  {!isCollapsed && (
                    <div className={`overflow-hidden transition-all duration-200 ${expandedMenus[item.title] ? 'max-h-96 mt-0.5' : 'max-h-0'}`}>
                      <div className="ml-3 pl-3 border-l border-gray-200 dark:border-gray-700 space-y-0.5">
                        {item.submenu.map((sub, si) => (
                          <Link key={si} to={sub.path} onClick={() => setIsOpen(false)}
                            className={`flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs transition-all
                              ${isActive(sub.path)
                                ? 'bg-primary-100 dark:bg-primary-900/40 text-primary-700 dark:text-primary-400 font-medium'
                                : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'}`}>
                            <sub.icon className="w-3.5 h-3.5" />
                            <span>{sub.title}</span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <Tooltip text={item.title}>
                  <Link to={item.path} onClick={() => setIsOpen(false)}
                    onMouseEnter={() => setHoveredItem(item.title)}
                    onMouseLeave={() => setHoveredItem(null)}
                    className={`flex items-center ${isCollapsed ? 'justify-center' : ''} gap-2.5 px-2.5 py-2 rounded-lg transition-all text-sm
                      ${isActive(item.path)
                        ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400 font-medium'
                        : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'}`}>
                    <item.icon className="w-4 h-4 flex-shrink-0" />
                    {!isCollapsed && <span>{item.title}</span>}
                  </Link>
                </Tooltip>
              )}
            </div>
          ))}
        </nav>

        {/* Footer */}
        <div className="border-t border-gray-100 dark:border-gray-800 px-2 py-1.5 space-y-0.5">
          <Tooltip text="Suporte WhatsApp">
            <a href="https://wa.me/5584987049879?text=Ol%C3%A1%2C%20preciso%20de%20ajuda%20com%20o%20A2-PDV"
              target="_blank" rel="noopener noreferrer"
              onMouseEnter={() => setHoveredItem('Suporte WhatsApp')}
              onMouseLeave={() => setHoveredItem(null)}
              className={`flex items-center ${isCollapsed ? 'justify-center' : ''} gap-2.5 px-2.5 py-2 rounded-lg text-sm text-gray-600 dark:text-gray-300 hover:bg-green-50 dark:hover:bg-green-900/20 hover:text-green-700 transition-all`}>
              <MessageCircle className="w-4 h-4 flex-shrink-0" />
              {!isCollapsed && <span>Suporte WhatsApp</span>}
            </a>
          </Tooltip>
          <Tooltip text="Central de Ajuda">
            <Link to="/app/help" onClick={() => setIsOpen(false)}
              onMouseEnter={() => setHoveredItem('Central de Ajuda')}
              onMouseLeave={() => setHoveredItem(null)}
              className={`flex items-center ${isCollapsed ? 'justify-center' : ''} gap-2.5 px-2.5 py-2 rounded-lg text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 w-full transition-all`}>
              <HelpCircle className="w-4 h-4 flex-shrink-0" />
              {!isCollapsed && <span>Central de Ajuda</span>}
            </Link>
          </Tooltip>
          <Tooltip text="Sair">
            <button onClick={logout}
              onMouseEnter={() => setHoveredItem('Sair')}
              onMouseLeave={() => setHoveredItem(null)}
              className={`flex items-center ${isCollapsed ? 'justify-center' : ''} gap-2.5 px-2.5 py-2 rounded-lg text-sm text-red-500 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 w-full transition-all`}>
              <LogOut className="w-4 h-4 flex-shrink-0" />
              {!isCollapsed && <span>Sair</span>}
            </button>
          </Tooltip>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
