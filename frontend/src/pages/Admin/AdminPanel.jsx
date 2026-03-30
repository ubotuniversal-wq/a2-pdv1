import { useState, useEffect } from 'react';
import { 
  Users, CheckCircle, XCircle, Clock, Search, Trash2, AlertTriangle, TrendingUp, Calendar, RefreshCw,
  Settings, Activity, Download, Bell, Zap, BarChart3, FileText, Database, Send, UserCheck, 
  Power, DollarSign, Package, ShoppingCart, LogIn, UserPlus, Store, Eye, EyeOff, Wifi, WifiOff
} from 'lucide-react';

import api from '../../services/api';
import { toast } from 'react-toastify';

const AdminPanel = () => {
  const [activeTab, setActiveTab] = useState('users');
  const [tenants, setTenants] = useState([]);
  const [filteredTenants, setFilteredTenants] = useState([]);
  const [stats, setStats] = useState({
    totalUsers: 0,
    paidUsers: 0,
    pendingUsers: 0,
    trialUsers: 0,
    canceledUsers: 0,
  });
  const [systemStats, setSystemStats] = useState({
    totalRevenue: 0,
    totalProducts: 0,
    totalSales: 0,
    mostActiveUsers: [],
    revenueByMonth: []
  });
  const [systemSettings, setSystemSettings] = useState({
    maintenance_mode: 'false',
    system_announcement: '',
    trial_period_days: '14',
    default_price_monthly: '49.90',
    default_price_yearly: '499.00',
    // Mercado Pago
    mp_access_token: '',
    mp_webhook_secret: '',
    webhook_url: '',
  });
  const [showMpToken, setShowMpToken] = useState(false);
  const [showMpSecret, setShowMpSecret] = useState(false);
  const [mpTesting, setMpTesting] = useState(false);
  const [mpTestResult, setMpTestResult] = useState(null); // { ok: bool, msg: string }

  const [activityLogs, setActivityLogs] = useState([]);
  const [recentLogins, setRecentLogins] = useState([]);
  const [recentRegistrations, setRecentRegistrations] = useState([]);
  const [systemNotifications, setSystemNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [tenantToDelete, setTenantToDelete] = useState(null);
  const [selectedTenants, setSelectedTenants] = useState([]);
  const [bulkStatus, setBulkStatus] = useState('');
  const [notification, setNotification] = useState({ title: '', message: '', type: 'info' });
  const [dateFilter, setDateFilter] = useState({ start: '', end: '' });

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    filterTenants();
  }, [tenants, searchTerm, statusFilter]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [tenantsRes, statsRes, settingsRes, logsRes, loginsRes, registrationsRes, notificationsRes] = await Promise.all([
        api.get('/admin/tenants').catch(() => ({ data: [] })),
        api.get('/admin/system-stats').catch(() => ({ data: {} })),
        api.get('/admin/settings').catch(() => ({ data: {} })),
        api.get('/admin/activity-logs').catch(() => ({ data: [] })),
        api.get('/admin/recent-logins').catch(() => ({ data: [] })),
        api.get('/admin/recent-registrations').catch(() => ({ data: [] })),
        api.get('/admin/notifications/all').catch(() => ({ data: [] }))
      ]);

      const tenantsData = Array.isArray(tenantsRes.data) ? tenantsRes.data : [];
      setTenants(tenantsData);
      setSystemStats(statsRes.data || {});
      setSystemSettings(prev => ({ ...prev, ...settingsRes.data }));
      setActivityLogs(Array.isArray(logsRes.data) ? logsRes.data : []);
      setRecentLogins(Array.isArray(loginsRes.data) ? loginsRes.data : []);
      setRecentRegistrations(Array.isArray(registrationsRes.data) ? registrationsRes.data : []);
      setSystemNotifications(Array.isArray(notificationsRes.data) ? notificationsRes.data : []);

      // Mapear status do tenant para contagens
      const statusDisplayMap = { ativo: 'Pago', trial: 'Trial', bloqueado: 'Pendente', cancelado: 'Cancelado' };
      const tenantsDisplay = tenantsData.map(t => ({
        ...t,
        status_pagamento: statusDisplayMap[t.status_pagamento] || t.status_pagamento || t.status,
      }));
      setTenants(tenantsDisplay);

      const paidCount = tenantsDisplay.filter(u => u.status_pagamento === 'Pago').length;
      const pendingCount = tenantsDisplay.filter(u => u.status_pagamento === 'Pendente').length;
      const trialCount = tenantsDisplay.filter(u => u.status_pagamento === 'Trial' || u.status_pagamento === 'Teste').length;
      const canceledCount = tenantsDisplay.filter(u => u.status_pagamento === 'Cancelado').length;

      setStats({
        totalUsers: tenantsDisplay.length,
        paidUsers: paidCount,
        pendingUsers: pendingCount,
        trialUsers: trialCount,
        canceledUsers: canceledCount,
      });
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      toast.error('Erro ao carregar dados do painel admin');
    } finally {
      setLoading(false);
    }
  };

  const filterTenants = () => {
    let result = tenants;
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(
        (u) =>
          u.nome?.toLowerCase().includes(term) ||
          u.email?.toLowerCase().includes(term) ||
          u.telefone?.includes(term)
      );
    }
    if (statusFilter !== 'all') {
      result = result.filter((u) => u.status_pagamento === statusFilter);
    }
    setFilteredTenants(result);
  };

  const updatePaymentStatus = async (tenantId, newStatus) => {
    try {
      // Mapear status de exibição -> status interno
      const statusMap = { 'Pago': 'ativo', 'Trial': 'trial', 'Pendente': 'bloqueado', 'Cancelado': 'cancelado' };
      const internalStatus = statusMap[newStatus] || newStatus;
      await api.put(`/admin/tenants/${tenantId}/status`, { new_status: internalStatus });
      toast.success('Status atualizado!');
      fetchData();
    } catch (error) {
      console.error('Erro ao atualizar status:', error);
      toast.error('Erro ao atualizar status');
    }
  };

  const confirmDeleteTenant = (tenant) => {
    setTenantToDelete(tenant);
    setShowDeleteModal(true);
  };

  const deleteTenant = async () => {
    if (!tenantToDelete) return;
    try {
      await api.delete(`/admin/tenants/${tenantToDelete.id}`);
      toast.success('Usuário removido com sucesso');
      setShowDeleteModal(false);
      setTenantToDelete(null);
      fetchData();
    } catch (error) {
      console.error('Erro ao deletar tenant:', error);
      toast.error('Erro ao remover usuário');
    }
  };

  const saveSystemSettings = async () => {
    try {
      await api.put('/admin/settings', systemSettings);
      toast.success('Configurações do sistema salvas!');
      setMpTestResult(null); // reset test status after save
    } catch (error) {
      console.error('Erro ao salvar configurações:', error);
      toast.error('Erro ao salvar configurações');
    }
  };

  const testMpConnection = async () => {
    setMpTesting(true);
    setMpTestResult(null);
    // If there's an unsaved token, save it first
    try {
      await api.put('/admin/settings', { mp_access_token: systemSettings.mp_access_token });
    } catch (_) {}
    try {
      const res = await api.get('/admin/mp-test');
      setMpTestResult({ ok: res.data.configured, msg: res.data.message });
    } catch (err) {
      setMpTestResult({ ok: false, msg: err.response?.data?.message || 'Erro ao testar conexão' });
    } finally {
      setMpTesting(false);
    }
  };


  const exportUsers = async () => {
    try {
      const response = await api.get('/admin/export/users', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'usuarios.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Lista de usuários exportada!');
    } catch (error) {
      console.error('Erro ao exportar usuários:', error);
      toast.error('Erro ao exportar usuários');
    }
  };

  const exportRevenue = async () => {
    try {
      const params = new URLSearchParams();
      if (dateFilter.start) params.append('start_date', dateFilter.start);
      if (dateFilter.end) params.append('end_date', dateFilter.end);
      const response = await api.get(`/admin/export/revenue?${params.toString()}`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'relatorio-receitas.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Relatório de receitas exportado!');
    } catch (error) {
      console.error('Erro ao exportar receitas:', error);
      toast.error('Erro ao exportar receitas');
    }
  };

  const sendNotification = async () => {
    if (!notification.title || !notification.message) {
      toast.error('Título e mensagem são obrigatórios');
      return;
    }
    try {
      await api.post('/admin/notifications/broadcast', notification);
      toast.success('Notificação enviada para todos os usuários!');
      setNotification({ title: '', message: '', type: 'info' });
      fetchData();
    } catch (error) {
      console.error('Erro ao enviar notificação:', error);
      toast.error('Erro ao enviar notificação');
    }
  };

  const deleteNotification = async (notificationId) => {
    try {
      await api.delete(`/admin/notifications/${notificationId}`);
      toast.success('Notificação deletada com sucesso!');
      fetchData();
    } catch (error) {
      console.error('Erro ao deletar notificação:', error);
      toast.error('Erro ao deletar notificação');
    }
  };

  const bulkUpdateStatus = async () => {
    if (selectedTenants.length === 0 || !bulkStatus) {
      toast.error('Selecione usuários e um status');
      return;
    }
    try {
      const statusMap = { 'Pago': 'ativo', 'Trial': 'trial', 'Pendente': 'bloqueado', 'Cancelado': 'cancelado' };
      const internalStatus = statusMap[bulkStatus] || bulkStatus;
      await api.put('/admin/tenants/bulk-status', { tenant_ids: selectedTenants, new_status: internalStatus });
      toast.success(`${selectedTenants.length} usuários atualizados!`);
      setSelectedTenants([]);
      setBulkStatus('');
      fetchData();
    } catch (error) {
      console.error('Erro ao atualizar status em massa:', error);
      toast.error('Erro ao atualizar status em massa');
    }
  };

  const clearCache = async () => {
    try {
      await api.post('/admin/clear-cache');
      toast.success('Cache do sistema limpo!');
    } catch (error) {
      console.error('Erro ao limpar cache:', error);
      toast.error('Erro ao limpar cache');
    }
  };

  const toggleTenantSelection = (tenantId) => {
    setSelectedTenants(prev =>
      prev.includes(tenantId) ? prev.filter(id => id !== tenantId) : [...prev, tenantId]
    );
  };

  const selectAllTenants = () => {
    if (selectedTenants.length === filteredTenants.length && filteredTenants.length > 0) {
      setSelectedTenants([]);
    } else {
      setSelectedTenants(filteredTenants.map(u => u.id));
    }
  };

  const getStatusBadge = (status) => {
    const styles = {
      Pago: 'bg-green-100 text-green-800',
      Pendente: 'bg-yellow-100 text-yellow-800',
      Trial: 'bg-blue-100 text-blue-800',
      Teste: 'bg-blue-100 text-blue-800',
      Cancelado: 'bg-red-100 text-red-800',
    };
    return styles[status] || 'bg-gray-100 text-gray-800';
  };

  const getStatusOptions = (currentStatus) => {
    const allStatuses = ['Pago', 'Pendente', 'Trial', 'Cancelado'];
    return allStatuses.filter((s) => s !== currentStatus);
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value || 0);
  };

  const StatCard = ({ icon: Icon, title, value, color, subtitle }) => (
    <div className="card hover:shadow-lg transition-shadow">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-600 mb-1">{title}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
          {subtitle && <p className="text-xs text-gray-500 mt-1">{subtitle}</p>}
        </div>
        <div className={`w-12 h-12 ${color} rounded-lg flex items-center justify-center`}>
          <Icon className="w-6 h-6 text-white" />
        </div>
      </div>
    </div>
  );

  const tabs = [
    { id: 'users', label: 'Usuários', icon: Users },
    { id: 'stats', label: 'Estatísticas', icon: BarChart3 },
    { id: 'settings', label: 'Configurações', icon: Settings },
    { id: 'logs', label: 'Logs de Atividade', icon: Activity },
    { id: 'exports', label: 'Exportações', icon: Download },
    { id: 'actions', label: 'Ações Rápidas', icon: Zap }
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-500 text-sm">Carregando painel administrativo...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Painel Administrativo</h1>
          <p className="text-gray-600 mt-1">Gerencie assinantes e o sistema A2-PDV</p>
        </div>
        <button onClick={fetchData} className="btn btn-secondary flex items-center gap-2">
          <RefreshCw className="w-4 h-4" />
          Atualizar
        </button>
      </div>

      <div className="border-b border-gray-200">
        <nav className="flex space-x-4 overflow-x-auto pb-2" aria-label="Tabs">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                activeTab === tab.id
                  ? 'bg-primary-100 text-primary-700'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {activeTab === 'users' && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <StatCard icon={Store} title="Total de Lojas" value={stats.totalUsers} color="bg-blue-500" />
            <StatCard icon={CheckCircle} title="Ativos (Pago)" value={stats.paidUsers} color="bg-green-500" />
            <StatCard icon={TrendingUp} title="Taxa de Conversão" value={`${stats.totalUsers > 0 ? ((stats.paidUsers / stats.totalUsers) * 100).toFixed(1) : 0}%`} color="bg-indigo-500" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard icon={Clock} title="Em Trial" value={stats.trialUsers} color="bg-purple-500" />
            <StatCard icon={AlertTriangle} title="Pendentes/Bloqueados" value={stats.pendingUsers} color="bg-yellow-500" />
            <StatCard icon={XCircle} title="Cancelados" value={stats.canceledUsers} color="bg-red-500" />
          </div>

          <div className="card">
            <div className="flex flex-col md:flex-row gap-4 mb-6">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  placeholder="Buscar por nome, email ou telefone..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="input pl-10 w-full"
                />
              </div>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input w-full md:w-48">
                <option value="all">Todos os status</option>
                <option value="Pago">Pago (Ativo)</option>
                <option value="Pendente">Pendente</option>
                <option value="Trial">Trial</option>
                <option value="Cancelado">Cancelado</option>
              </select>
            </div>

            {selectedTenants.length > 0 && (
              <div className="mb-4 p-3 bg-blue-50 rounded-lg flex items-center justify-between">
                <span className="text-sm text-blue-700">{selectedTenants.length} usuário(s) selecionado(s)</span>
                <div className="flex items-center gap-2">
                  <select value={bulkStatus} onChange={(e) => setBulkStatus(e.target.value)} className="input text-sm py-1">
                    <option value="">Selecionar status</option>
                    <option value="Pago">Pago</option>
                    <option value="Pendente">Pendente</option>
                    <option value="Trial">Trial</option>
                    <option value="Cancelado">Cancelado</option>
                  </select>
                  <button onClick={bulkUpdateStatus} className="btn btn-primary text-sm py-1">Aplicar</button>
                </div>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left">
                      <input
                        type="checkbox"
                        onChange={selectAllTenants}
                        checked={selectedTenants.length === filteredTenants.length && filteredTenants.length > 0}
                        className="rounded"
                      />
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Loja/Usuário</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Contato</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Cadastro</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Ações</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredTenants.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-8 text-center text-gray-500">
                        {tenants.length === 0 ? 'Nenhum usuário cadastrado ainda' : 'Nenhum usuário encontrado para os filtros selecionados'}
                      </td>
                    </tr>
                  ) : (
                    filteredTenants.map((tenant) => (
                      <tr key={tenant.id} className="hover:bg-gray-50">
                        <td className="px-4 py-4">
                          <input
                            type="checkbox"
                            checked={selectedTenants.includes(tenant.id)}
                            onChange={() => toggleTenantSelection(tenant.id)}
                            className="rounded"
                          />
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-gray-900">{tenant.nome}</div>
                          <div className="text-sm text-gray-500">{tenant.email}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-600">{tenant.telefone || 'N/A'}</div>
                          <div className="text-xs text-gray-400">{tenant.cnpj || ''}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full ${getStatusBadge(tenant.status_pagamento)}`}>
                            {tenant.status_pagamento}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-500 flex items-center gap-1">
                            <Calendar className="w-4 h-4" />
                            {tenant.created_at ? new Date(tenant.created_at).toLocaleDateString('pt-BR') : 'N/A'}
                          </div>
                          {tenant.trial_ends_at && (
                            <div className="text-xs text-gray-400">
                              Trial até: {new Date(tenant.trial_ends_at).toLocaleDateString('pt-BR')}
                            </div>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right">
                          <div className="flex items-center justify-end gap-2">
                            <select
                              value=""
                              onChange={(e) => { if (e.target.value) updatePaymentStatus(tenant.id, e.target.value); }}
                              className="text-sm border rounded px-2 py-1"
                            >
                              <option value="">Alterar status</option>
                              {getStatusOptions(tenant.status_pagamento).map((status) => (
                                <option key={status} value={status}>{status}</option>
                              ))}
                            </select>
                            <button
                              onClick={() => confirmDeleteTenant(tenant)}
                              className="text-red-600 hover:text-red-900 p-1 hover:bg-red-50 rounded"
                              title="Remover usuário"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div className="mt-4 text-sm text-gray-500">Mostrando {filteredTenants.length} de {tenants.length} usuários</div>
          </div>
        </>
      )}

      {activeTab === 'stats' && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard icon={DollarSign} title="Receita Total" value={formatCurrency(systemStats.totalRevenue)} color="bg-green-500" subtitle="Pagamentos aprovados" />
            <StatCard icon={Store} title="Total de Lojas" value={systemStats.totalTenants || stats.totalUsers} color="bg-blue-500" subtitle="Cadastradas" />
            <StatCard icon={CheckCircle} title="Lojas Ativas" value={systemStats.activeTenants || stats.paidUsers} color="bg-purple-500" subtitle="Com pagamento ativo" />
            <StatCard icon={Clock} title="Em Trial" value={systemStats.trialTenants || stats.trialUsers} color="bg-indigo-500" subtitle="Aguardando conversão" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="card">
              <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-primary-600" />
                Lojas mais recentes
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Loja</th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Cadastro</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {(systemStats.recentTenants || []).slice(0, 5).map((tenant, idx) => {
                      const statusMap = { ativo: 'Pago', trial: 'Trial', bloqueado: 'Pendente', cancelado: 'Cancelado' };
                      const displayStatus = statusMap[tenant.status] || tenant.status;
                      return (
                        <tr key={idx} className="hover:bg-gray-50">
                          <td className="px-4 py-2">
                            <div className="font-medium text-gray-900">{tenant.nome_loja}</div>
                            <div className="text-xs text-gray-500">{tenant.email}</div>
                          </td>
                          <td className="px-4 py-2">
                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusBadge(displayStatus)}`}>
                              {displayStatus}
                            </span>
                          </td>
                          <td className="px-4 py-2 text-gray-600">
                            {tenant.created_at ? new Date(tenant.created_at).toLocaleDateString('pt-BR') : 'N/A'}
                          </td>
                        </tr>
                      );
                    })}
                    {(!systemStats.recentTenants || systemStats.recentTenants.length === 0) && (
                      <tr><td colSpan={3} className="px-4 py-4 text-center text-gray-500">Nenhum dado disponível</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card">
              <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-primary-600" />
                Receita por Mês
              </h3>
              <div className="space-y-3">
                {(systemStats.revenueByMonth || []).slice(0, 6).map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">{item.month}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-gray-500">{item.total_vendas} pagamentos</span>
                      <span className="font-medium text-gray-900">{formatCurrency(item.receita)}</span>
                    </div>
                  </div>
                ))}
                {(!systemStats.revenueByMonth || systemStats.revenueByMonth.length === 0) && (
                  <p className="text-center text-gray-500 py-4">Nenhum pagamento aprovado ainda</p>
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {activeTab === 'settings' && (
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-6 flex items-center gap-2">
            <Settings className="w-5 h-5 text-primary-600" />
            Configurações do Sistema
          </h3>
          <div className="space-y-6">
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div>
                <h4 className="font-medium text-gray-900 flex items-center gap-2">
                  <Power className="w-4 h-4" />
                  Modo de Manutenção
                </h4>
                <p className="text-sm text-gray-500">Quando ativado, apenas administradores podem acessar o sistema</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={systemSettings.maintenance_mode === 'true'}
                  onChange={(e) => setSystemSettings(prev => ({ ...prev, maintenance_mode: e.target.checked ? 'true' : 'false' }))}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
              </label>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Bell className="w-4 h-4 inline mr-2" />
                Anúncio do Sistema
              </label>
              <textarea
                value={systemSettings.system_announcement}
                onChange={(e) => setSystemSettings(prev => ({ ...prev, system_announcement: e.target.value }))}
                placeholder="Digite um anúncio para todos os usuários..."
                className="input w-full h-24"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <Clock className="w-4 h-4 inline mr-2" />
                  Período de Trial (dias)
                </label>
                <input
                  type="number"
                  value={systemSettings.trial_period_days}
                  onChange={(e) => setSystemSettings(prev => ({ ...prev, trial_period_days: e.target.value }))}
                  className="input w-full"
                  min="1"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <DollarSign className="w-4 h-4 inline mr-2" />
                  Preço Mensal (R$)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={systemSettings.default_price_monthly}
                  onChange={(e) => setSystemSettings(prev => ({ ...prev, default_price_monthly: e.target.value }))}
                  className="input w-full"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <DollarSign className="w-4 h-4 inline mr-2" />
                  Preço Anual (R$)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={systemSettings.default_price_yearly}
                  onChange={(e) => setSystemSettings(prev => ({ ...prev, default_price_yearly: e.target.value }))}
                  className="input w-full"
                />
              </div>
            </div>

            <button onClick={saveSystemSettings} className="btn btn-primary flex items-center gap-2">
              <CheckCircle className="w-4 h-4" />
              Salvar Configurações
            </button>
          </div>

          {/* ── Mercado Pago Integration ──────────────── */}
          <div className="border-t border-gray-200 pt-6 mt-2">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #009ee3, #00b4d8)' }}>
                <span style={{ fontSize: 20 }}>💳</span>
              </div>
              <div>
                <h4 className="font-semibold text-gray-900">Integração Mercado Pago</h4>
                <p className="text-xs text-gray-500">Configure para aceitar pagamentos via Pix automaticamente</p>
              </div>
            </div>

            {mpTestResult && (
              <div className={`flex items-center gap-2 px-4 py-3 rounded-lg mb-4 text-sm font-medium ${
                mpTestResult.ok
                  ? 'bg-green-50 border border-green-200 text-green-800'
                  : 'bg-red-50 border border-red-200 text-red-800'
              }`}>
                {mpTestResult.ok ? <Wifi className="w-4 h-4 flex-shrink-0" /> : <WifiOff className="w-4 h-4 flex-shrink-0" />}
                <span>{mpTestResult.msg}</span>
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Access Token (Production) <span className="text-red-500">*</span>
                </label>
                <p className="text-xs text-gray-400 mb-2">
                  Obtenha em <a href="https://www.mercadopago.com.br/developers/panel/app" target="_blank" rel="noreferrer" className="text-blue-500 underline">Mercado Pago &gt; Suas Integrações &gt; Credenciais</a>
                </p>
                <div className="relative">
                  <input
                    type={showMpToken ? 'text' : 'password'}
                    value={systemSettings.mp_access_token || ''}
                    onChange={(e) => setSystemSettings(prev => ({ ...prev, mp_access_token: e.target.value }))}
                    placeholder="APP_USR-..."
                    className="input w-full pr-10 font-mono text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowMpToken(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
                  >
                    {showMpToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Webhook Secret (opcional)</label>
                <p className="text-xs text-gray-400 mb-2">Usado para validar a autenticidade das notificações do MP</p>
                <div className="relative">
                  <input
                    type={showMpSecret ? 'text' : 'password'}
                    value={systemSettings.mp_webhook_secret || ''}
                    onChange={(e) => setSystemSettings(prev => ({ ...prev, mp_webhook_secret: e.target.value }))}
                    placeholder="sua_chave_secreta_webhook"
                    className="input w-full pr-10 font-mono text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowMpSecret(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
                  >
                    {showMpSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">URL do Webhook</label>
                <p className="text-xs text-gray-400 mb-2">
                  URL pública para o MP notificar pagamentos. Exemplo: <code className="bg-gray-100 px-1 rounded">https://seudomain.com/api/webhooks/mercadopago</code>
                </p>
                <input
                  type="url"
                  value={systemSettings.webhook_url || ''}
                  onChange={(e) => setSystemSettings(prev => ({ ...prev, webhook_url: e.target.value }))}
                  placeholder="https://sua-vps.com/api/webhooks/mercadopago"
                  className="input w-full"
                />
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  onClick={testMpConnection}
                  disabled={mpTesting || !systemSettings.mp_access_token}
                  className="btn btn-secondary flex items-center gap-2 disabled:opacity-50"
                >
                  {mpTesting ? (
                    <><div className="w-4 h-4 border-2 border-gray-400 border-t-gray-700 rounded-full animate-spin" />Testando...</>
                  ) : (
                    <><Wifi className="w-4 h-4" />Testar Conexão</>
                  )}
                </button>
                <button onClick={saveSystemSettings} className="btn btn-primary flex items-center gap-2">
                  <CheckCircle className="w-4 h-4" />
                  Salvar Credenciais MP
                </button>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm">
                <p className="font-medium text-blue-900 mb-2">📋 Como configurar:</p>
                <ol className="text-blue-800 space-y-1 list-decimal list-inside">
                  <li>Acesse <strong>mercadopago.com.br</strong> → Suas integrações → Credenciais</li>
                  <li>Copie o <strong>Access Token de Produção</strong> (começa com APP_USR-)</li>
                  <li>Cole no campo acima e clique em <strong>Testar Conexão</strong></li>
                  <li>Após deploy na VPS, configure a URL do Webhook</li>
                  <li>No painel do MP, vá em <strong>Notificações &gt; Webhooks</strong> e adicione a URL</li>
                </ol>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'logs' && (
        <>
          <div className="card mb-6">
            <div className="flex flex-col md:flex-row gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Data Início</label>
                <input type="date" value={dateFilter.start} onChange={(e) => setDateFilter(prev => ({ ...prev, start: e.target.value }))} className="input" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Data Fim</label>
                <input type="date" value={dateFilter.end} onChange={(e) => setDateFilter(prev => ({ ...prev, end: e.target.value }))} className="input" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="card">
              <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <LogIn className="w-5 h-5 text-blue-600" />
                Logins Recentes
              </h3>
              <div className="overflow-x-auto max-h-80">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 sticky top-0">
                    <tr>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Usuário</th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Data/Hora</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {recentLogins.map((log, idx) => (
                      <tr key={idx} className="hover:bg-gray-50">
                        <td className="px-4 py-2">
                          <div className="font-medium text-gray-900">{log.usuario_nome || 'N/A'}</div>
                          <div className="text-xs text-gray-500">{log.usuario_email}</div>
                        </td>
                        <td className="px-4 py-2 text-gray-600">{new Date(log.created_at).toLocaleString('pt-BR')}</td>
                      </tr>
                    ))}
                    {recentLogins.length === 0 && (
                      <tr><td colSpan={2} className="px-4 py-4 text-center text-gray-500">Nenhum login registrado</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card">
              <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-green-600" />
                Registros Recentes
              </h3>
              <div className="overflow-x-auto max-h-80">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 sticky top-0">
                    <tr>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Usuário</th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Data</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {recentRegistrations.map((user, idx) => (
                      <tr key={idx} className="hover:bg-gray-50">
                        <td className="px-4 py-2">
                          <div className="font-medium text-gray-900">{user.nome}</div>
                          <div className="text-xs text-gray-500">{user.email}</div>
                        </td>
                        <td className="px-4 py-2">
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusBadge(user.status_pagamento)}`}>
                            {user.status_pagamento}
                          </span>
                        </td>
                        <td className="px-4 py-2 text-gray-600">{new Date(user.created_at).toLocaleDateString('pt-BR')}</td>
                      </tr>
                    ))}
                    {recentRegistrations.length === 0 && (
                      <tr><td colSpan={3} className="px-4 py-4 text-center text-gray-500">Nenhum registro encontrado</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="card mt-6">
            <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Activity className="w-5 h-5 text-purple-600" />
              Logs de Atividade do Sistema
            </h3>
            <div className="overflow-x-auto max-h-96">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 sticky top-0">
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Tipo</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Descrição</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Usuário</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Data/Hora</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {activityLogs.map((log, idx) => (
                    <tr key={idx} className="hover:bg-gray-50">
                      <td className="px-4 py-2">
                        <span className="inline-flex px-2 py-1 text-xs font-semibold rounded bg-gray-100 text-gray-800">
                          {log.action_type}
                        </span>
                      </td>
                      <td className="px-4 py-2 text-gray-600">{log.description}</td>
                      <td className="px-4 py-2 text-gray-600">{log.usuario_nome || log.usuario_email || 'Sistema'}</td>
                      <td className="px-4 py-2 text-gray-600">{new Date(log.created_at).toLocaleString('pt-BR')}</td>
                    </tr>
                  ))}
                  {activityLogs.length === 0 && (
                    <tr><td colSpan={4} className="px-4 py-4 text-center text-gray-500">Nenhum log encontrado</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {activeTab === 'exports' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="card">
            <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <FileText className="w-5 h-5 text-blue-600" />
              Exportar Lista de Usuários
            </h3>
            <p className="text-sm text-gray-600 mb-4">
              Exporte todos os usuários cadastrados no sistema para um arquivo CSV.
            </p>
            <button onClick={exportUsers} className="btn btn-primary flex items-center gap-2">
              <Download className="w-4 h-4" />
              Exportar Usuários (CSV)
            </button>
          </div>

          <div className="card">
            <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-green-600" />
              Exportar Relatório de Receitas
            </h3>
            <p className="text-sm text-gray-600 mb-4">
              Exporte o relatório de pagamentos aprovados para análise.
            </p>
            <div className="flex gap-2 mb-4">
              <input type="date" value={dateFilter.start} onChange={(e) => setDateFilter(prev => ({ ...prev, start: e.target.value }))} className="input flex-1" placeholder="Data início" />
              <input type="date" value={dateFilter.end} onChange={(e) => setDateFilter(prev => ({ ...prev, end: e.target.value }))} className="input flex-1" placeholder="Data fim" />
            </div>
            <button onClick={exportRevenue} className="btn btn-primary flex items-center gap-2">
              <Download className="w-4 h-4" />
              Exportar Receitas (CSV)
            </button>
          </div>
        </div>
      )}

      {activeTab === 'actions' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="card">
            <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Bell className="w-5 h-5 text-yellow-600" />
              Enviar Notificação
            </h3>
            <div className="space-y-3">
              <input
                type="text"
                placeholder="Título da notificação"
                value={notification.title}
                onChange={(e) => setNotification(prev => ({ ...prev, title: e.target.value }))}
                className="input w-full"
              />
              <textarea
                placeholder="Mensagem..."
                value={notification.message}
                onChange={(e) => setNotification(prev => ({ ...prev, message: e.target.value }))}
                className="input w-full h-20"
              />
              <select value={notification.type} onChange={(e) => setNotification(prev => ({ ...prev, type: e.target.value }))} className="input w-full">
                <option value="info">Informação</option>
                <option value="warning">Aviso</option>
                <option value="success">Sucesso</option>
                <option value="error">Erro</option>
              </select>
              <button onClick={sendNotification} className="btn btn-primary w-full flex items-center justify-center gap-2">
                <Send className="w-4 h-4" />
                Enviar para Todos
              </button>
            </div>
          </div>

          <div className="card">
            <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Trash2 className="w-5 h-5 text-red-600" />
              Gerenciar Notificações
            </h3>
            <p className="text-sm text-gray-600 mb-3">Total: {systemNotifications.length} notificação(ões)</p>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {systemNotifications.length === 0 ? (
                <p className="text-sm text-gray-500 text-center py-4">Nenhuma notificação</p>
              ) : (
                systemNotifications.map((notif) => (
                  <div key={notif.id} className="flex items-start justify-between p-2 bg-gray-50 rounded border border-gray-200 gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm text-gray-900 truncate">{notif.title}</p>
                      <p className="text-xs text-gray-600 truncate">{notif.message}</p>
                      <p className="text-xs text-gray-400">{new Date(notif.created_at).toLocaleString('pt-BR')}</p>
                    </div>
                    <button
                      onClick={() => deleteNotification(notif.id)}
                      className="flex-shrink-0 text-red-600 hover:text-red-700 p-1"
                      title="Deletar"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="card">
            <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-green-600" />
              Atualização em Massa
            </h3>
            <p className="text-sm text-gray-600 mb-4">
              Para atualizar status de múltiplos usuários, vá para a aba "Usuários", selecione os usuários desejados e use a barra de ações que aparecerá.
            </p>
            <button onClick={() => setActiveTab('users')} className="btn btn-secondary w-full">
              Ir para Usuários
            </button>
          </div>

          <div className="card">
            <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Database className="w-5 h-5 text-red-600" />
              Limpar Cache do Sistema
            </h3>
            <p className="text-sm text-gray-600 mb-4">
              Limpa o cache do sistema para resolver problemas de dados desatualizados.
            </p>
            <button onClick={clearCache} className="btn bg-red-600 hover:bg-red-700 text-white w-full flex items-center justify-center gap-2">
              <RefreshCw className="w-4 h-4" />
              Limpar Cache
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card bg-blue-50 border-l-4 border-blue-500">
          <h3 className="font-semibold text-blue-900 mb-2 flex items-center gap-2">
            <TrendingUp className="w-5 h-5" />
            Resumo do Sistema
          </h3>
          <ul className="text-sm text-blue-800 space-y-1">
            <li>Taxa de conversão: {stats.totalUsers > 0 ? ((stats.paidUsers / stats.totalUsers) * 100).toFixed(1) : 0}%</li>
            <li>Usuários em trial: {stats.trialUsers} aguardando conversão</li>
            <li>Churn rate: {stats.totalUsers > 0 ? ((stats.canceledUsers / stats.totalUsers) * 100).toFixed(1) : 0}%</li>
          </ul>
        </div>

        <div className="card bg-amber-50 border-l-4 border-amber-500">
          <h3 className="font-semibold text-amber-900 mb-2">Nota do Administrador</h3>
          <p className="text-sm text-amber-800">
            Como administrador do A2-PDV, você tem controle total sobre o sistema.
            Você pode alterar o status de pagamento dos usuários e remover contas inativas.
            Use estes poderes com responsabilidade.
          </p>
        </div>
      </div>

      {showDeleteModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-red-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900">Confirmar exclusão</h3>
            </div>
            <p className="text-gray-600 mb-6">
              Tem certeza que deseja remover o usuário <strong>{tenantToDelete?.nome}</strong>?
              Esta ação não pode ser desfeita e todos os dados do usuário serão perdidos.
            </p>
            <div className="flex gap-3 justify-end">
              <button onClick={() => { setShowDeleteModal(false); setTenantToDelete(null); }} className="btn btn-secondary">Cancelar</button>
              <button onClick={deleteTenant} className="btn bg-red-600 hover:bg-red-700 text-white">Remover usuário</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPanel;
