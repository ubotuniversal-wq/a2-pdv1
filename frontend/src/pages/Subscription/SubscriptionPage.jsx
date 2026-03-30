import { useState, useEffect } from 'react';
import api from '../../services/api';
import { toast } from 'react-toastify';
import { useAuth } from '../../context/AuthContext';

const PLAN_META = {
  mensal:     { icon: '⚡', color: 'from-slate-500 to-slate-700', badge: null,             dias: 30  },
  trimestral: { icon: '🔥', color: 'from-blue-500 to-blue-700',  badge: '16% OFF',        dias: 90  },
  semestral:  { icon: '💎', color: 'from-violet-500 to-violet-700', badge: '27% OFF',     dias: 180 },
  anual:      { icon: '👑', color: 'from-amber-400 to-orange-600', badge: 'MELHOR PLANO', dias: 365 },
};

export default function SubscriptionPage() {
  const { user } = useAuth();
  const [currentSubscription, setCurrentSubscription] = useState(null);
  const [availablePlans, setAvailablePlans] = useState([]);
  const [selectedPlan, setSelectedPlan] = useState('anual');
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [pixData, setPixData] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [subRes, plansRes] = await Promise.all([
        api.get('/subscriptions/current'),
        api.get('/subscriptions/plans'),
      ]);
      setCurrentSubscription(subRes.data);
      setAvailablePlans(plansRes.data);
    } catch (err) {
      console.error('Erro ao carregar assinatura:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubscribe = async () => {
    if (!selectedPlan) return toast.error('Selecione um plano');
    setCreating(true);
    setPixData(null);
    try {
      const res = await api.post('/subscriptions/create', { plano: selectedPlan, metodo: 'pix' });
      if (res.data.pagamento?.pix) {
        setPixData(res.data.pagamento.pix);
        toast.success('Pix gerado! Escaneie o QR code.');
      } else {
        toast.info(res.data.pagamento?.message || 'Assinatura criada.');
      }
      await loadData();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erro ao criar assinatura');
    } finally {
      setCreating(false);
    }
  };

  const plans = availablePlans.length > 0 ? availablePlans : [
    { id: 'mensal',     nome: '1 Mês',   periodo: '/ mês',      dias: 30  },
    { id: 'trimestral', nome: '3 Meses', periodo: '/ trimestre', dias: 90  },
    { id: 'semestral',  nome: '6 Meses', periodo: '/ semestre',  dias: 180 },
    { id: 'anual',      nome: '1 Ano',   periodo: '/ ano',       dias: 365, destaque: true },
  ];

  const status = currentSubscription?.status;
  const isBlocked = status === 'bloqueado' || status === 'cancelado';
  const isTrial   = status === 'trial';
  const isAtivo   = status === 'ativo';

  const daysLeft = currentSubscription?.trial_ends_at
    ? Math.max(0, Math.ceil((new Date(currentSubscription.trial_ends_at) - new Date()) / 86400000))
    : null;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div style={{ width: 48, height: 48, border: '4px solid #e2e8f0', borderTopColor: '#6366f1', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #0f0c29 0%, #302b63 50%, #24243e 100%)', padding: '40px 16px' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeInUp { from { opacity:0; transform:translateY(24px); } to { opacity:1; transform:translateY(0); } }
        @keyframes pulse-glow { 0%,100% { box-shadow: 0 0 20px rgba(251,191,36,0.4); } 50% { box-shadow: 0 0 40px rgba(251,191,36,0.8); } }
        @keyframes shimmer { 0% { background-position: -200% center; } 100% { background-position: 200% center; } }
        .plan-card { transition: transform 0.25s, box-shadow 0.25s; cursor: pointer; }
        .plan-card:hover { transform: translateY(-6px); }
        .plan-card.selected { transform: translateY(-8px) scale(1.03); }
        .plan-card.featured { animation: pulse-glow 3s ease-in-out infinite; }
        .btn-subscribe { transition: all 0.2s; }
        .btn-subscribe:hover:not(:disabled) { transform: translateY(-2px); filter: brightness(1.1); }
        .btn-subscribe:active:not(:disabled) { transform: translateY(0); }
        .glass { background: rgba(255,255,255,0.07); backdrop-filter: blur(16px); border: 1px solid rgba(255,255,255,0.12); }
        .status-chip { display: inline-flex; align-items: center; gap: 6px; padding: 6px 16px; border-radius: 999px; font-size: 13px; font-weight: 600; }
      `}</style>

      <div style={{ maxWidth: 900, margin: '0 auto', fontFamily: 'Inter, sans-serif' }}>

        {/* ── Header ────────────────────────────── */}
        <div style={{ textAlign: 'center', marginBottom: 48, animation: 'fadeInUp 0.5s ease' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, background: 'rgba(99,102,241,0.2)', border: '1px solid rgba(99,102,241,0.4)', borderRadius: 999, padding: '6px 20px', marginBottom: 20 }}>
            <span style={{ fontSize: 14, color: '#a5b4fc', fontWeight: 600 }}>✦ SaaS Planos</span>
          </div>
          <h1 style={{ fontSize: 44, fontWeight: 900, color: '#fff', margin: 0, lineHeight: 1.1 }}>
            Escolha seu <span style={{ background: 'linear-gradient(90deg, #818cf8, #c084fc, #f472b6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Plano</span>
          </h1>
          <p style={{ color: '#94a3b8', marginTop: 12, fontSize: 17 }}>
            Acesso completo ao A2-PDV para assistência técnica
          </p>
        </div>

        {/* ── Status Banner ─────────────────────── */}
        {currentSubscription && (
          <div className="glass" style={{ borderRadius: 20, padding: '20px 28px', marginBottom: 36, animation: 'fadeInUp 0.5s ease 0.1s both', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 16 }}>
              {isBlocked && (
                <span className="status-chip" style={{ background: 'rgba(239,68,68,0.2)', color: '#fca5a5', border: '1px solid rgba(239,68,68,0.4)' }}>
                  🔒 Acesso Bloqueado
                </span>
              )}
              {isTrial && (
                <span className="status-chip" style={{ background: 'rgba(59,130,246,0.2)', color: '#93c5fd', border: '1px solid rgba(59,130,246,0.4)' }}>
                  ⏳ Período de Teste
                </span>
              )}
              {isAtivo && (
                <span className="status-chip" style={{ background: 'rgba(34,197,94,0.2)', color: '#86efac', border: '1px solid rgba(34,197,94,0.4)' }}>
                  ✅ Ativo
                </span>
              )}
              {isTrial && daysLeft !== null && (
                <span style={{ color: '#94a3b8', fontSize: 14 }}>
                  {daysLeft === 0
                    ? '⚠️ Último dia de trial!'
                    : `${daysLeft} dia${daysLeft !== 1 ? 's' : ''} restante${daysLeft !== 1 ? 's' : ''} no trial`}
                </span>
              )}
              {isAtivo && currentSubscription.assinatura && (
                <span style={{ color: '#94a3b8', fontSize: 14 }}>
                  Plano ativo até <strong style={{ color: '#e2e8f0' }}>{new Date(currentSubscription.assinatura.data_vencimento).toLocaleDateString('pt-BR')}</strong>
                </span>
              )}
            </div>
            {isBlocked && (
              <div style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 12, padding: '10px 16px' }}>
                <p style={{ color: '#fca5a5', fontSize: 13, margin: 0 }}>
                  Selecione um plano e finalize o pagamento para reativar imediatamente.
                </p>
              </div>
            )}
          </div>
        )}

        {/* ── Cards de Planos ───────────────────── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 20, marginBottom: 36, animation: 'fadeInUp 0.5s ease 0.2s both' }}>
          {plans.map((plan) => {
            const meta = PLAN_META[plan.id] || PLAN_META.mensal;
            const isSelected = selectedPlan === plan.id;
            const isFeatured = plan.destaque || plan.id === 'anual';

            return (
              <div
                key={plan.id}
                className={`plan-card glass${isSelected ? ' selected' : ''}${isFeatured && !isSelected ? ' featured' : ''}`}
                onClick={() => setSelectedPlan(plan.id)}
                style={{
                  borderRadius: 22,
                  padding: '28px 22px',
                  position: 'relative',
                  overflow: 'hidden',
                  border: isSelected
                    ? '2px solid rgba(129,140,248,0.8)'
                    : isFeatured
                    ? '2px solid rgba(251,191,36,0.5)'
                    : '1px solid rgba(255,255,255,0.12)',
                  background: isSelected
                    ? 'rgba(99,102,241,0.15)'
                    : isFeatured
                    ? 'rgba(251,191,36,0.08)'
                    : 'rgba(255,255,255,0.05)',
                }}
              >
                {/* Gradient glare */}
                <div style={{ position: 'absolute', top: -40, right: -40, width: 120, height: 120, borderRadius: '50%', background: `linear-gradient(135deg, ${meta.color.replace('from-','').replace('to-','')})`, opacity: 0.15, filter: 'blur(20px)' }} />

                {meta.badge && (
                  <div style={{ position: 'absolute', top: 14, right: 14, background: isFeatured ? 'linear-gradient(135deg, #fbbf24, #f59e0b)' : 'linear-gradient(135deg, #6366f1, #8b5cf6)', color: '#fff', fontSize: 10, fontWeight: 800, padding: '3px 10px', borderRadius: 999, letterSpacing: '0.05em' }}>
                    {meta.badge}
                  </div>
                )}

                <div style={{ fontSize: 32, marginBottom: 12 }}>{meta.icon}</div>
                <h3 style={{ color: '#f1f5f9', fontWeight: 700, fontSize: 18, margin: '0 0 8px' }}>{plan.nome}</h3>
                <div style={{ marginBottom: 8 }}>
                  <span style={{ fontSize: 34, fontWeight: 900, color: '#fff', lineHeight: 1 }}>
                    {plan.preco ? `R$\u00a0${plan.preco.toFixed(2).replace('.', ',')}` : '—'}
                  </span>
                </div>
                <p style={{ color: '#64748b', fontSize: 12, margin: '4px 0 0' }}>{plan.periodo || `${plan.dias} dias`}</p>

                {isSelected && (
                  <div style={{ marginTop: 16, display: 'flex', alignItems: 'center', gap: 6, color: '#818cf8', fontSize: 13, fontWeight: 600 }}>
                    <div style={{ width: 18, height: 18, borderRadius: '50%', background: '#6366f1', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, color: '#fff' }}>✓</div>
                    Selecionado
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* ── Botão Contratar ───────────────────── */}
        <div className="glass" style={{ borderRadius: 20, padding: '28px 32px', marginBottom: 32, animation: 'fadeInUp 0.5s ease 0.3s both' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <p style={{ color: '#94a3b8', fontSize: 13, margin: '0 0 4px' }}>Plano selecionado</p>
              <p style={{ color: '#f1f5f9', fontWeight: 700, fontSize: 20, margin: 0 }}>
                {plans.find(p => p.id === selectedPlan)?.nome || '—'}
                {plans.find(p => p.id === selectedPlan)?.preco && (
                  <span style={{ color: '#818cf8', marginLeft: 10, fontSize: 16 }}>
                    R$ {plans.find(p => p.id === selectedPlan)?.preco.toFixed(2).replace('.', ',')}
                  </span>
                )}
              </p>
              <p style={{ color: '#475569', fontSize: 12, margin: '6px 0 0' }}>Pagamento processado via Pix — ativação imediata</p>
            </div>
            <button
              className="btn-subscribe"
              onClick={handleSubscribe}
              disabled={creating || !selectedPlan}
              style={{
                padding: '14px 36px',
                background: creating ? '#334155' : 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #c084fc 100%)',
                color: '#fff',
                border: 'none',
                borderRadius: 14,
                fontWeight: 700,
                fontSize: 16,
                cursor: creating ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                boxShadow: creating ? 'none' : '0 8px 32px rgba(99,102,241,0.4)',
                opacity: creating ? 0.7 : 1,
              }}
            >
              {creating ? (
                <>
                  <div style={{ width: 18, height: 18, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
                  Gerando Pix...
                </>
              ) : (
                <>Pagar com Pix ⚡</>
              )}
            </button>
          </div>
        </div>

        {/* ── QR Code Pix ───────────────────────── */}
        {pixData && (
          <div className="glass" style={{ borderRadius: 20, padding: '36px 32px', marginBottom: 32, textAlign: 'center', border: '2px solid rgba(34,197,94,0.4)', background: 'rgba(34,197,94,0.05)', animation: 'fadeInUp 0.4s ease' }}>
            <div style={{ fontSize: 40, marginBottom: 8 }}>📱</div>
            <h3 style={{ color: '#86efac', fontWeight: 800, fontSize: 22, margin: '0 0 8px' }}>Pague com Pix</h3>
            <p style={{ color: '#64748b', fontSize: 14, marginBottom: 24 }}>Escaneie ou copie o código abaixo</p>

            {pixData.qr_code_base64 && (
              <img
                src={`data:image/png;base64,${pixData.qr_code_base64}`}
                alt="QR Code Pix"
                style={{ width: 200, height: 200, border: '4px solid rgba(255,255,255,0.15)', borderRadius: 16, margin: '0 auto 24px' }}
              />
            )}

            {pixData.qr_code && (
              <div style={{ background: 'rgba(0,0,0,0.3)', borderRadius: 12, padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 12, textAlign: 'left', maxWidth: 560, margin: '0 auto' }}>
                <code style={{ flex: 1, color: '#94a3b8', fontSize: 11, wordBreak: 'break-all' }}>{pixData.qr_code}</code>
                <button
                  onClick={() => { navigator.clipboard.writeText(pixData.qr_code); toast.success('Código copiado!'); }}
                  style={{ background: '#6366f1', color: '#fff', border: 'none', borderRadius: 8, padding: '8px 14px', cursor: 'pointer', fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap' }}
                >
                  Copiar
                </button>
              </div>
            )}

            <p style={{ color: '#475569', fontSize: 13, marginTop: 20 }}>
              ⚡ Após o pagamento, seu acesso é ativado automaticamente em segundos.
            </p>
          </div>
        )}

        {/* ── Assinatura Atual ──────────────────── */}
        {isAtivo && currentSubscription?.assinatura && (
          <div className="glass" style={{ borderRadius: 20, padding: '28px 32px', animation: 'fadeInUp 0.5s ease 0.4s both' }}>
            <h2 style={{ color: '#f1f5f9', fontWeight: 700, fontSize: 18, margin: '0 0 20px' }}>📋 Assinatura Atual</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 16 }}>
              {[
                { label: 'Plano', value: currentSubscription.assinatura.plano },
                { label: 'Valor', value: `R$ ${currentSubscription.assinatura.valor?.toFixed(2).replace('.', ',')}` },
                { label: 'Início', value: new Date(currentSubscription.assinatura.data_inicio).toLocaleDateString('pt-BR') },
                { label: 'Vencimento', value: new Date(currentSubscription.assinatura.data_vencimento).toLocaleDateString('pt-BR') },
              ].map(({ label, value }) => (
                <div key={label} style={{ background: 'rgba(255,255,255,0.05)', borderRadius: 12, padding: '14px 16px' }}>
                  <p style={{ color: '#64748b', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', margin: '0 0 6px' }}>{label}</p>
                  <p style={{ color: '#f1f5f9', fontWeight: 700, fontSize: 16, margin: 0, textTransform: 'capitalize' }}>{value}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Features ──────────────────────────── */}
        <div style={{ marginTop: 48, textAlign: 'center', animation: 'fadeInUp 0.5s ease 0.5s both' }}>
          <p style={{ color: '#475569', fontSize: 13, marginBottom: 20 }}>TUDO INCLUÍDO EM TODOS OS PLANOS</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 12 }}>
            {['✅ PDV Completo', '✅ Ordens de Serviço', '✅ Estoque', '✅ Financeiro', '✅ Clientes', '✅ Funcionários', '✅ Relatórios', '✅ Suporte'].map(f => (
              <span key={f} style={{ color: '#64748b', fontSize: 13, background: 'rgba(255,255,255,0.05)', padding: '6px 14px', borderRadius: 999, border: '1px solid rgba(255,255,255,0.08)' }}>{f}</span>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
