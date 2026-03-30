import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const TrialBanner = () => {
  const { user } = useAuth();
  const [trialInfo, setTrialInfo] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTrialStatus = async () => {
      try {
        const response = await api.get('/auth/trial-status');
        setTrialInfo(response.data);
      } catch (error) {
        console.error('Erro ao buscar status do trial:', error);
      } finally {
        setLoading(false);
      }
    };

    if (user) {
      fetchTrialStatus();
    }
  }, [user]);

  if (loading || !trialInfo) return null;

  if (trialInfo.isPaid) return null;

  if (trialInfo.isBlocked) {
    return (
      <div className="bg-red-600 text-white px-4 py-3 text-center">
        <span className="font-medium">Conta bloqueada:</span> Seu acesso foi suspenso. Entre em contato com o suporte para reativar sua conta.
        <a 
          href="https://wa.me/558487049879" 
          target="_blank" 
          rel="noopener noreferrer"
          className="ml-2 underline font-semibold hover:text-red-100"
        >
          Falar com Suporte
        </a>
      </div>
    );
  }

  if (trialInfo.trial?.isActive) {
    const { daysLeft } = trialInfo.trial;
    
    let bgColor = 'bg-blue-600';
    let message = `Período de teste: ${daysLeft} dias restantes`;
    
    if (daysLeft <= 3) {
      bgColor = 'bg-orange-600';
      message = `Seu período de teste expira em ${daysLeft} dias!`;
    }
    
    if (daysLeft <= 1) {
      bgColor = 'bg-red-600';
      message = daysLeft === 1 ? 'Último dia do seu período de teste!' : 'Seu período de teste expira hoje!';
    }

    if (trialInfo.trial.isExpired) {
      bgColor = 'bg-red-700';
      message = 'Seu período de teste expirou!';
    }

    return (
      <div className={`${bgColor} text-white px-4 py-2 text-center text-sm`}>
        <span className="font-medium">{message}</span>
        <a 
          href="https://wa.me/558487049879?text=Olá! Gostaria de contratar o plano do A2-PDV" 
          target="_blank" 
          rel="noopener noreferrer"
          className="ml-2 underline font-semibold hover:text-blue-100"
        >
          Contratar Agora
        </a>
      </div>
    );
  }

  return null;
};

export default TrialBanner;
