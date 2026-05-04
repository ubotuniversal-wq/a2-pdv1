import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('a2pdv', {
  getStatus: () => ipcRenderer.invoke('app:get-status'),
  getSavedLogin: () => ipcRenderer.invoke('auth:get-saved-login'),
  saveLoginPreference: (payload: unknown) => ipcRenderer.invoke('auth:save-login', payload),
  clearSavedLogin: () => ipcRenderer.invoke('auth:clear-saved-login'),
  setupStore: (payload: unknown) => ipcRenderer.invoke('auth:setup', payload),
  login: (payload: unknown) => ipcRenderer.invoke('auth:login', payload),
  listCustomers: () => ipcRenderer.invoke('customers:list'),
  createCustomer: (payload: unknown) => ipcRenderer.invoke('customers:create', payload),
  listProducts: () => ipcRenderer.invoke('products:list'),
  createProduct: (payload: unknown) => ipcRenderer.invoke('products:create', payload),
  listAccounts: () => ipcRenderer.invoke('accounts:list'),
  receiveAccountPayment: (payload: unknown) => ipcRenderer.invoke('accounts:receive', payload),
  listServiceOrders: () => ipcRenderer.invoke('service-orders:list'),
  saveServiceOrder: (payload: unknown) => ipcRenderer.invoke('service-orders:save', payload),
  getPaymentMethods: () => ipcRenderer.invoke('checkout:methods'),
  summarizeCheckout: (payload: unknown) => ipcRenderer.invoke('checkout:summarize', payload),
  finalizeCheckout: (payload: unknown) => ipcRenderer.invoke('checkout:finalize', payload),
  searchGlobal: (query: string) => ipcRenderer.invoke('search:global', query),
  openWhatsApp: (phone: string, message: string) => ipcRenderer.invoke('system:open-whatsapp', { phone, message }),
  showShortcuts: () => ipcRenderer.invoke('system:show-shortcuts'),
});
