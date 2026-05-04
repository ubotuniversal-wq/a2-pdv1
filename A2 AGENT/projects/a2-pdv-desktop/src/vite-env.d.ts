/// <reference types="vite/client" />

declare global {
  interface Window {
    a2pdv: {
      getStatus: () => Promise<any>;
      getSavedLogin: () => Promise<any>;
      saveLoginPreference: (payload: unknown) => Promise<any>;
      clearSavedLogin: () => Promise<any>;
      setupStore: (payload: unknown) => Promise<any>;
      login: (payload: unknown) => Promise<any>;
      listCustomers: () => Promise<any>;
      createCustomer: (payload: unknown) => Promise<any>;
      listProducts: () => Promise<any>;
      createProduct: (payload: unknown) => Promise<any>;
      listAccounts: () => Promise<any>;
      receiveAccountPayment: (payload: unknown) => Promise<any>;
      listServiceOrders: () => Promise<any>;
      saveServiceOrder: (payload: unknown) => Promise<any>;
      getPaymentMethods: () => Promise<any>;
      summarizeCheckout: (payload: unknown) => Promise<any>;
      finalizeCheckout: (payload: unknown) => Promise<any>;
      searchGlobal: (query: string) => Promise<any>;
      openWhatsApp: (phone: string, message: string) => Promise<boolean>;
      showShortcuts: () => Promise<void>;
    };
  }
}

export {};
