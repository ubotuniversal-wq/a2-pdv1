import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import Confetti from 'react-confetti';
import { useWindowSize } from 'react-use';
import {
  ShoppingBag,
  TrendingUp,
  Package,
  Users,
  BarChart3,
  Shield,
  Zap,
  Check,
  ArrowRight,
  Smartphone,
  DollarSign,
  Clock,
  Star,
  Menu,
  X,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Wrench,
  FileText,
  Settings,
  Play,
  Store,
} from "lucide-react";

// SVG Oficial do WhatsApp
const WhatsAppIcon = ({ className = "w-6 h-6" }) => (
  <svg className={className} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="16" cy="16" r="16" fill="#25D366"/>
    <path d="M23.5 8.5C21.5 6.5 18.9 5.4 16.1 5.4C10.3 5.4 5.6 10.1 5.6 15.9C5.6 17.8 6.1 19.6 7 21.2L5.5 26.6L11.1 25.1C12.6 25.9 14.3 26.4 16.1 26.4C21.9 26.4 26.6 21.7 26.6 15.9C26.6 13.1 25.5 10.5 23.5 8.5ZM16.1 24.5C14.5 24.5 12.9 24.1 11.5 23.3L11.1 23.1L7.8 24L8.7 20.8L8.5 20.4C7.6 18.9 7.1 17.2 7.1 15.5C7.1 11.1 10.7 7.5 16.1 7.5C18.7 7.5 21.1 8.5 22.9 10.3C24.7 12.1 25.7 14.4 25.7 16.9C25.5 21.6 21.9 24.5 16.1 24.5ZM21.8 18.2C21.5 18.1 20.1 17.4 19.8 17.3C19.5 17.2 19.3 17.1 19.1 17.4C18.9 17.7 18.4 18.3 18.2 18.5C18 18.7 17.8 18.7 17.5 18.6C17.2 18.5 16.3 18.2 15.1 17.1C14.2 16.3 13.6 15.3 13.4 15C13.2 14.7 13.4 14.5 13.5 14.3C13.7 14.1 13.9 13.9 14 13.7C14.1 13.5 14.2 13.4 14.3 13.2C14.4 13 14.3 12.8 14.2 12.7C14.1 12.6 13.6 11.2 13.3 10.6C13 10 12.8 10.1 12.6 10.1H12C11.8 10.1 11.5 10.2 11.2 10.5C10.9 10.8 10.2 11.5 10.2 12.9C10.2 14.3 11.2 15.7 11.4 15.9C11.6 16.1 13.6 19.1 16.5 20.3C17.2 20.6 17.8 20.8 18.3 20.9C19 21.1 19.7 21.1 20.2 21C20.8 20.9 21.9 20.3 22.2 19.6C22.4 18.9 22.4 18.4 22.3 18.3C22.2 18.3 22 18.3 21.8 18.2Z" fill="white"/>
  </svg>
);

const LandingPage = () => {
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeFaq, setActiveFaq] = useState(null);
  const [currentTestimonial, setCurrentTestimonial] = useState(0);

  // ── Roleta de Prêmios ──
  const [wheelOpen, setWheelOpen] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [wheelDeg, setWheelDeg] = useState(0);
  const [prize, setPrize] = useState(null);
  const [hasSpun, setHasSpun] = useState(() => !!localStorage.getItem('a2pdv_spun'));
  const [showPrize, setShowPrize] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  
  const { width, height } = useWindowSize();

  const wheelPrizes = [
    { label: 'Anual +\n2 Meses Grátis', short: '🎁 Plano Anual + 2 Meses GRÁTIS', color: '#6366f1', code: 'ANUAL2M' },
    { label: '10% OFF\nno Plano',        short: '💰 10% de Desconto na Assinatura', color: '#22c55e', code: '10OFF'  },
    { label: 'Trimestral +\n1 Mês Grátis', short: '🏆 Plano Trimestral + 1 Mês GRÁTIS', color: '#f59e0b', code: 'TRIM1M' },
    { label: '10% OFF\nno Plano',        short: '💰 10% de Desconto na Assinatura', color: '#3b82f6', code: '10OFF'  },
    { label: 'Anual +\n2 Meses Grátis', short: '🎁 Plano Anual + 2 Meses GRÁTIS', color: '#ec4899', code: 'ANUAL2M' },
    { label: '21 Dias\nGRÁTIS',          short: '🎉 Teste Estendido: 21 Dias GRÁTIS', color: '#8b5cf6', code: '21DIAS' },
    { label: 'Trimestral +\n1 Mês Grátis', short: '🏆 Plano Trimestral + 1 Mês GRÁTIS', color: '#ef4444', code: 'TRIM1M' },
    { label: '10% OFF\nno Plano',        short: '💰 10% de Desconto na Assinatura', color: '#14b8a6', code: '10OFF'  },
  ];

  const spinWheel = () => {
    if (spinning || hasSpun) return;
    setSpinning(true);
    const segCount = wheelPrizes.length;
    const segDeg   = 360 / segCount;
    const winner   = Math.floor(Math.random() * segCount);
    const extra    = 5 * 360;
    const landing  = extra + (360 - winner * segDeg - segDeg / 2);
    setWheelDeg(prev => prev + landing);
    
    const wonPrize = wheelPrizes[winner];
    
    setTimeout(() => {
      setPrize(wonPrize);
      setSpinning(false);
      setHasSpun(true);
      setShowPrize(true);
      localStorage.setItem('a2pdv_spun', '1');
      
      // Enviar email com o prêmio
      fetch('http://localhost:3001/api/auth/roleta-premio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: userEmail,
          code: wonPrize.code,
          prizeName: wonPrize.short
        })
      }).catch(err => console.error('Erro ao enviar prêmio:', err));

    }, 4500);
  };

  // Gera os segmentos SVG da roleta
  const buildWheelSegments = () => {
    const n = wheelPrizes.length;
    const r = 150;
    const cx = 160; const cy = 160;
    const segAngle = (2 * Math.PI) / n;
    return wheelPrizes.map((p, i) => {
      const startAngle = i * segAngle - Math.PI / 2;
      const endAngle   = startAngle + segAngle;
      const x1 = cx + r * Math.cos(startAngle);
      const y1 = cy + r * Math.sin(startAngle);
      const x2 = cx + r * Math.cos(endAngle);
      const y2 = cy + r * Math.sin(endAngle);
      const midAngle = startAngle + segAngle / 2;
      const tx = cx + (r * 0.65) * Math.cos(midAngle);
      const ty = cy + (r * 0.65) * Math.sin(midAngle);
      const textRotation = (midAngle * 180) / Math.PI + 90;
      const lines = p.label.split('\n');
      return (
        <g key={i}>
          <path
            d={`M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2} Z`}
            fill={p.color}
            stroke="#fff"
            strokeWidth="2"
          />
          <text
            x={tx} y={ty}
            textAnchor="middle"
            dominantBaseline="middle"
            transform={`rotate(${textRotation}, ${tx}, ${ty})`}
            fill="#fff"
            fontSize="10"
            fontWeight="bold"
            fontFamily="Inter, sans-serif"
          >
            {lines.map((line, li) => (
              <tspan key={li} x={tx} dy={li === 0 ? '-0.5em' : '1.2em'}>{line}</tspan>
            ))}
          </text>
        </g>
      );
    });
  };

  const features = [
    {
      icon: ShoppingBag,
      title: "Gestão de Vendas",
      description:
        "Controle completo de vendas com geração automática de recibos em PDF e histórico detalhado",
      color: "bg-blue-500",
    },
    {
      icon: Package,
      title: "Controle de Estoque",
      description:
        "Gerencie produtos com categorias, alertas de estoque baixo e código de barras",
      color: "bg-green-500",
    },
    {
      icon: Users,
      title: "Gestão de Clientes",
      description:
        "Cadastro completo de clientes com histórico de compras e serviços realizados",
      color: "bg-purple-500",
    },
    {
      icon: BarChart3,
      title: "Analytics Avançado",
      description:
        "Dashboards interativos com gráficos e relatórios detalhados em tempo real",
      color: "bg-orange-500",
    },
    {
      icon: DollarSign,
      title: "Controle Financeiro",
      description:
        "Gestão financeira completa com relatórios de lucro, despesas e fluxo de caixa",
      color: "bg-emerald-500",
    },
    {
      icon: Wrench,
      title: "Ordens de Serviço",
      description:
        "Gerencie reparos e assistência técnica com acompanhamento de status",
      color: "bg-red-500",
    },
  ];

  const howItWorks = [
    {
      step: 1,
      icon: FileText,
      title: "Cadastre-se",
      description:
        "Crie sua conta em menos de 2 minutos com seus dados básicos",
    },
    {
      step: 2,
      icon: Settings,
      title: "Configure",
      description:
        "Personalize o sistema com seus produtos, clientes e preferências",
    },
    {
      step: 3,
      icon: Play,
      title: "Comece a Usar",
      description:
        "Pronto! Gerencie sua loja de forma profissional e eficiente",
    },
  ];

  const testimonials = [
    {
      name: "Carlos Silva",
      role: "Proprietário - TechCell RN",
      content:
        "O A2-PDV transformou completamente a gestão da minha loja. Agora consigo ter controle total de vendas e estoque em tempo real!",
      rating: 5,
      avatar: "bg-blue-500",
    },
    {
      name: "Maria Santos",
      role: "Gerente - MobileStore",
      content:
        "Sistema intuitivo e fácil de usar. A equipe se adaptou rapidamente e os relatórios me ajudam muito nas decisões.",
      rating: 5,
      avatar: "bg-purple-500",
    },
    {
      name: "João Oliveira",
      role: "Dono - Cell Repair Pro",
      content:
        "Melhor investimento que fiz para minha assistência técnica! As ordens de serviço ficaram muito mais organizadas.",
      rating: 5,
      avatar: "bg-green-500",
    },
  ];

  const faqs = [
    {
      question: "Como faço para começar a usar o sistema?",
      answer:
        "Basta se cadastrar com seus dados, e você terá acesso imediato a 14 dias de teste grátis com todas as funcionalidades.",
    },
    {
      question: "Posso cancelar a qualquer momento?",
      answer:
        "Sim! Não há fidelidade. Você pode cancelar sua assinatura a qualquer momento sem custos adicionais.",
    },
    {
      question: "Preciso instalar algo no computador?",
      answer:
        "Não! O A2-PDV é 100% online (na nuvem). Basta acessar pelo navegador de qualquer dispositivo.",
    },
    {
      question: "Meus dados estão seguros?",
      answer:
        "Sim! Utilizamos criptografia de ponta a ponta e backup automático diário para garantir a segurança dos seus dados.",
    },
    {
      question: "Vocês oferecem suporte técnico?",
      answer:
        "Sim! Oferecemos suporte dedicado via WhatsApp de segunda a sábado, das 8h às 18h.",
    },
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTestimonial((prev) => (prev + 1) % testimonials.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [testimonials.length]);

  const nextTestimonial = () => {
    setCurrentTestimonial((prev) => (prev + 1) % testimonials.length);
  };

  const prevTestimonial = () => {
    setCurrentTestimonial(
      (prev) => (prev - 1 + testimonials.length) % testimonials.length,
    );
  };

  return (
    <div className="min-h-screen bg-white overflow-x-hidden">
      <nav className="fixed top-0 w-full bg-white/95 backdrop-blur-md shadow-sm z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div
              className="flex items-center gap-2 cursor-pointer"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            >
              <img
                src="/images/logo-a2pdv.png"
                alt="A2-PDV"
                className="h-10 w-auto"
                onError={(e) => {
                  e.target.style.display = "none";
                  e.target.nextSibling.style.display = "flex";
                }}
              />
              <div className="hidden items-center gap-2">
                <Smartphone className="w-8 h-8 text-primary-600" />
                <span className="text-2xl font-bold text-gray-900">A2-PDV</span>
              </div>
            </div>

            <div className="hidden md:flex items-center gap-8">
              <a
                href="#features"
                className="text-gray-600 hover:text-primary-600 transition font-medium"
              >
                Recursos
              </a>
              <a
                href="#how-it-works"
                className="text-gray-600 hover:text-primary-600 transition font-medium"
              >
                Como Funciona
              </a>
              <a
                href="#testimonials"
                className="text-gray-600 hover:text-primary-600 transition font-medium"
              >
                Depoimentos
              </a>
              <a
                href="#pricing"
                className="text-gray-600 hover:text-primary-600 transition font-medium"
              >
                Planos
              </a>
              <a
                href="#faq"
                className="text-gray-600 hover:text-primary-600 transition font-medium"
              >
                FAQ
              </a>
            </div>

            <div className="hidden md:flex items-center gap-4">
              <button
                onClick={() => navigate("/login")}
                className="text-gray-700 hover:text-primary-600 transition font-medium px-4 py-2"
              >
                Entrar
              </button>
              <button
                onClick={() => navigate("/register")}
                className="bg-primary-600 hover:bg-primary-700 text-white font-medium px-6 py-2.5 rounded-lg transition-all shadow-lg shadow-primary-600/30 hover:shadow-xl hover:shadow-primary-600/40"
              >
                Cadastre-se Grátis
              </button>
            </div>

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden text-gray-600 hover:text-gray-900 p-2"
            >
              {mobileMenuOpen ? (
                <X className="w-6 h-6" />
              ) : (
                <Menu className="w-6 h-6" />
              )}
            </button>
          </div>

          {mobileMenuOpen && (
            <div className="md:hidden border-t py-4 space-y-2 bg-white">
              <a
                href="#features"
                className="block px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg font-medium"
                onClick={() => setMobileMenuOpen(false)}
              >
                Recursos
              </a>
              <a
                href="#how-it-works"
                className="block px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg font-medium"
                onClick={() => setMobileMenuOpen(false)}
              >
                Como Funciona
              </a>
              <a
                href="#testimonials"
                className="block px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg font-medium"
                onClick={() => setMobileMenuOpen(false)}
              >
                Depoimentos
              </a>
              <a
                href="#pricing"
                className="block px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg font-medium"
                onClick={() => setMobileMenuOpen(false)}
              >
                Planos
              </a>
              <a
                href="#faq"
                className="block px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg font-medium"
                onClick={() => setMobileMenuOpen(false)}
              >
                FAQ
              </a>
              <div className="pt-4 space-y-2 border-t mt-4">
                <button
                  onClick={() => navigate("/login")}
                  className="block w-full text-left px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg font-medium"
                >
                  Entrar
                </button>
                <button
                  onClick={() => navigate("/register")}
                  className="block w-full bg-primary-600 text-white text-center py-3 rounded-lg font-medium"
                >
                  Cadastre-se Grátis
                </button>
              </div>
            </div>
          )}
        </div>
      </nav>

      <section className="pt-32 pb-20 px-4 bg-gradient-to-br from-primary-50 via-white to-blue-50">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-8">
              <div className="inline-block">
                <span className="bg-gradient-to-r from-primary-100 to-blue-100 text-primary-700 px-4 py-2 rounded-full text-sm font-semibold flex items-center gap-2">
                  <Zap className="w-4 h-4" />
                  Sistema Completo de Gestão
                </span>
              </div>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-gray-900 leading-tight">
                Gerencie sua
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-600 to-blue-600">
                  {" "}
                  assistência técnica{" "}
                </span>
                com inteligência
              </h1>
              <p className="text-lg sm:text-xl text-gray-600 leading-relaxed">
                Sistema completo para lojas e assistências de celulares.
                Controle vendas, estoque, clientes e financeiro em uma única
                plataforma profissional.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <button
                  onClick={() => navigate("/register")}
                  className="group bg-primary-600 hover:bg-primary-700 text-white flex items-center justify-center gap-2 text-lg px-8 py-4 rounded-xl font-semibold shadow-lg shadow-primary-600/30 hover:shadow-xl hover:shadow-primary-600/40 transition-all"
                >
                  Começar Grátis
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </button>
                <button
                  onClick={() =>
                    document
                      .getElementById("features")
                      .scrollIntoView({ behavior: "smooth" })
                  }
                  className="bg-white border-2 border-gray-200 hover:border-primary-300 text-gray-700 flex items-center justify-center gap-2 text-lg px-8 py-4 rounded-xl font-semibold hover:shadow-lg transition-all"
                >
                  Conhecer Recursos
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-6 pt-4">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center">
                    <Check className="w-4 h-4 text-green-600" />
                  </div>
                  <span className="text-gray-700 font-medium">
                    14 dias grátis
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center">
                    <Check className="w-4 h-4 text-green-600" />
                  </div>
                  <span className="text-gray-700 font-medium">100% Online</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center">
                    <Check className="w-4 h-4 text-green-600" />
                  </div>
                  <span className="text-gray-700 font-medium">
                    Suporte Dedicado
                  </span>
                </div>
              </div>
            </div>

            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-primary-400 to-blue-500 rounded-2xl blur-3xl opacity-20"></div>
              <div className="relative bg-gray-900 rounded-2xl overflow-visible shadow-2xl border border-gray-800 p-2 lg:ml-8">
                <div className="flex items-center gap-2 px-3 pb-2 pt-2 border-b border-gray-800">
                  <div className="w-3 h-3 rounded-full bg-red-500"></div>
                  <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                  <div className="w-3 h-3 rounded-full bg-green-500"></div>
                </div>
                <div className="bg-gray-800 rounded-xl p-4 mt-2 h-72">
                   <div className="flex justify-between items-center mb-6">
                      <div className="h-4 w-32 bg-gray-700 rounded"></div>
                      <div className="flex gap-2">
                        <div className="h-6 w-6 bg-primary-600 rounded-full"></div>
                        <div className="h-6 w-20 bg-green-500 rounded-full"></div>
                      </div>
                   </div>
                   <div className="grid grid-cols-2 gap-4 mb-4">
                      <div className="bg-gray-700 rounded-xl p-4 h-24 flex flex-col justify-between">
                        <div className="h-3 w-24 bg-gray-500 rounded mb-2"></div>
                        <div className="h-6 w-32 bg-white rounded"></div>
                      </div>
                      <div className="bg-gray-700 rounded-xl p-4 h-24 flex flex-col justify-between">
                        <div className="h-3 w-24 bg-gray-500 rounded mb-2"></div>
                        <div className="h-6 w-16 bg-white rounded"></div>
                      </div>
                   </div>
                   <div className="h-16 bg-gray-700 rounded-xl w-full"></div>
                </div>
                <div className="absolute -left-6 bottom-12 bg-white/95 backdrop-blur-sm p-4 rounded-xl shadow-2xl border border-gray-100 flex items-center gap-4 animate-[bounce_3s_ease-in-out_infinite] z-20">
                    <div className="w-12 h-12 rounded-full bg-primary-100 flex items-center justify-center">
                      <DollarSign className="w-6 h-6 text-primary-600" />
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 font-medium">Venda Aprovada</p>
                      <p className="text-lg font-bold text-gray-900">R$ 1.250,00</p>
                    </div>
                </div>
                <div className="absolute -right-8 top-20 bg-white/95 backdrop-blur-sm p-4 rounded-xl shadow-2xl border border-gray-100 flex items-center gap-3 animate-[bounce_4s_ease-in-out_infinite] z-20 shadow-green-500/20">
                     <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                      <WhatsAppIcon className="w-5 h-5" />
                     </div>
                     <div>
                       <p className="text-xs text-gray-500 font-medium">WhatsApp Automático</p>
                       <p className="text-sm font-bold text-gray-900">O.S pronta! ✅</p>
                     </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-12 bg-gray-50 border-y border-gray-100">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            <div>
              <p className="text-4xl font-bold text-primary-600">500+</p>
              <p className="text-gray-600 mt-1">Lojas Ativas</p>
            </div>
            <div>
              <p className="text-4xl font-bold text-primary-600">50k+</p>
              <p className="text-gray-600 mt-1">Vendas Processadas</p>
            </div>
            <div>
              <p className="text-4xl font-bold text-primary-600">98%</p>
              <p className="text-gray-600 mt-1">Satisfação</p>
            </div>
            <div>
              <p className="text-4xl font-bold text-primary-600">24/7</p>
              <p className="text-gray-600 mt-1">Sistema Online</p>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-16">
            <span className="text-primary-600 font-semibold uppercase tracking-wide text-sm">
              Recursos Poderosos
            </span>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-gray-900 mb-4 mt-2">
              Tudo que você precisa em um só lugar
            </h2>
            <p className="text-lg sm:text-xl text-gray-600 max-w-2xl mx-auto">
              Recursos profissionais para transformar a gestão da sua loja ou
              assistência técnica
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <div
                key={index}
                className="bg-white p-8 rounded-2xl border border-gray-100 shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1 group"
              >
                <div
                  className={`w-14 h-14 ${feature.color} rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform shadow-lg`}
                >
                  <feature.icon className="w-7 h-7 text-white" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">
                  {feature.title}
                </h3>
                <p className="text-gray-600 leading-relaxed">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-24 bg-gray-900 text-white overflow-hidden relative">
        <div className="absolute top-0 right-0 -mr-20 -mt-20 w-96 h-96 rounded-full bg-primary-600 blur-[120px] opacity-30"></div>
        <div className="absolute bottom-0 left-0 -ml-20 -mb-20 w-96 h-96 rounded-full bg-green-500 blur-[120px] opacity-20"></div>
        
        <div className="max-w-7xl mx-auto px-4 relative z-10">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div>
              <span className="text-primary-400 font-semibold uppercase tracking-wide text-sm mb-2 block">
                Exclusividade A2 PDV
              </span>
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-6">
                O único com <span className="text-green-400">WhatsApp Automático</span>
              </h2>
              <p className="text-gray-400 text-lg mb-8 leading-relaxed">
                Pare de perder tempo avisando os clientes um por um. Nosso sistema dispara mensagens no WhatsApp automaticamente sempre que o status do reparo da assistência técnica muda.
              </p>
              
              <div className="space-y-6">
                <div className="flex gap-4">
                  <div className="w-14 h-14 bg-green-500/20 rounded-xl flex items-center justify-center flex-shrink-0">
                    <WhatsAppIcon className="w-8 h-8" />
                  </div>
                  <div>
                    <h4 className="font-bold text-xl">Atualizações em tempo real</h4>
                    <p className="text-gray-400 mt-1 leading-relaxed">Seu cliente recebe "O orçamento foi aprovado" ou "Seu aparelho está pronto para retirada" direto no celular dele, passando extrema credibilidade.</p>
                  </div>
                </div>
                <div className="flex gap-4 mt-6">
                  <div className="w-14 h-14 bg-primary-500/20 rounded-xl flex items-center justify-center flex-shrink-0">
                    <Store className="w-7 h-7 text-primary-400" />
                  </div>
                  <div>
                    <h4 className="font-bold text-xl">Sua Vitrine Online Grátis</h4>
                    <p className="text-gray-400 mt-1 leading-relaxed">Os produtos do seu estoque vão direto para um link exclusivo com a sua marca. Seu cliente compra de casa, sem você pagar taxas extras de plataforma.</p>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="relative mx-auto w-full max-w-sm lg:max-w-md">
               <div className="bg-gray-800 border border-gray-700 rounded-3xl p-6 shadow-[0_0_50px_rgba(34,197,94,0.15)] relative z-20">
                 <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-700">
                   <div className="w-10 h-10 bg-green-500 rounded-full flex items-center justify-center">
                     <WhatsAppIcon className="w-6 h-6" />
                   </div>
                   <div>
                     <p className="font-bold text-white text-lg">WhatsApp</p>
                     <p className="text-xs text-green-400">Online</p>
                   </div>
                 </div>
                 <div className="space-y-4">
                   <div className="flex gap-3">
                     <div className="w-8 h-8 rounded-full bg-gray-600 flex-shrink-0 flex items-center justify-center text-xs font-bold text-white">A2</div>
                     <div className="bg-gray-700 p-3 rounded-2xl rounded-tl-none max-w-[85%] text-gray-200">
                       <p className="text-sm">Olá João, a O.S 1024 (iPhone 13) está <b>Aguardando Aprovação</b>. O valor ficou R$ 350,00.</p>
                       <p className="text-[10px] text-gray-400 mt-1 text-right">10:42</p>
                     </div>
                   </div>
                   <div className="flex gap-3 flex-row-reverse">
                     <div className="bg-green-600 p-3 rounded-2xl rounded-tr-none max-w-[85%] text-white">
                       <p className="text-sm">Pode aprovar! Fico no aguardo.</p>
                       <p className="text-[10px] text-green-200 mt-1 text-right">10:45</p>
                     </div>
                   </div>
                   <div className="flex gap-3">
                     <div className="w-8 h-8 rounded-full bg-gray-600 flex-shrink-0 flex items-center justify-center text-xs font-bold text-white">A2</div>
                     <div className="bg-gray-700 p-3 rounded-2xl rounded-tl-none max-w-[85%] text-gray-200">
                       <p className="text-sm">Temos boas notícias! Seu aparelho está <b>Pronto para Retirada</b>. A2 PDV agradece!</p>
                       <p className="text-[10px] text-gray-400 mt-1 text-right">14:30</p>
                     </div>
                   </div>
                 </div>
               </div>
               
               <div className="absolute -bottom-6 -right-6 bg-white rounded-xl p-4 shadow-xl z-30 animate-pulse border border-gray-100 hidden sm:flex items-center gap-3">
                 <div className="w-10 h-10 bg-yellow-100 rounded-full flex items-center justify-center">
                   <Star className="w-5 h-5 text-yellow-500 fill-yellow-500" />
                 </div>
                 <div>
                   <p className="text-sm font-bold text-gray-900">Cliente Satisfeito</p>
                   <p className="text-xs text-gray-500">Avaliação 5 estrelas</p>
                 </div>
               </div>
            </div>
          </div>
        </div>
      </section>

      <section
        id="how-it-works"
        className="py-24 bg-gradient-to-br from-gray-50 to-white"
      >
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-16">
            <span className="text-primary-600 font-semibold uppercase tracking-wide text-sm">
              Simples e Rápido
            </span>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-gray-900 mb-4 mt-2">
              Como Funciona
            </h2>
            <p className="text-lg sm:text-xl text-gray-600 max-w-2xl mx-auto">
              Comece a usar em apenas 3 passos simples
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {howItWorks.map((step, index) => (
              <div key={index} className="relative text-center">
                <div className="w-20 h-20 bg-primary-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-primary-600/30">
                  <step.icon className="w-10 h-10 text-white" />
                </div>
                <div
                  className="absolute top-10 left-1/2 w-full h-0.5 bg-primary-200 -z-10 hidden md:block"
                  style={{
                    display:
                      index === howItWorks.length - 1 ? "none" : undefined,
                  }}
                ></div>
                <span className="inline-block bg-primary-100 text-primary-700 text-sm font-bold px-3 py-1 rounded-full mb-4">
                  Passo {step.step}
                </span>
                <h3 className="text-xl font-bold text-gray-900 mb-3">
                  {step.title}
                </h3>
                <p className="text-gray-600">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="testimonials" className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-16">
            <span className="text-primary-600 font-semibold uppercase tracking-wide text-sm">
              Depoimentos
            </span>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-gray-900 mb-4 mt-2">
              O que nossos clientes dizem
            </h2>
          </div>

          <div className="relative max-w-4xl mx-auto">
            <button
              onClick={prevTestimonial}
              className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-4 lg:-translate-x-12 w-12 h-12 bg-white rounded-full shadow-lg flex items-center justify-center hover:bg-gray-50 transition z-10"
            >
              <ChevronLeft className="w-6 h-6 text-gray-600" />
            </button>

            <div className="bg-gray-50 rounded-2xl p-8 md:p-12">
              <div className="flex items-center gap-1 mb-6">
                {[...Array(testimonials[currentTestimonial].rating)].map(
                  (_, i) => (
                    <Star
                      key={i}
                      className="w-5 h-5 text-yellow-400 fill-yellow-400"
                    />
                  ),
                )}
              </div>
              <p className="text-xl md:text-2xl text-gray-700 mb-8 leading-relaxed">
                "{testimonials[currentTestimonial].content}"
              </p>
              <div className="flex items-center gap-4">
                <div
                  className={`w-14 h-14 ${testimonials[currentTestimonial].avatar} rounded-full flex items-center justify-center text-white text-xl font-bold`}
                >
                  {testimonials[currentTestimonial].name.charAt(0)}
                </div>
                <div>
                  <p className="font-bold text-gray-900">
                    {testimonials[currentTestimonial].name}
                  </p>
                  <p className="text-gray-600">
                    {testimonials[currentTestimonial].role}
                  </p>
                </div>
              </div>
            </div>

            <button
              onClick={nextTestimonial}
              className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-4 lg:translate-x-12 w-12 h-12 bg-white rounded-full shadow-lg flex items-center justify-center hover:bg-gray-50 transition z-10"
            >
              <ChevronRight className="w-6 h-6 text-gray-600" />
            </button>

            <div className="flex justify-center gap-2 mt-8">
              {testimonials.map((_, index) => (
                <button
                  key={index}
                  onClick={() => setCurrentTestimonial(index)}
                  className={`w-3 h-3 rounded-full transition ${index === currentTestimonial ? "bg-primary-600" : "bg-gray-300"}`}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Seção de Vídeos ── */}
      <section id="videos" className="py-24 bg-gradient-to-br from-gray-50 to-white">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-16">
            <span className="text-primary-600 font-semibold uppercase tracking-wide text-sm">Veja na Prática</span>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-gray-900 mb-4 mt-2">
              O sistema em ação
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Assista e veja como é simples gerenciar tudo em minutos
            </p>
          </div>

          <div className="grid lg:grid-cols-2 gap-10 items-start">
            {/* Vídeo Curto - Teaser */}
            <div className="group">
              <div className="relative rounded-2xl overflow-hidden bg-gray-900 shadow-2xl aspect-video flex items-center justify-center cursor-pointer hover:shadow-primary-500/30 transition-all duration-300">
                {/* Troque o src abaixo pelo ID do seu vídeo curto no YouTube */}
                <iframe
                  className="w-full h-full absolute inset-0"
                  src="https://www.youtube.com/embed/dQw4w9WgXcQ"
                  title="A2 PDV - Teaser 30 segundos"
                  frameBorder="0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
              <div className="mt-5 flex items-start gap-3">
                <div className="w-10 h-10 bg-primary-100 rounded-xl flex items-center justify-center flex-shrink-0 mt-1">
                  <Play className="w-5 h-5 text-primary-600" />
                </div>
                <div>
                  <span className="text-xs font-bold text-primary-600 uppercase tracking-wide">Vídeo Rápido — 30 segundos</span>
                  <h3 className="text-xl font-bold text-gray-900 mt-1">O A2 PDV em 30 segundos</h3>
                  <p className="text-gray-500 mt-1 text-sm">Uma visão rápida de como o sistema transforma sua rotina de assistência técnica.</p>
                </div>
              </div>
            </div>

            {/* Vídeo Longo - Tour Completo */}
            <div className="group">
              <div className="relative rounded-2xl overflow-hidden bg-gray-900 shadow-2xl aspect-video flex items-center justify-center cursor-pointer hover:shadow-primary-500/30 transition-all duration-300">
                {/* Troque o src abaixo pelo ID do seu vídeo completo no YouTube */}
                <iframe
                  className="w-full h-full absolute inset-0"
                  src="https://www.youtube.com/embed/dQw4w9WgXcQ"
                  title="A2 PDV - Tour Completo do Sistema"
                  frameBorder="0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
              <div className="mt-5 flex items-start gap-3">
                <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center flex-shrink-0 mt-1">
                  <Play className="w-5 h-5 text-green-600" />
                </div>
                <div>
                  <span className="text-xs font-bold text-green-600 uppercase tracking-wide">Tour Completo — 5 minutos</span>
                  <h3 className="text-xl font-bold text-gray-900 mt-1">Conheça todos os recursos</h3>
                  <p className="text-gray-500 mt-1 text-sm">Do cadastro de clientes às notificações automáticas de WhatsApp — tudo detalhado para você.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-12 text-center">
            <button
              onClick={() => navigate("/register")}
              className="inline-flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white font-semibold px-8 py-4 rounded-xl transition-all shadow-lg shadow-primary-600/30 hover:shadow-xl text-lg"
            >
              Quero experimentar grátis
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </section>

      <section
        id="pricing"
        className="py-24 bg-gradient-to-br from-primary-600 to-blue-700"
      >
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-16">
            <span className="text-primary-100 font-semibold uppercase tracking-wide text-sm">
              Preços Simples
            </span>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-white mb-4 mt-2">
              Um plano completo
            </h2>
            <p className="text-lg sm:text-xl text-primary-100 max-w-2xl mx-auto">
              Sem surpresas, sem taxas ocultas. Tudo incluído.
            </p>
          </div>

          <div className="max-w-lg mx-auto">
            <div className="bg-white rounded-2xl p-8 md:p-10 shadow-2xl">
              <div className="text-center mb-8">
                <span className="bg-primary-100 text-primary-700 text-sm font-bold px-4 py-2 rounded-full">
                  MAIS POPULAR
                </span>
                <div className="mt-6">
                  <span className="text-lg text-gray-400 line-through mr-2 font-medium">R$ 99</span>
                  <span className="text-5xl font-bold text-gray-900">
                    R$ 49
                  </span>
                  <span className="text-gray-600 font-medium">/mês</span>
                </div>
                <p className="text-green-600 font-semibold mt-2">14 dias grátis para testar (Sem compromisso)</p>
              </div>

              <ul className="space-y-4 mb-8">
                {[
                  "Gestão completa de vendas",
                  "Ordens de Serviço Automáticas",
                  "Notificações de WhatsApp",
                  "Vitrine Online Integrada",
                  "Controle de estoque e financeiro",
                  "Integração Mercado Pago (Pix)",
                  "Suporte Dedicado via WhatsApp",
                  "Atualizações gratuitas",
                ].map((item, i) => (
                  <li key={i} className="flex items-center gap-3">
                    <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <Check className="w-4 h-4 text-green-600" />
                    </div>
                    <span className="text-gray-700 font-medium">{item}</span>
                  </li>
                ))}
              </ul>

              <button
                onClick={() => navigate("/register")}
                className="w-full bg-primary-600 hover:bg-primary-700 text-white text-lg font-bold py-4 rounded-xl transition-all shadow-xl shadow-primary-600/30 hover:shadow-2xl hover:scale-[1.02]"
              >
                Criar Minha Conta Grátis
              </button>

              <div className="mt-6 p-4 bg-yellow-50 rounded-xl border border-yellow-200 text-left flex items-start gap-3">
                <Shield className="w-6 h-6 text-yellow-600 flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-yellow-800 text-sm">Garantia Incondicional</h4>
                  <p className="text-xs text-yellow-700 mt-1 leading-relaxed">Teste o A2 PDV. Se você não achar que ele economizou seu tempo e modernizou sua loja, você cancela com 1 clique.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="faq" className="py-24 bg-white">
        <div className="max-w-3xl mx-auto px-4">
          <div className="text-center mb-16">
            <span className="text-primary-600 font-semibold uppercase tracking-wide text-sm">
              FAQ
            </span>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-gray-900 mb-4 mt-2">
              Perguntas Frequentes
            </h2>
          </div>

          <div className="space-y-4">
            {faqs.map((faq, index) => (
              <div
                key={index}
                className="border border-gray-200 rounded-xl overflow-hidden"
              >
                <button
                  onClick={() =>
                    setActiveFaq(activeFaq === index ? null : index)
                  }
                  className="w-full flex items-center justify-between p-6 text-left hover:bg-gray-50 transition"
                >
                  <span className="font-semibold text-gray-900 pr-4">
                    {faq.question}
                  </span>
                  <ChevronDown
                    className={`w-5 h-5 text-gray-500 transition-transform flex-shrink-0 ${activeFaq === index ? "rotate-180" : ""}`}
                  />
                </button>
                {activeFaq === index && (
                  <div className="px-6 pb-6">
                    <p className="text-gray-600 leading-relaxed">
                      {faq.answer}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-24 bg-gray-900">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="text-3xl sm:text-4xl font-bold text-white mb-6">
            Pronto para transformar sua loja?
          </h2>
          <p className="text-lg text-gray-400 mb-8">
            Junte-se a centenas de lojas e assistências que já usam o A2 Tech
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button
              onClick={() => navigate("/register")}
              className="bg-primary-600 hover:bg-primary-700 text-white font-semibold px-8 py-4 rounded-xl transition-all shadow-lg"
            >
              Começar Agora - É Grátis
            </button>
            <a
              href="https://wa.me/5584987049879?text=Ol%C3%A1%2C%20quero%20saber%20mais%20sobre%20o%20A2%20Tech"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-green-500 hover:bg-green-600 text-white font-semibold px-8 py-4 rounded-xl transition-all flex items-center justify-center gap-2"
            >
              <WhatsAppIcon className="w-5 h-5" />
              Falar no WhatsApp
            </a>
          </div>
        </div>
      </section>

      {/* ── Botão Flutuante Roleta ── */}
      {!hasSpun && (
        <button
          onClick={() => setWheelOpen(true)}
          className="fixed bottom-24 right-5 z-50 flex flex-col items-center gap-1 group"
        >
          <div className="relative">
            <div className="absolute inset-0 bg-yellow-400 rounded-full animate-ping opacity-60" />
            <div className="relative w-14 h-14 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center shadow-xl shadow-orange-400/40 group-hover:scale-110 transition-transform">
              <span className="text-2xl">🎰</span>
            </div>
          </div>
          <span className="bg-gray-900 text-yellow-300 text-[10px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap shadow-lg">Gire e Ganhe!</span>
        </button>
      )}

      {/* ── Botão Flutuante WhatsApp ── */}
      <a
        href="https://wa.me/5584987049879?text=Ol%C3%A1%2C%20estou%20no%20site%20e%20quero%20saber%20mais%20sobre%20o%20A2%20PDV"
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-6 right-6 w-14 h-14 bg-green-500 rounded-full flex items-center justify-center text-white shadow-[0_0_20px_rgba(34,197,94,0.4)] hover:bg-green-600 hover:scale-110 transition-all z-50 animate-bounce"
      >
        <WhatsAppIcon className="w-8 h-8" />
      </a>

      {/* ══════════════════════════════════════
           MODAL DA ROLETA DE PRÊMIOS
      ══════════════════════════════════════ */}
      {wheelOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(6px)' }}
        >
          <div className="relative bg-gray-900 rounded-3xl p-6 md:p-10 w-full max-w-lg shadow-2xl border border-gray-700 text-center overflow-hidden">
            {/* Fundo decorativo */}
            <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-yellow-400 via-orange-500 to-red-500" />
            <div className="absolute -top-20 -right-20 w-56 h-56 bg-yellow-400 rounded-full blur-[80px] opacity-10 pointer-events-none" />

            {/* Fechar */}
            {!spinning && (
              <button
                onClick={() => { setWheelOpen(false); if (showPrize) setShowPrize(false); }}
                className="absolute top-4 right-4 w-8 h-8 rounded-full bg-gray-700 hover:bg-gray-600 text-gray-300 flex items-center justify-center transition"
              >
                <X className="w-4 h-4" />
              </button>
            )}

            {!showPrize ? (
              <>
                <div className="mb-2">
                  <span className="text-4xl">🎰</span>
                  <h2 className="text-2xl font-bold text-white mt-2">Gire e Ganhe!</h2>
                  <p className="text-gray-400 text-sm mt-1">Uma chance exclusiva de ganhar um prêmio especial do A2 PDV</p>
                </div>

                {/* Roleta SVG */}
                <div className="relative flex justify-center items-center my-4">
                  {/* Ponteiro */}
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1 z-10">
                    <div style={{
                      width: 0, height: 0,
                      borderLeft: '12px solid transparent',
                      borderRight: '12px solid transparent',
                      borderTop: '28px solid #fbbf24',
                      filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.5))'
                    }} />
                  </div>

                  <svg
                    width="320" height="320"
                    viewBox="0 0 320 320"
                    style={{
                      transform: `rotate(${wheelDeg}deg)`,
                      transition: spinning ? 'transform 4.5s cubic-bezier(0.17,0.67,0.12,1)' : 'none',
                      borderRadius: '50%',
                      boxShadow: '0 0 40px rgba(251,191,36,0.3), 0 0 0 4px #fbbf24'
                    }}
                  >
                    {buildWheelSegments()}
                    {/* Centro */}
                    <circle cx="160" cy="160" r="28" fill="#1f2937" stroke="#fbbf24" strokeWidth="4" />
                    <text x="160" y="160" textAnchor="middle" dominantBaseline="middle" fill="#fbbf24" fontSize="18" fontWeight="bold">A2</text>
                  </svg>
                </div>

                {/* Campo de email + botão girar */}
                {!hasSpun && (
                  <div className="space-y-3 mt-2">
                    <input
                      type="email"
                      placeholder="Seu melhor e-mail para receber o prêmio"
                      value={userEmail}
                      onChange={e => setUserEmail(e.target.value)}
                      className="w-full bg-gray-800 border border-gray-600 text-white placeholder-gray-500 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-yellow-400 transition"
                    />
                    <button
                      onClick={spinWheel}
                      disabled={spinning || !userEmail.includes('@')}
                      className="w-full bg-gradient-to-r from-yellow-400 to-orange-500 hover:from-yellow-300 hover:to-orange-400 disabled:opacity-50 disabled:cursor-not-allowed text-gray-900 font-bold text-lg py-3.5 rounded-xl transition-all shadow-lg shadow-orange-500/30 hover:shadow-xl hover:scale-[1.02]"
                    >
                      {spinning ? '🎰 Girando...' : '🎰 Girar a Roleta!'}
                    </button>
                  </div>
                )}

                <p className="text-gray-600 text-xs mt-3">Uma tentativa por visitante • Prêmio enviado por email</p>
              </>
            ) : (
              /* ── Tela do Prêmio Ganho ── */
              <div className="py-4">
                <Confetti
                  width={width}
                  height={height}
                  recycle={false}
                  numberOfPieces={500}
                  gravity={0.15}
                  style={{ position: 'fixed', top: 0, left: 0, zIndex: 1000, pointerEvents: 'none' }}
                />
                <div className="text-6xl mb-4 animate-bounce">🎉</div>
                <h2 className="text-3xl font-bold text-white mb-2">Parabéns!</h2>
                <p className="text-gray-400 mb-6">Você ganhou:</p>

                <div className="bg-gradient-to-br from-yellow-400/20 to-orange-500/20 border border-yellow-400/40 rounded-2xl p-6 mb-6">
                  <p className="text-xl font-bold text-yellow-300">{prize?.short}</p>
                  <div className="mt-4 flex items-center justify-center gap-3">
                    <span className="text-gray-400 text-sm">Seu código:</span>
                    <div className="bg-gray-800 border border-yellow-400 rounded-lg px-4 py-2 flex items-center gap-2">
                      <code className="text-yellow-300 font-mono font-bold text-lg tracking-widest">{prize?.code}</code>
                    </div>
                  </div>
                  <p className="text-gray-500 text-xs mt-3">Informe este código ao se cadastrar ou ao nossa equipe no WhatsApp</p>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    onClick={() => { navigate('/register'); setWheelOpen(false); }}
                    className="flex-1 bg-primary-600 hover:bg-primary-700 text-white font-bold py-3.5 rounded-xl transition-all shadow-lg text-sm"
                  >
                    Criar Conta e Usar Prêmio
                  </button>
                  <a
                    href={`https://wa.me/5584987049879?text=Ol%C3%A1%2C%20ganhei%20o%20pr%C3%AAmio%20${prize?.code}%20na%20roleta%20do%20site!`}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setWheelOpen(false)}
                    className="flex-1 bg-green-500 hover:bg-green-600 text-white font-bold py-3.5 rounded-xl transition-all flex items-center justify-center gap-2 text-sm"
                  >
                    <WhatsAppIcon className="w-4 h-4" />
                    Resgatar no WhatsApp
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <footer className="bg-gray-900 border-t border-gray-800 py-12">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid md:grid-cols-4 gap-8 mb-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <img
                  src="/images/logo-a2pdv.png"
                  alt="A2 Tech"
                  className="h-10 w-auto"
                />
                <span className="text-xl font-bold text-white">A2 Tech</span>
              </div>
              <p className="text-gray-400 text-sm">
                Sistema completo de gestão para lojas e assistências de
                celulares.
              </p>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4">Produto</h4>
              <ul className="space-y-2">
                <li>
                  <a
                    href="#features"
                    className="text-gray-400 hover:text-white transition text-sm"
                  >
                    Recursos
                  </a>
                </li>
                <li>
                  <a
                    href="#pricing"
                    className="text-gray-400 hover:text-white transition text-sm"
                  >
                    Preços
                  </a>
                </li>
                <li>
                  <a
                    href="#faq"
                    className="text-gray-400 hover:text-white transition text-sm"
                  >
                    FAQ
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4">Suporte</h4>
              <ul className="space-y-2">
                <li>
                  <a
                    href="https://wa.me/5584987049879"
                    className="text-gray-400 hover:text-white transition text-sm"
                  >
                    WhatsApp
                  </a>
                </li>
                <li>
                  <a
                    href="mailto:suporte@a2tech.com"
                    className="text-gray-400 hover:text-white transition text-sm"
                  >
                    Email
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4">Legal</h4>
              <ul className="space-y-2">
                <li>
                  <a
                    href="#"
                    className="text-gray-400 hover:text-white transition text-sm"
                  >
                    Termos de Uso
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    className="text-gray-400 hover:text-white transition text-sm"
                  >
                    Privacidade
                  </a>
                </li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 pt-8 text-center">
            <p className="text-gray-500 text-sm">
              © {new Date().getFullYear()} A2 Tech. Todos os direitos
              reservados.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
