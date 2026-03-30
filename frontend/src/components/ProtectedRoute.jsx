import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = ({ children, adminOnly = false }) => {
  const { user, loading, isAdmin, isBlocked } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (adminOnly && !isAdmin()) {
    return <Navigate to="/app/dashboard" replace />;
  }

  // Redirecionar para assinatura se bloqueado (exceto superadmin e a própria página de subscription)
  if (isBlocked() && !isAdmin() && location.pathname !== '/app/subscription') {
    return <Navigate to="/app/subscription" replace />;
  }

  return children;
};

export default ProtectedRoute;


