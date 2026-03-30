import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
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
  MessageCircle,
} from "lucide-react";

const LandingPage = () => {
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeFaq, setActiveFaq] = useState(null);
  const [currentTestimonial, setCurrentTestimonial] = useState(0);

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
              <div className="relative rounded-2xl overflow-hidden shadow-2xl">
                <img
                  src="/images/cell_phone_repair_te_8ed4c74f.jpg"
                  alt="Técnico realizando reparo em smartphone"
                  className="w-full h-auto object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent"></div>
                <div className="absolute bottom-0 left-0 right-0 p-6">
                  <div className="bg-white/95 backdrop-blur-sm rounded-xl p-4 shadow-lg">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-sm font-medium text-gray-500">
                        Vendas do Mês
                      </span>
                      <TrendingUp className="w-5 h-5 text-green-500" />
                    </div>
                    <div className="flex items-end gap-4">
                      <div>
                        <p className="text-3xl font-bold text-gray-900">
                          R$ 45.890
                        </p>
                        <p className="text-sm text-green-600 font-medium">
                          +23% este mês
                        </p>
                      </div>
                      <div className="flex-1 flex items-end gap-1 h-16">
                        {[40, 65, 45, 80, 55, 90, 70].map((height, i) => (
                          <div
                            key={i}
                            className="flex-1 bg-gradient-to-t from-primary-500 to-primary-400 rounded-t"
                            style={{ height: `${height}%` }}
                          ></div>
                        ))}
                      </div>
                    </div>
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
                  <span className="text-5xl font-bold text-gray-900">
                    R$ 49
                  </span>
                  <span className="text-gray-600">/mês</span>
                </div>
                <p className="text-gray-600 mt-2">14 dias grátis para testar</p>
              </div>

              <ul className="space-y-4 mb-8">
                {[
                  "Gestão completa de vendas",
                  "Controle de estoque ilimitado",
                  "Cadastro de clientes",
                  "Dashboard e relatórios",
                  "Geração de recibos PDF",
                  "Controle financeiro",
                  "Suporte via WhatsApp",
                  "Atualizações gratuitas",
                ].map((item, i) => (
                  <li key={i} className="flex items-center gap-3">
                    <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <Check className="w-4 h-4 text-green-600" />
                    </div>
                    <span className="text-gray-700">{item}</span>
                  </li>
                ))}
              </ul>

              <button
                onClick={() => navigate("/register")}
                className="w-full bg-primary-600 hover:bg-primary-700 text-white font-semibold py-4 rounded-xl transition-all shadow-lg shadow-primary-600/30 hover:shadow-xl"
              >
                Começar Teste Grátis
              </button>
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
              <MessageCircle className="w-5 h-5" />
              Falar no WhatsApp
            </a>
          </div>
        </div>
      </section>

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
