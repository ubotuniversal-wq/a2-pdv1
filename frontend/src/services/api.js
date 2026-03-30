import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const code = error.response?.data?.code;

    // Só desloga se o token for genuinamente inválido/expirado
    // NÃO desloga em 403 de trial/bloqueio — o ProtectedRoute cuida disso
    const isTokenInvalid =
      status === 401 &&
      code !== 'TRIAL_EXPIRED' &&
      code !== 'ACCESS_BLOCKED';

    if (isTokenInvalid) {
      const currentPath = window.location.pathname;
      if (currentPath.startsWith('/app')) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
