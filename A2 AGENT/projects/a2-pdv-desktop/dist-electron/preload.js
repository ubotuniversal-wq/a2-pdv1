"use strict";

// electron/preload.ts
var import_electron = require("electron");
import_electron.contextBridge.exposeInMainWorld("a2pdv", {
  getStatus: () => import_electron.ipcRenderer.invoke("app:get-status"),
  getSavedLogin: () => import_electron.ipcRenderer.invoke("auth:get-saved-login"),
  saveLoginPreference: (payload) => import_electron.ipcRenderer.invoke("auth:save-login", payload),
  clearSavedLogin: () => import_electron.ipcRenderer.invoke("auth:clear-saved-login"),
  setupStore: (payload) => import_electron.ipcRenderer.invoke("auth:setup", payload),
  login: (payload) => import_electron.ipcRenderer.invoke("auth:login", payload),
  listCustomers: () => import_electron.ipcRenderer.invoke("customers:list"),
  createCustomer: (payload) => import_electron.ipcRenderer.invoke("customers:create", payload),
  listProducts: () => import_electron.ipcRenderer.invoke("products:list"),
  createProduct: (payload) => import_electron.ipcRenderer.invoke("products:create", payload),
  listAccounts: () => import_electron.ipcRenderer.invoke("accounts:list"),
  receiveAccountPayment: (payload) => import_electron.ipcRenderer.invoke("accounts:receive", payload),
  listServiceOrders: () => import_electron.ipcRenderer.invoke("service-orders:list"),
  saveServiceOrder: (payload) => import_electron.ipcRenderer.invoke("service-orders:save", payload),
  getPaymentMethods: () => import_electron.ipcRenderer.invoke("checkout:methods"),
  summarizeCheckout: (payload) => import_electron.ipcRenderer.invoke("checkout:summarize", payload),
  finalizeCheckout: (payload) => import_electron.ipcRenderer.invoke("checkout:finalize", payload),
  searchGlobal: (query) => import_electron.ipcRenderer.invoke("search:global", query),
  openWhatsApp: (phone, message) => import_electron.ipcRenderer.invoke("system:open-whatsapp", { phone, message }),
  showShortcuts: () => import_electron.ipcRenderer.invoke("system:show-shortcuts")
});
