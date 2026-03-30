import { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import {
  ShieldCheck, ShieldOff, ShieldAlert, Clock, Calendar,
  Wrench, Smartphone, CheckCircle, AlertTriangle, Pen,
  X, RotateCcw, Send, Building2
} from 'lucide-react';

// Usa a mesma origem do app (funciona em dev 5000 e prod)
const API_URL = '';


const formatDate = (d) => {
  if (!d) return '—';
  const [y, m, dd] = d.split('-');
  return `${dd}/${m}/${y}`;
};

const STATUS_MAP = {
  ativa:    { icon: ShieldCheck, color: '#22c55e', bg: '#f0fdf4', text: 'ATIVA', desc: 'Esta garantia está dentro do prazo.' },
  expirada: { icon: ShieldOff,   color: '#94a3b8', bg: '#f8fafc', text: 'EXPIRADA', desc: 'O prazo desta garantia encerrou.' },
  acionada: { icon: ShieldAlert, color: '#f59e0b', bg: '#fffbeb', text: 'EM ANÁLISE', desc: 'Esta garantia foi acionada e está em análise.' },
  cancelada:{ icon: ShieldOff,   color: '#ef4444', bg: '#fef2f2', text: 'CANCELADA', desc: 'Esta garantia foi cancelada.' },
};

// ── Componente Signature Pad ─────────────────────────────────────────
const SignaturePad = ({ onSave, onCancel }) => {
  const canvasRef = useRef(null);
  const [drawing, setDrawing] = useState(false);
  const [isEmpty, setIsEmpty] = useState(true);
  const [lastPos, setLastPos] = useState(null);

  const getPos = (e, canvas) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const touch = e.touches ? e.touches[0] : e;
    return {
      x: (touch.clientX - rect.left) * scaleX,
      y: (touch.clientY - rect.top) * scaleY,
    };
  };

  const startDraw = (e) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    const pos = getPos(e, canvas);
    setDrawing(true);
    setLastPos(pos);
    setIsEmpty(false);
  };

  const draw = (e) => {
    if (!drawing) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const pos = getPos(e, canvas);
    ctx.beginPath();
    ctx.moveTo(lastPos.x, lastPos.y);
    ctx.lineTo(pos.x, pos.y);
    ctx.strokeStyle = '#1e40af';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
    setLastPos(pos);
  };

  const endDraw = (e) => {
    e.preventDefault();
    setDrawing(false);
    setLastPos(null);
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setIsEmpty(true);
  };

  const handleSave = () => {
    if (isEmpty) return;
    const canvas = canvasRef.current;
    const dataUrl = canvas.toDataURL('image/png');
    onSave(dataUrl);
  };

  return (
    <div style={{ background: '#fff', borderRadius: 16, padding: 24, boxShadow: '0 20px 60px rgba(0,0,0,0.15)', maxWidth: 480, width: '100%' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#1e293b', display: 'flex', alignItems: 'center', gap: 8 }}>
          <Pen size={18} color="#2563eb"/> Assinar Garantia
        </h3>
        <button onClick={onCancel} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', padding: 4 }}>
          <X size={20}/>
        </button>
      </div>
      <p style={{ fontSize: 13, color: '#64748b', marginBottom: 16, lineHeight: 1.5 }}>
        Assine no campo abaixo para confirmar o recebimento e os termos da garantia. Sua assinatura será registrada com data, hora e IP.
      </p>
      <div style={{ border: '2px solid #e2e8f0', borderRadius: 12, overflow: 'hidden', background: '#f8fafc', cursor: 'crosshair', position: 'relative' }}>
        <canvas
          ref={canvasRef}
          width={440}
          height={200}
          style={{ display: 'block', width: '100%', height: 200, touchAction: 'none' }}
          onMouseDown={startDraw}
          onMouseMove={draw}
          onMouseUp={endDraw}
          onMouseLeave={endDraw}
          onTouchStart={startDraw}
          onTouchMove={draw}
          onTouchEnd={endDraw}
        />
        {isEmpty && (
          <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', color: '#cbd5e1', fontSize: 14, pointerEvents: 'none', textAlign: 'center' }}>
            <Pen size={28} style={{ marginBottom: 8, opacity: 0.5 }}/><br/>
            Assine aqui
          </div>
        )}
      </div>
      <div style={{ display: 'flex', gap: 12, marginTop: 16 }}>
        <button onClick={clearCanvas}
          style={{ flex: 1, padding: '10px 0', border: '1.5px solid #e2e8f0', borderRadius: 10, background: '#fff', cursor: 'pointer', fontSize: 14, fontWeight: 600, color: '#64748b', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
          <RotateCcw size={14}/> Limpar
        </button>
        <button onClick={handleSave} disabled={isEmpty}
          style={{ flex: 2, padding: '10px 0', border: 'none', borderRadius: 10, background: isEmpty ? '#94a3b8' : '#2563eb', cursor: isEmpty ? 'not-allowed' : 'pointer', fontSize: 14, fontWeight: 700, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
          <Send size={14}/> Confirmar Assinatura
        </button>
      </div>
    </div>
  );
};

// ── Página Pública de Validação ───────────────────────────────────────
const GarantiaPublica = () => {
  const { token } = useParams();
  const [dados, setDados] = useState(null);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState(null);
  const [showSignPad, setShowSignPad] = useState(false);
  const [assinando, setAssinando] = useState(false);
  const [assinadoAgora, setAssinadoAgora] = useState(false);

  useEffect(() => {
    if (!token) { setErro('Token inválido'); setLoading(false); return; }
    fetch(`${API_URL}/api/garantia-publica/${token}`)
      .then(r => r.ok ? r.json() : r.json().then(d => Promise.reject(d.error || 'Erro')))
      .then(data => { setDados(data); setLoading(false); })
      .catch(e => { setErro(typeof e === 'string' ? e : 'Garantia não encontrada'); setLoading(false); });
  }, [token]);

  const handleAssinar = async (assinaturaData) => {
    setAssinando(true);
    try {
      const r = await fetch(`${API_URL}/api/garantia-publica/${token}/assinar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assinatura_data: assinaturaData }),
      });
      if (!r.ok) throw new Error((await r.json()).error);
      setAssinadoAgora(true);
      setShowSignPad(false);
      setDados(prev => ({ ...prev, assinado: true, assinatura_timestamp: new Date().toISOString() }));
    } catch (e) {
      alert('Erro ao registrar assinatura: ' + e.message);
    } finally {
      setAssinando(false);
    }
  };

  // ── Loading ──────────────────────────────────────────────────────
  if (loading) return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #1e3a8a, #1d4ed8)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ textAlign: 'center', color: '#fff' }}>
        <div style={{ width: 48, height: 48, border: '4px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', margin: '0 auto 16px', animation: 'spin 1s linear infinite' }}/>
        <p style={{ margin: 0, fontSize: 16 }}>Verificando garantia...</p>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    </div>
  );

  // ── Erro ─────────────────────────────────────────────────────────
  if (erro || !dados) return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #1e3a8a, #1d4ed8)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <div style={{ background: '#fff', borderRadius: 24, padding: 40, maxWidth: 400, width: '100%', textAlign: 'center', boxShadow: '0 20px 60px rgba(0,0,0,0.2)' }}>
        <ShieldOff size={56} color="#ef4444" style={{ marginBottom: 16 }}/>
        <h2 style={{ margin: '0 0 8px', color: '#1e293b', fontSize: 22, fontWeight: 800 }}>Garantia não encontrada</h2>
        <p style={{ margin: 0, color: '#64748b', fontSize: 14 }}>{erro || 'O código QR escaneado é inválido ou a garantia não existe.'}</p>
      </div>
    </div>
  );

  const statusInfo = STATUS_MAP[dados.status] || STATUS_MAP.ativa;
  const StatusIcon = statusInfo.icon;
  const dias = dados.dias_restantes;
  const isAtiva = dados.status === 'ativa';

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(160deg, #0f172a 0%, #1d4ed8 50%, #1e3a8a 100%)', padding: '40px 16px', fontFamily: 'system-ui, -apple-system, sans-serif' }}>

      {/* Modal de Assinatura */}
      {showSignPad && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: 16 }}>
          <SignaturePad onSave={handleAssinar} onCancel={() => setShowSignPad(false)}/>
        </div>
      )}

      <div style={{ maxWidth: 500, margin: '0 auto' }}>

        {/* Header da loja */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          {dados.loja?.logo_url ? (
            <img src={dados.loja.logo_url} alt="Logo" style={{ width: 72, height: 72, borderRadius: 16, objectFit: 'contain', background: '#fff', padding: 8, marginBottom: 12 }}/>
          ) : (
            <div style={{ width: 72, height: 72, borderRadius: 16, background: 'rgba(255,255,255,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px' }}>
              <Building2 size={36} color="#fff"/>
            </div>
          )}
          <h1 style={{ margin: '0 0 4px', color: '#fff', fontSize: 22, fontWeight: 900, letterSpacing: -0.5 }}>
            {dados.loja?.nome}
          </h1>
          {dados.loja?.telefone && (
            <p style={{ margin: 0, color: 'rgba(255,255,255,0.7)', fontSize: 14 }}>{dados.loja.telefone}</p>
          )}
        </div>

        {/* Card principal */}
        <div style={{ background: '#fff', borderRadius: 24, overflow: 'hidden', boxShadow: '0 24px 60px rgba(0,0,0,0.3)' }}>

          {/* Banner de status */}
          <div style={{ background: statusInfo.bg, padding: '24px 24px 20px', borderBottom: `3px solid ${statusInfo.color}20` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{ width: 60, height: 60, borderRadius: 14, background: `${statusInfo.color}20`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <StatusIcon size={30} color={statusInfo.color}/>
              </div>
              <div>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: statusInfo.color, color: '#fff', borderRadius: 20, padding: '3px 12px', fontSize: 11, fontWeight: 800, letterSpacing: 1, marginBottom: 4 }}>
                  {statusInfo.text}
                </div>
                <p style={{ margin: 0, fontSize: 14, color: '#475569', lineHeight: 1.4 }}>{statusInfo.desc}</p>
              </div>
            </div>
          </div>

          {/* Número e período */}
          <div style={{ padding: '20px 24px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <p style={{ margin: '0 0 2px', fontSize: 11, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 1, fontWeight: 700 }}>Nº da Garantia</p>
                <p style={{ margin: 0, fontSize: 20, fontWeight: 900, color: '#1e293b' }}>{dados.numero_garantia}</p>
                {dados.numero_os && <p style={{ margin: '4px 0 0', fontSize: 12, color: '#64748b' }}>OS: {dados.numero_os}</p>}
              </div>
              <div style={{ textAlign: 'right' }}>
                <p style={{ margin: '0 0 2px', fontSize: 11, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 1, fontWeight: 700 }}>Dias restantes</p>
                <p style={{ margin: 0, fontSize: 28, fontWeight: 900, color: isAtiva ? (dias <= 30 ? '#f59e0b' : '#22c55e') : '#94a3b8' }}>
                  {isAtiva ? dias : '—'}
                </p>
              </div>
            </div>

            {/* Barra de progresso */}
            {isAtiva && dados.dias_garantia && (
              <div style={{ marginTop: 12 }}>
                <div style={{ background: '#e2e8f0', borderRadius: 99, height: 6 }}>
                  <div style={{ width: `${Math.min(100, (dias / dados.dias_garantia) * 100)}%`, background: dias <= 30 ? '#f59e0b' : '#22c55e', height: 6, borderRadius: 99, transition: 'width 1s ease' }}/>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
                  <span style={{ fontSize: 11, color: '#94a3b8' }}>{formatDate(dados.data_inicio)}</span>
                  <span style={{ fontSize: 11, color: '#94a3b8' }}>{formatDate(dados.data_fim)}</span>
                </div>
              </div>
            )}
          </div>

          {/* Detalhes */}
          <div style={{ padding: '20px 24px' }}>

            {/* Período */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
              <div style={{ background: '#f0fdf4', borderRadius: 12, padding: '12px 14px' }}>
                <p style={{ margin: '0 0 4px', fontSize: 11, color: '#16a34a', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4 }}>
                  <Calendar size={12}/> INÍCIO
                </p>
                <p style={{ margin: 0, fontSize: 16, fontWeight: 800, color: '#166534' }}>{formatDate(dados.data_inicio)}</p>
              </div>
              <div style={{ background: isAtiva ? '#f0fdf4' : '#fef2f2', borderRadius: 12, padding: '12px 14px' }}>
                <p style={{ margin: '0 0 4px', fontSize: 11, color: isAtiva ? '#16a34a' : '#dc2626', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4 }}>
                  <Clock size={12}/> VENCIMENTO
                </p>
                <p style={{ margin: 0, fontSize: 16, fontWeight: 800, color: isAtiva ? '#166534' : '#991b1b' }}>{formatDate(dados.data_fim)}</p>
              </div>
            </div>

            {/* Cliente */}
            {dados.cliente_nome && (
              <div style={{ marginBottom: 12 }}>
                <p style={{ margin: '0 0 4px', fontSize: 11, color: '#94a3b8', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1 }}>Cliente</p>
                <p style={{ margin: 0, fontSize: 15, fontWeight: 600, color: '#1e293b' }}>{dados.cliente_nome}</p>
              </div>
            )}

            {/* Equipamento */}
            {dados.equipamento && (
              <div style={{ marginBottom: 12 }}>
                <p style={{ margin: '0 0 4px', fontSize: 11, color: '#94a3b8', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1, display: 'flex', alignItems: 'center', gap: 4 }}>
                  <Smartphone size={11}/> Equipamento
                </p>
                <p style={{ margin: 0, fontSize: 15, fontWeight: 600, color: '#1e293b' }}>
                  {dados.equipamento}
                  {dados.imei_parcial && <span style={{ marginLeft: 8, fontSize: 12, color: '#94a3b8', fontWeight: 400 }}>IMEI: {dados.imei_parcial}</span>}
                </p>
              </div>
            )}

            {/* Serviço */}
            {dados.descricao && (
              <div style={{ marginBottom: 12 }}>
                <p style={{ margin: '0 0 4px', fontSize: 11, color: '#94a3b8', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1, display: 'flex', alignItems: 'center', gap: 4 }}>
                  <Wrench size={11}/> Serviço coberto
                </p>
                <p style={{ margin: 0, fontSize: 14, color: '#475569', lineHeight: 1.6, background: '#f8fafc', borderRadius: 10, padding: '10px 14px' }}>{dados.descricao}</p>
              </div>
            )}

            {/* Assinatura */}
            <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: 16, marginTop: 8 }}>
              {(dados.assinado || assinadoAgora) ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#f0fdf4', borderRadius: 12, padding: '12px 16px' }}>
                  <CheckCircle size={20} color="#22c55e"/>
                  <div>
                    <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#166534' }}>Garantia assinada digitalmente</p>
                    {dados.assinatura_timestamp && (
                      <p style={{ margin: '2px 0 0', fontSize: 12, color: '#64748b' }}>
                        {new Date(dados.assinatura_timestamp).toLocaleString('pt-BR')}
                      </p>
                    )}
                  </div>
                </div>
              ) : isAtiva ? (
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12, padding: '10px 14px', background: '#fef3c7', borderRadius: 10 }}>
                    <AlertTriangle size={16} color="#d97706"/>
                    <p style={{ margin: 0, fontSize: 13, color: '#92400e' }}>Esta garantia ainda não foi assinada pelo cliente.</p>
                  </div>
                  <button onClick={() => setShowSignPad(true)}
                    style={{ width: '100%', padding: '14px 0', border: 'none', borderRadius: 14, background: 'linear-gradient(135deg, #2563eb, #1d4ed8)', color: '#fff', fontSize: 15, fontWeight: 800, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, boxShadow: '0 4px 14px rgba(37,99,235,0.4)' }}>
                    <Pen size={18}/> Assinar Garantia Agora
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#f8fafc', borderRadius: 12, padding: '12px 16px' }}>
                  <ShieldOff size={18} color="#94a3b8"/>
                  <p style={{ margin: 0, fontSize: 14, color: '#94a3b8' }}>Garantia não disponível para assinatura.</p>
                </div>
              )}
            </div>
          </div>

          {/* Rodapé */}
          <div style={{ padding: '14px 24px', background: '#f8fafc', borderTop: '1px solid #e2e8f0', textAlign: 'center' }}>
            <p style={{ margin: 0, fontSize: 11, color: '#94a3b8' }}>
              Consulta realizada em {new Date().toLocaleString('pt-BR')} · Validação oficial via QR Code
            </p>
            {dados.loja?.nome && (
              <p style={{ margin: '4px 0 0', fontSize: 12, color: '#64748b', fontWeight: 600 }}>{dados.loja.nome}</p>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

export default GarantiaPublica;
