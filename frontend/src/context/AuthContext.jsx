import { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';
import { toast } from 'react-toastify';

const AuthContext = createContext({});

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    const storedToken = localStorage.getItem('token');

    if (storedUser && storedToken) {
      // Valida o token com o backend antes de setar o user
      api.get('/auth/verify')
        .then((response) => {
          const verifiedUser = response.data.user;
          localStorage.setItem('user', JSON.stringify(verifiedUser));
          setUser(verifiedUser);
        })
        .catch(() => {
          // Token inválido/expirado — limpa tudo
          localStorage.removeItem('token');
          localStorage.removeItem('user');
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email, senha, isEmployee = false) => {
    try {
      const endpoint = isEmployee ? '/employees/login' : '/auth/login';
      const response = await api.post(endpoint, { email, senha });
      const { token, user: userData } = response.data;

      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(userData));
      setUser(userData);

      toast.success('Login realizado com sucesso!');
      window.location.href = '/app/dashboard';
      return { success: true };
    } catch (error) {
      const message = error.response?.data?.error || 'Erro ao fazer login';
      toast.error(message);
      return { success: false, error: message };
    }
  };

  const register = async (userData) => {
    try {
      await api.post('/auth/register', userData);
      toast.success('Cadastro realizado! Aguardando confirmação de pagamento.');
      return { success: true };
    } catch (error) {
      const message = error.response?.data?.error || 'Erro ao cadastrar usuário';
      toast.error(message);
      return { success: false, error: message };
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    toast.info('Logout realizado com sucesso');
  };

  const isAdmin = () => {
    return user?.isSuperAdmin === true;
  };

  const isBlocked = () => {
    return user?.status === 'bloqueado' || user?.status === 'cancelado';
  };


  const isEmployee = () => {
    return user?.isEmployee === true;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        isAdmin,
        isBlocked,
        isEmployee,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth deve ser usado dentro de um AuthProvider');
  }
  return context;
};

export default AuthContext;

