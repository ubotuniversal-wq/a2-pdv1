import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  ChevronDown,
  Rocket,
  Package,
  Tag,
  ShoppingCart,
  Users,
  UserCircle,
  DollarSign,
  Calculator,
  Settings,
  Lightbulb,
  HelpCircle,
  CheckCircle,
  ArrowRight,
  BookOpen
} from 'lucide-react';

const HelpCenter = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedSections, setExpandedSections] = useState({});
  const [expandedFaqs, setExpandedFaqs] = useState({});

  const toggleSection = (id) => {
    setExpandedSections(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  const toggleFaq = (id) => {
    setExpandedFaqs(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  const tutorials = [
    {
      id: 'getting-started',
      icon: Rocket,
      title: 'Primeiros Passos',
      description: 'Comece a usar o A2-PDV rapidamente',
      color: 'from-blue-500 to-cyan-500',
      steps: [
        'Após o registro, acesse o painel principal (Dashboard) para ter uma visão geral do seu negócio',
        'Configure sua loja em "Configurações" adicionando o nome, logo e informações de contato',
        'Cadastre suas categorias de produtos para organizar melhor seu estoque',
        'Adicione seus primeiros produtos com nome, preço e quantidade em estoque',
        'Cadastre seus clientes para ter um histórico de vendas',
        'Realize sua primeira venda e acompanhe os relatórios'
      ],
      tips: [
        'Mantenha seu estoque sempre atualizado para evitar vendas de produtos indisponíveis',
        'Configure alertas de estoque baixo para não ficar sem produtos importantes',
        'Use categorias para facilitar a busca de produtos durante as vendas'
      ]
    },
    {
      id: 'products',
      icon: Package,
      title: 'Gerenciando Produtos',
      description: 'Aprenda a adicionar, editar e excluir produtos',
      color: 'from-green-500 to-emerald-500',
      steps: [
        'Acesse o menu "Estoque" > "Produtos" para ver todos os produtos cadastrados',
        'Clique em "Adicionar Produto" para cadastrar um novo item',
        'Preencha os campos obrigatórios: nome, preço de custo, preço de venda e quantidade',
        'Selecione uma categoria para organizar o produto',
        'Adicione uma imagem do produto para facilitar a identificação',
        'Para editar, clique no ícone de lápis ao lado do produto desejado',
        'Para excluir, clique no ícone de lixeira (atenção: esta ação é irreversível)'
      ],
      tips: [
        'Defina preços de venda considerando uma margem de lucro saudável',
        'Use códigos de barras para agilizar as vendas e controle de estoque',
        'Mantenha descrições claras e objetivas para facilitar a busca'
      ]
    },
    {
      id: 'categories',
      icon: Tag,
      title: 'Gerenciando Categorias',
      description: 'Organize seus produtos por categorias',
      color: 'from-purple-500 to-violet-500',
      steps: [
        'Acesse o menu "Estoque" > "Categorias"',
        'Clique em "Nova Categoria" para criar uma nova',
        'Digite o nome da categoria (ex: Smartphones, Acessórios, Peças)',
        'Clique em "Salvar" para confirmar',
        'Para editar, clique no ícone de lápis ao lado da categoria',
        'Para excluir, clique no ícone de lixeira (só é possível se não houver produtos vinculados)'
      ],
      tips: [
        'Crie categorias amplas primeiro, depois subcategorias se necessário',
        'Use nomes claros e padronizados para facilitar a organização',
        'Agrupe produtos semelhantes para facilitar relatórios e análises'
      ]
    },
    {
      id: 'sales',
      icon: ShoppingCart,
      title: 'Realizando Vendas',
      description: 'Como registrar uma venda no sistema',
      color: 'from-orange-500 to-amber-500',
      steps: [
        'Acesse o menu "Vendas" > "Nova Venda"',
        'Selecione um cliente existente ou cadastre um novo',
        'Busque os produtos pelo nome ou código de barras',
        'Adicione os produtos ao carrinho clicando no botão "+"',
        'Ajuste as quantidades conforme necessário',
        'Selecione a forma de pagamento (Dinheiro, Cartão, PIX)',
        'Se for pagamento em dinheiro, informe o valor recebido para calcular o troco',
        'Clique em "Finalizar Venda" para confirmar',
        'A nota/comprovante será gerada automaticamente'
      ],
      tips: [
        'Sempre confirme os itens com o cliente antes de finalizar',
        'Use o campo de desconto com moderação e registre o motivo',
        'Verifique o estoque antes de prometer disponibilidade ao cliente'
      ]
    },
    {
      id: 'clients',
      icon: UserCircle,
      title: 'Gerenciando Clientes',
      description: 'Cadastre e acompanhe seus clientes',
      color: 'from-pink-500 to-rose-500',
      steps: [
        'Acesse o menu "Clientes" para ver a lista de clientes',
        'Clique em "Novo Cliente" para cadastrar',
        'Preencha os dados: nome, telefone, email e endereço',
        'O CPF é opcional, mas recomendado para notas fiscais',
        'Salve o cadastro clicando em "Salvar"',
        'Você pode ver o histórico de compras clicando no nome do cliente',
        'Edite ou exclua clientes usando os ícones na lista'
      ],
      tips: [
        'Mantenha os dados de contato atualizados para promoções e avisos',
        'Use o histórico de compras para oferecer produtos relacionados',
        'Clientes frequentes podem receber benefícios especiais'
      ]
    },
    {
      id: 'employees',
      icon: Users,
      title: 'Gerenciando Funcionários',
      description: 'Adicione e gerencie sua equipe',
      color: 'from-indigo-500 to-blue-500',
      steps: [
        'Acesse o menu "Funcionários" > "Lista"',
        'Clique em "Adicionar Funcionário" para cadastrar',
        'Preencha os dados pessoais: nome, email, telefone',
        'Defina o cargo/função do funcionário',
        'Configure as permissões de acesso ao sistema',
        'Salve o cadastro e o funcionário receberá as credenciais por email',
        'Você pode desativar funcionários sem excluí-los para manter o histórico'
      ],
      tips: [
        'Dê apenas as permissões necessárias para cada função',
        'Revise periodicamente os acessos dos funcionários',
        'Mantenha registro de entrada e saída para controle'
      ]
    },
    {
      id: 'financial',
      icon: DollarSign,
      title: 'Relatórios Financeiros',
      description: 'Acompanhe o desempenho financeiro',
      color: 'from-emerald-500 to-teal-500',
      steps: [
        'Acesse o menu "Financeiro" > "Resumo"',
        'Visualize o faturamento do período selecionado',
        'Use os filtros de data para análises específicas',
        'Veja os gráficos de vendas por período, categoria e forma de pagamento',
        'Analise o ticket médio e quantidade de vendas',
        'Compare períodos para identificar tendências',
        'Exporte relatórios em PDF para análise externa ou contabilidade'
      ],
      tips: [
        'Acompanhe os relatórios semanalmente para identificar problemas rapidamente',
        'Compare meses anteriores para entender sazonalidades',
        'Use os dados para planejar compras e promoções'
      ]
    },
    {
      id: 'cash-closing',
      icon: Calculator,
      title: 'Fechamento de Caixa',
      description: 'Como realizar o fechamento diário',
      color: 'from-red-500 to-orange-500',
      steps: [
        'Acesse o menu "Financeiro" > "Fechamento de Caixa"',
        'Verifique o resumo das vendas do dia',
        'Confira os valores por forma de pagamento',
        'Conte o dinheiro em caixa e compare com o sistema',
        'Registre qualquer diferença encontrada (sobra ou falta)',
        'Adicione observações se necessário',
        'Clique em "Fechar Caixa" para finalizar o dia',
        'Um relatório será gerado automaticamente'
      ],
      tips: [
        'Faça o fechamento sempre no mesmo horário para criar rotina',
        'Investigue imediatamente qualquer diferença significativa',
        'Guarde os comprovantes de cartão para conferência posterior'
      ]
    },
    {
      id: 'settings',
      icon: Settings,
      title: 'Configurações da Loja',
      description: 'Personalize seu sistema',
      color: 'from-gray-500 to-slate-600',
      steps: [
        'Acesse o menu "Configurações"',
        'Na aba "Loja", configure o nome e logo da sua empresa',
        'Adicione endereço, telefone e email de contato',
        'Configure o CNPJ para emissão de notas',
        'Na aba "Sistema", ajuste preferências como tema claro/escuro',
        'Configure alertas de estoque baixo (quantidade mínima)',
        'Salve as alterações clicando em "Salvar Configurações"'
      ],
      tips: [
        'Use um logo de boa qualidade para uma aparência profissional',
        'Mantenha os dados de contato sempre atualizados',
        'Revise as configurações periodicamente'
      ]
    }
  ];

  const faqs = [
    {
      id: 'faq-1',
      question: 'Como recuperar minha senha?',
      answer: 'Na tela de login, clique em "Esqueci minha senha". Digite seu email cadastrado e você receberá um link para criar uma nova senha. Se não receber o email, verifique a pasta de spam ou entre em contato com o suporte.'
    },
    {
      id: 'faq-2',
      question: 'Posso cancelar uma venda já finalizada?',
      answer: 'Sim, é possível cancelar vendas. Acesse "Vendas" > "Listar Vendas", encontre a venda desejada e clique no botão de cancelar. O estoque será automaticamente reajustado. Note que apenas usuários com permissão podem cancelar vendas.'
    },
    {
      id: 'faq-3',
      question: 'Como adicionar mais de um usuário ao sistema?',
      answer: 'Acesse "Funcionários" > "Adicionar" e cadastre os dados do novo usuário. Cada funcionário terá seu próprio login e senha. Você pode definir diferentes níveis de permissão para cada um.'
    },
    {
      id: 'faq-4',
      question: 'O sistema funciona offline?',
      answer: 'O A2-PDV é um sistema online e requer conexão com a internet para funcionar corretamente. Isso garante que seus dados estejam sempre seguros e sincronizados em tempo real.'
    },
    {
      id: 'faq-5',
      question: 'Como faço backup dos meus dados?',
      answer: 'Os dados são salvos automaticamente na nuvem a cada operação. Você pode exportar relatórios em PDF a qualquer momento. Para backup completo, entre em contato com o suporte técnico.'
    },
    {
      id: 'faq-6',
      question: 'Posso usar o sistema em mais de um computador?',
      answer: 'Sim! O A2-PDV é acessível de qualquer dispositivo com navegador e internet. Você pode usar em computadores, tablets e smartphones simultaneamente.'
    },
    {
      id: 'faq-7',
      question: 'Como entro em contato com o suporte?',
      answer: 'Você pode entrar em contato pelo WhatsApp clicando no botão "Suporte WhatsApp" no menu lateral, ou enviando email para suporte@a2tech.com. O atendimento funciona de segunda a sexta, das 8h às 18h.'
    },
    {
      id: 'faq-8',
      question: 'Como alterar o tema do sistema?',
      answer: 'Clique no ícone de sol/lua no canto superior direito do sistema para alternar entre tema claro e escuro. Sua preferência será salva automaticamente.'
    }
  ];

  const filteredTutorials = tutorials.filter(tutorial =>
    tutorial.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    tutorial.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
    tutorial.steps.some(step => step.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const filteredFaqs = faqs.filter(faq =>
    faq.question.toLowerCase().includes(searchTerm.toLowerCase()) ||
    faq.answer.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center"
      >
        <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-primary-500 to-blue-600 rounded-2xl mb-4 shadow-lg shadow-primary-500/30">
          <BookOpen className="w-8 h-8 text-white" />
        </div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">
          Central de Ajuda
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-2">
          Tutoriais e guias para usar o A2-PDV
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="relative"
      >
        <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
        <input
          type="text"
          placeholder="Buscar tutoriais, dicas ou perguntas..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-12 pr-4 py-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
        />
      </motion.div>

      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
          <Lightbulb className="w-5 h-5 text-yellow-500" />
          Tutoriais
        </h2>

        <AnimatePresence>
          {filteredTutorials.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-12 text-gray-500 dark:text-gray-400"
            >
              <Search className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Nenhum tutorial encontrado para "{searchTerm}"</p>
            </motion.div>
          ) : (
            filteredTutorials.map((tutorial, index) => (
              <motion.div
                key={tutorial.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="card overflow-hidden"
              >
                <button
                  onClick={() => toggleSection(tutorial.id)}
                  className="w-full flex items-center justify-between p-4 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${tutorial.color} flex items-center justify-center shadow-lg`}>
                      <tutorial.icon className="w-6 h-6 text-white" />
                    </div>
                    <div className="text-left">
                      <h3 className="font-semibold text-gray-900 dark:text-gray-100">
                        {tutorial.title}
                      </h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        {tutorial.description}
                      </p>
                    </div>
                  </div>
                  <motion.div
                    animate={{ rotate: expandedSections[tutorial.id] ? 180 : 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <ChevronDown className="w-5 h-5 text-gray-400" />
                  </motion.div>
                </button>

                <AnimatePresence>
                  {expandedSections[tutorial.id] && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <div className="px-4 pb-4 space-y-6">
                        <div className="pl-16">
                          <h4 className="font-medium text-gray-900 dark:text-gray-100 mb-3 flex items-center gap-2">
                            <ArrowRight className="w-4 h-4 text-primary-500" />
                            Passo a Passo
                          </h4>
                          <ol className="space-y-3">
                            {tutorial.steps.map((step, stepIndex) => (
                              <motion.li
                                key={stepIndex}
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: stepIndex * 0.05 }}
                                className="flex items-start gap-3"
                              >
                                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400 text-sm font-medium flex items-center justify-center">
                                  {stepIndex + 1}
                                </span>
                                <span className="text-gray-700 dark:text-gray-300 text-sm leading-relaxed">
                                  {step}
                                </span>
                              </motion.li>
                            ))}
                          </ol>
                        </div>

                        <div className="pl-16">
                          <h4 className="font-medium text-gray-900 dark:text-gray-100 mb-3 flex items-center gap-2">
                            <Lightbulb className="w-4 h-4 text-yellow-500" />
                            Dicas e Boas Práticas
                          </h4>
                          <ul className="space-y-2">
                            {tutorial.tips.map((tip, tipIndex) => (
                              <motion.li
                                key={tipIndex}
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: (tutorial.steps.length + tipIndex) * 0.05 }}
                                className="flex items-start gap-3"
                              >
                                <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />
                                <span className="text-gray-600 dark:text-gray-400 text-sm">
                                  {tip}
                                </span>
                              </motion.li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>

      <div className="space-y-4 pt-8 border-t border-gray-200 dark:border-gray-700">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-primary-500" />
          Perguntas Frequentes
        </h2>

        <AnimatePresence>
          {filteredFaqs.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-8 text-gray-500 dark:text-gray-400"
            >
              <p>Nenhuma pergunta encontrada para "{searchTerm}"</p>
            </motion.div>
          ) : (
            <div className="space-y-3">
              {filteredFaqs.map((faq, index) => (
                <motion.div
                  key={faq.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="card overflow-hidden"
                >
                  <button
                    onClick={() => toggleFaq(faq.id)}
                    className="w-full flex items-center justify-between p-4 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
                  >
                    <span className="font-medium text-gray-900 dark:text-gray-100 text-left">
                      {faq.question}
                    </span>
                    <motion.div
                      animate={{ rotate: expandedFaqs[faq.id] ? 180 : 0 }}
                      transition={{ duration: 0.2 }}
                    >
                      <ChevronDown className="w-5 h-5 text-gray-400 flex-shrink-0 ml-4" />
                    </motion.div>
                  </button>

                  <AnimatePresence>
                    {expandedFaqs[faq.id] && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <div className="px-4 pb-4">
                          <p className="text-gray-600 dark:text-gray-400 text-sm leading-relaxed">
                            {faq.answer}
                          </p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              ))}
            </div>
          )}
        </AnimatePresence>
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="card bg-gradient-to-r from-primary-500 to-blue-600 text-white text-center p-8"
      >
        <h3 className="text-xl font-bold mb-2">Ainda precisa de ajuda?</h3>
        <p className="text-primary-100 mb-4">
          Nossa equipe está pronta para ajudar você
        </p>
        <a
          href="https://wa.me/5584987049879?text=Ol%C3%A1%2C%20preciso%20de%20ajuda%20com%20o%20A2-PDV"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-6 py-3 bg-white text-primary-600 font-semibold rounded-xl hover:bg-primary-50 transition-colors"
        >
          Falar com Suporte
          <ArrowRight className="w-4 h-4" />
        </a>
      </motion.div>
    </div>
  );
};

export default HelpCenter;
