import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { StoreProvider } from './context/StoreContext';
import ProtectedRoute from './components/ProtectedRoute';
import MainLayout from './components/Layout/MainLayout';
import MaintenancePage from './pages/MaintenancePage';
import api from './services/api';

import LandingPage from './pages/LandingPage';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import ClientsList from './pages/Clients/ClientsList';
import SalesList from './pages/Sales/SalesList';
import SaleForm from './pages/Sales/SaleForm';
import StockList from './pages/Stock/StockList';
import StockForm from './pages/Stock/StockForm';
import CategoriesList from './pages/Stock/CategoriesList';
import EmployeesList from './pages/Employees/EmployeesList';
import EmployeeForm from './pages/Employees/EmployeeForm';
import FinancialDashboard from './pages/Financial/FinancialDashboard';
import CashClosing from './pages/Financial/CashClosing';
import BillsList from './pages/Financial/BillsList';
import ReceivablesList from './pages/Financial/ReceivablesList';
import SuppliersList from './pages/Suppliers/SuppliersList';
import ServiceOrdersList from './pages/ServiceOrders/ServiceOrdersList';
import ServiceOrderForm from './pages/ServiceOrders/ServiceOrderForm';
import ServiceOrderDetail from './pages/ServiceOrders/ServiceOrderDetail';
import WarrantiesList from './pages/Tools/WarrantiesList';
import PaymentMethodsList from './pages/Tools/PaymentMethodsList';
import MachinesList from './pages/Tools/MachinesList';
import PixGenerator from './pages/Tools/PixGenerator';
import ReportsList from './pages/Tools/ReportsList';
import AdminPanel from './pages/Admin/AdminPanel';
import StoreSettings from './pages/Settings/StoreSettings';
import HelpCenter from './pages/HelpCenter';
import DeviceList from './pages/Devices/DeviceList';
import DeviceForm from './pages/Devices/DeviceForm';
import SubscriptionPage from './pages/Subscription/SubscriptionPage';
import VitrinePage from './pages/Vitrine/VitrinePage';
import VitrineSettings from './pages/Settings/VitrineSettings';
import GarantiaPage from './pages/Warranties/GarantiaPage';
import GarantiaPublica from './pages/Warranties/GarantiaPublica';
import FiscalPage from './pages/Fiscal/FiscalPage';
import TasksBoard from './pages/Tasks/TasksBoard';
import ServicesList from './pages/ServiceOrders/ServicesList';
import LoyaltyCustomers from './pages/Loyalty/LoyaltyCustomers';
import LoyaltyRewards from './pages/Loyalty/LoyaltyRewards';
import LoyaltySettings from './pages/Loyalty/LoyaltySettings';




function App() {
  const [maintenanceStatus, setMaintenanceStatus] = useState({ maintenance: false, message: '' });
  const [checkingMaintenance, setCheckingMaintenance] = useState(true);

  useEffect(() => {
    const checkMaintenance = async () => {
      try {
        const response = await api.get('/system/status');
        setMaintenanceStatus(response.data);
      } catch (error) {
        console.error('Erro ao verificar status do sistema:', error);
      } finally {
        setCheckingMaintenance(false);
      }
    };

    checkMaintenance();
    const interval = setInterval(checkMaintenance, 30000);
    return () => clearInterval(interval);
  }, []);

  const isAdmin = () => {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    return user.isSuperAdmin === true;
  };

  if (checkingMaintenance) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (maintenanceStatus.maintenance && !isAdmin()) {
    return <MaintenancePage message={maintenanceStatus.message} />;
  }

  return (
    <ThemeProvider>
      <BrowserRouter>
        <AuthProvider>
          <StoreProvider>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/vitrine/:slug" element={<VitrinePage />} />
              <Route path="/garantia/:token" element={<GarantiaPublica />} />


              <Route path="/app" element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
                <Route index element={<Navigate to="/app/dashboard" replace />} />
                <Route path="dashboard" element={<Dashboard />} />

                {/* Clientes */}
                <Route path="clients" element={<ClientsList />} />

                {/* Vendas */}
                <Route path="sales" element={<SalesList />} />
                <Route path="sales/new" element={<SaleForm />} />
                <Route path="sales/:id/edit" element={<SaleForm />} />

                {/* Estoque */}
                <Route path="stock" element={<StockList />} />
                <Route path="stock/new" element={<StockForm />} />
                <Route path="stock/categories" element={<CategoriesList />} />
                <Route path="stock/:id/edit" element={<StockForm />} />

                {/* Devices */}
                <Route path="devices" element={<DeviceList />} />
                <Route path="devices/new" element={<DeviceForm />} />
                <Route path="devices/:id/edit" element={<DeviceForm />} />

                {/* Funcionários */}
                <Route path="employees" element={<EmployeesList />} />
                <Route path="employees/new" element={<EmployeeForm />} />
                <Route path="employees/:id/edit" element={<EmployeeForm />} />

                {/* Fornecedores */}
                <Route path="suppliers" element={<SuppliersList />} />

                {/* Financeiro */}
                <Route path="financial" element={<FinancialDashboard />} />
                <Route path="financial/cash-closing" element={<CashClosing />} />
                <Route path="financial/bills" element={<BillsList />} />
                <Route path="financial/receivables" element={<ReceivablesList />} />

                {/* Ordens de Serviço */}
                <Route path="service-orders" element={<ServiceOrdersList />} />
                <Route path="service-orders/new" element={<ServiceOrderForm />} />
                <Route path="service-orders/:id" element={<ServiceOrderDetail />} />
                <Route path="service-orders/:id/edit" element={<ServiceOrderForm />} />
                <Route path="service-orders/services" element={<ServicesList />} />

                {/* Garantias */}
                <Route path="garantias" element={<GarantiaPage />} />

                {/* Fiscal */}
                <Route path="fiscal" element={<FiscalPage />} />

                {/* Agenda de Tarefas */}
                <Route path="tasks" element={<TasksBoard />} />

                {/* Fidelidade */}
                <Route path="loyalty" element={<LoyaltyCustomers />} />
                <Route path="loyalty/rewards" element={<LoyaltyRewards />} />
                <Route path="loyalty/settings" element={<LoyaltySettings />} />

                {/* Ferramentas */}
                <Route path="tools/warranties" element={<WarrantiesList />} />
                <Route path="tools/payment-methods" element={<PaymentMethodsList />} />
                <Route path="tools/machines" element={<MachinesList />} />
                <Route path="tools/pix-generator" element={<PixGenerator />} />
                <Route path="tools/reports" element={<ReportsList />} />

                {/* Assinatura */}
                <Route path="subscription" element={<SubscriptionPage />} />

                {/* Config / Ajuda */}
                <Route path="settings" element={<StoreSettings />} />
                <Route path="vitrine" element={<VitrineSettings />} />
                <Route path="help" element={<HelpCenter />} />

                {/* Admin */}
                <Route 
                  path="admin" 
                  element={
                    <ProtectedRoute adminOnly>
                      <AdminPanel />
                    </ProtectedRoute>
                  } 
                />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>

            <ToastContainer
              position="top-right"
              autoClose={3000}
              hideProgressBar={false}
              newestOnTop
              closeOnClick
              rtl={false}
              pauseOnFocusLoss
              draggable
              pauseOnHover
              theme="light"
            />
          </StoreProvider>
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;
