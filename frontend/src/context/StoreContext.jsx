import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';

const StoreContext = createContext({});

export const StoreProvider = ({ children }) => {
  const [storeSettings, setStoreSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const { isAuthenticated } = useAuth();

  const fetchSettings = useCallback(async () => {
    if (!isAuthenticated) {
      setStoreSettings(null);
      setLoading(false);
      return;
    }

    try {
      const response = await api.get('/settings');
      const data = response.data;
      if (data.redes_sociais && typeof data.redes_sociais === 'string') {
        try {
          data.redes_sociais = JSON.parse(data.redes_sociais);
        } catch {
          data.redes_sociais = {};
        }
      }
      setStoreSettings(data);
    } catch (error) {
      console.error('Erro ao buscar configurações da loja:', error);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const updateLogo = useCallback((logoUrl) => {
    setStoreSettings(prev => prev ? { ...prev, logo_url: logoUrl } : null);
  }, []);

  const updateSettings = useCallback((newSettings) => {
    setStoreSettings(prev => prev ? { ...prev, ...newSettings } : newSettings);
  }, []);

  const refetchSettings = useCallback(() => {
    setLoading(true);
    fetchSettings();
  }, [fetchSettings]);

  return (
    <StoreContext.Provider
      value={{
        storeSettings,
        loading,
        updateLogo,
        updateSettings,
        refetchSettings
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error('useStore deve ser usado dentro de um StoreProvider');
  }
  return context;
};

export default StoreContext;
