<![CDATA[<div align="center">

# 🛒 A2 PDV

### Sistema de Gestão & Ponto de Venda para Assistências Técnicas e Lojas de Celulares

![Status](https://img.shields.io/badge/status-em%20desenvolvimento-yellow?style=for-the-badge)
![Versão](https://img.shields.io/badge/versão-2.0.0-blue?style=for-the-badge)
![Licença](https://img.shields.io/badge/licença-ISC-green?style=for-the-badge)
![Node](https://img.shields.io/badge/node-%3E%3D20.0.0-339933?style=for-the-badge&logo=node.js)
![React](https://img.shields.io/badge/react-19-61DAFB?style=for-the-badge&logo=react)

**Desenvolvido por [A2 TECH](mailto:admin@a2pdv.com)**

---

*Sistema SaaS multi-tenant completo para gestão de lojas e assistências técnicas de celulares e eletrônicos — do atendimento ao caixa, do estoque à garantia.*

[Funcionalidades](#-funcionalidades) •
[Stack](#-stack-tecnológico) •
[Instalação](#-instalação) •
[Execução](#-como-executar) •
[API](#-endpoints-da-api) •
[Deploy](#-deploy-railway)

</div>

---

## 📋 Sobre o Projeto

O **A2 PDV** é um sistema completo de **Ponto de Venda (PDV)** e **gestão empresarial** projetado especificamente para lojas de celulares, eletrônicos e assistências técnicas. Construído como uma aplicação **SaaS multi-tenant**, permite que múltiplos estabelecimentos utilizem a plataforma de forma isolada e segura, cada um com seu próprio banco de dados.

### Por que o A2 PDV existe?

Lojas de assistência técnica e varejo de celulares têm necessidades únicas que sistemas genéricos não cobrem:
- **Ordens de Serviço (OS)** com rastreamento de reparo, peças e laudos
- **Garantias com QR Code** para consulta pública pelo cliente
- **Vitrine online** integrada para exposição de produtos
- **Controle fiscal** (NFC-e / NF-e) adaptado ao segmento
- **Gestão de máquinas de cartão** com vinculação de taxas

O A2 PDV resolve esses problemas em uma plataforma única, moderna e acessível.

---

## ✨ Funcionalidades

### 💰 Vendas & PDV
- Ponto de venda rápido com busca de produtos
- Múltiplas formas de pagamento (Pix, cartão, dinheiro, etc.)
- Geração de recibos em PDF
- Controle de descontos e troco
- Parcelamento e contas a receber

### 📦 Estoque
- Cadastro com categorias, fornecedores e preço de custo/venda
- Alertas de estoque baixo e zerado
- Histórico de movimentações
- Importação/exportação Excel

### 🔧 Ordens de Serviço
- Abertura de OS com número sequencial
- Acompanhamento de status (aberto → em andamento → concluído → entregue)
- Registro de equipamento, defeito, laudo técnico e peças utilizadas
- Impressão de comprovante / etiqueta
- Notificação ao cliente

### 🛡️ Garantias
- Emissão de termo de garantia digital
- **QR Code público** — cliente escaneia e consulta sem login
- Controle de validade e condições

### 👥 Clientes
- Cadastro completo (CPF/CNPJ, endereço via CEP, contato)
- Histórico de compras e serviços
- Programa de fidelidade

### 📊 Dashboard & Relatórios
- Painel com indicadores em tempo real (vendas, receita, ticket médio)
- Gráficos interativos (Chart.js)
- Relatórios por período (semanal / mensal / personalizado)
- Exportação em **CSV**, **PDF** e **Excel**

### 💼 Financeiro
- Controle de receitas e despesas
- Contas a pagar / receber
- Fluxo de caixa
- Relatório de lucro líquido

### 🏪 Vitrine Online
- Exposição pública de produtos (sem login)
- Compartilhável via link

### 🧾 Fiscal
- Integração com emissão de notas fiscais (NFC-e / NF-e)
- Configuração de dados fiscais da empresa

### ⚙️ Administração SaaS
- Painel administrativo global
- Gestão de tenants (lojas cadastradas)
- Controle de assinaturas e planos
- Integração com **Mercado Pago** para cobrança automática
- Modo manutenção global
- Envio de e-mails transacionais (Nodemailer)

### 🔐 Segurança
- Autenticação JWT com refresh
- Controle de roles (admin, gerente, vendedor, técnico)
- Rate limiting por IP
- Helmet (headers de segurança)
- CORS configurável
- Validação de dados com Joi

---

## 🛠 Stack Tecnológico

### Backend
| Tecnologia | Finalidade |
|---|---|
| **Node.js 20+** | Runtime JavaScript |
| **Express 4** | Framework HTTP / API REST |
| **better-sqlite3** | Banco de dados SQLite (multi-tenant) |
| **JWT (jsonwebtoken)** | Autenticação stateless |
| **bcryptjs** | Hash seguro de senhas |
| **Helmet** | Headers de segurança HTTP |
| **express-rate-limit** | Proteção contra abuso |
| **Joi** | Validação de schemas de entrada |
| **PDFKit** | Geração de recibos e relatórios PDF |
| **ExcelJS** | Exportação de planilhas Excel |
| **Multer** | Upload de arquivos (logos, imagens) |
| **Nodemailer** | Envio de e-mails SMTP |
| **node-cron** | Jobs agendados (verificação de assinaturas) |

### Frontend
| Tecnologia | Finalidade |
|---|---|
| **React 19** | UI declarativa com componentes |
| **Vite 7** | Build tool ultrarrápido |
| **React Router 7** | Roteamento SPA |
| **TailwindCSS 3** | Estilização utility-first |
| **React Query (TanStack)** | Cache e estado de servidor |
| **React Hook Form** | Formulários performáticos |
| **Chart.js + react-chartjs-2** | Gráficos interativos |
| **Framer Motion** | Animações fluidas |
| **Lucide React** | Ícones modernos |
| **jsPDF + jspdf-autotable** | Geração de PDF no client |
| **ExcelJS** | Exportação Excel no client |
| **qrcode.react** | QR Codes para garantias |
| **React Toastify** | Notificações toast |
| **Axios** | Cliente HTTP |

### Infraestrutura
| Tecnologia | Finalidade |
|---|---|
| **Railway** | Deploy em produção (containers) |
| **Nixpacks** | Build automatizado (CI/CD) |
| **Mercado Pago API** | Pagamentos e assinaturas |

---

## 📁 Estrutura do Projeto

```
a2-pdv/
├── 📄 package.json              # Scripts raiz (install:all, dev)
├── 📄 nixpacks.toml              # Config de deploy Railway
├── 📄 start.ps1                  # Script de inicialização (Windows)
├── 📄 .gitignore
│
├── 📂 backend/                   # API REST (Node.js + Express)
│   ├── server.js                 # Entry point — configuração Express
│   ├── .env.example              # Variáveis de ambiente (template)
│   ├── package.json
│   ├── Procfile                  # Deploy Heroku (alternativo)
│   ├── 📂 database/              # Bancos SQLite (master + tenants)
│   ├── 📂 uploads/               # Arquivos enviados pelos usuários
│   └── 📂 src/
│       ├── 📂 config/
│       │   ├── masterDatabase.js # Banco master (SaaS — tenants, planos)
│       │   ├── database.js       # Schema do banco de cada tenant
│       │   ├── tenantManager.js  # Criação/gestão de bancos multi-tenant
│       │   └── upload.js         # Configuração do Multer
│       ├── 📂 controllers/       # Lógica de negócio (em migração)
│       ├── 📂 middleware/
│       │   ├── auth.js           # Verificação de token JWT
│       │   ├── adminAuth.js      # Verificação de role admin
│       │   ├── checkRole.js      # Controle de permissões por cargo
│       │   ├── checkTrialStatus.js # Bloqueio pós-trial expirado
│       │   ├── maintenanceMode.js  # Modo manutenção global
│       │   ├── rateLimiter.js    # Rate limiting por IP
│       │   ├── tenantContext.js  # Injeta banco do tenant na request
│       │   └── validateRequest.js # Validação Joi genérica
│       ├── 📂 models/            # Modelos de dados (reservado)
│       ├── 📂 routes/            # Definição de rotas (29 módulos)
│       │   ├── auth.js           # Registro, login, verificação
│       │   ├── sales.js          # CRUD vendas + recibo PDF
│       │   ├── stock.js          # CRUD estoque
│       │   ├── serviceOrders.js  # Ordens de serviço completas
│       │   ├── warranties.js     # Garantias + QR Code
│       │   ├── clients.js        # Gestão de clientes
│       │   ├── employees.js      # Gestão de funcionários
│       │   ├── financial.js      # Transações financeiras
│       │   ├── bills.js          # Contas a pagar
│       │   ├── receivables.js    # Contas a receber
│       │   ├── analytics.js      # Analytics e dashboards
│       │   ├── categories.js     # Categorias de produto
│       │   ├── suppliers.js      # Fornecedores
│       │   ├── machines.js       # Máquinas de cartão
│       │   ├── paymentMethods.js # Formas de pagamento
│       │   ├── devices.js        # Dispositivos cadastrados
│       │   ├── fiscal.js         # Notas fiscais (NFC-e/NF-e)
│       │   ├── vitrine.js        # Vitrine pública
│       │   ├── garantiaPublica.js # Consulta pública de garantia
│       │   ├── admin.js          # Painel admin SaaS
│       │   ├── subscriptions.js  # Gestão de assinaturas
│       │   ├── webhooks.js       # Webhooks Mercado Pago
│       │   ├── settings.js       # Configurações da loja
│       │   ├── upload.js         # Upload de arquivos
│       │   ├── tasks.js          # Tarefas internas
│       │   ├── services.js       # Catálogo de serviços
│       │   ├── users.js          # Gestão de usuários
│       │   ├── loyalty.js        # Programa de fidelidade
│       │   └── system.js         # Info do sistema / health
│       ├── 📂 services/
│       │   ├── email.js          # Templates e envio de e-mail
│       │   └── mercadopago.js    # Integração Mercado Pago
│       ├── 📂 jobs/
│       │   └── subscriptionChecker.js # Cron de verificação de assinaturas
│       ├── 📂 utils/             # Funções utilitárias (PDF, helpers)
│       └── 📂 validators/        # Schemas Joi de validação
│
├── 📂 frontend/                  # SPA React (Vite)
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   ├── package.json
│   └── 📂 src/
│       ├── main.jsx              # Entry point React
│       ├── App.jsx               # Roteamento principal
│       ├── App.css               # Estilos globais
│       ├── index.css             # TailwindCSS base
│       ├── 📂 assets/            # Imagens e arquivos estáticos
│       ├── 📂 components/
│       │   ├── 📂 Layout/        # Sidebar, Header, estrutura
│       │   ├── 📂 Charts/        # Componentes de gráfico
│       │   ├── 📂 LoadingStates/ # Skeletons e loaders
│       │   ├── Pagination.jsx
│       │   ├── ProtectedRoute.jsx
│       │   ├── TrialBanner.jsx
│       │   └── SystemNotifications.jsx
│       ├── 📂 context/
│       │   ├── AuthContext.jsx   # Estado de autenticação
│       │   ├── StoreContext.jsx  # Estado da loja ativa
│       │   └── ThemeContext.jsx  # Dark/Light mode
│       ├── 📂 hooks/
│       │   ├── useCep.js         # Busca de endereço por CEP
│       │   └── usePermissions.js # Verificação de permissões
│       ├── 📂 pages/
│       │   ├── LandingPage.jsx   # Página pública de apresentação
│       │   ├── Login.jsx         # Tela de login
│       │   ├── Register.jsx      # Registro de nova loja
│       │   ├── Dashboard.jsx     # Painel principal
│       │   ├── HelpCenter.jsx    # Central de ajuda
│       │   ├── MaintenancePage.jsx
│       │   ├── 📂 Sales/         # Módulo de vendas
│       │   ├── 📂 Stock/         # Módulo de estoque
│       │   ├── 📂 ServiceOrders/ # Módulo de ordens de serviço
│       │   ├── 📂 Warranties/    # Módulo de garantias
│       │   ├── 📂 Clients/       # Módulo de clientes
│       │   ├── 📂 Employees/     # Módulo de funcionários
│       │   ├── 📂 Financial/     # Módulo financeiro
│       │   ├── 📂 Suppliers/     # Módulo de fornecedores
│       │   ├── 📂 Devices/       # Módulo de dispositivos
│       │   ├── 📂 Fiscal/        # Módulo fiscal
│       │   ├── 📂 Vitrine/       # Vitrine online
│       │   ├── 📂 Loyalty/       # Programa de fidelidade
│       │   ├── 📂 Tasks/         # Tarefas
│       │   ├── 📂 Tools/         # Relatórios e exportações
│       │   ├── 📂 Settings/      # Configurações da loja
│       │   ├── 📂 Subscription/  # Gestão de assinatura
│       │   └── 📂 Admin/         # Painel SaaS (super admin)
│       ├── 📂 services/
│       │   └── api.js            # Instância Axios configurada
│       └── 📂 utils/             # Formatadores, helpers
│
├── 📂 dados/                     # Dados de referência / seed
└── 📂 imagens/                   # Assets visuais do projeto
```

---

## 📋 Pré-requisitos

Antes de começar, certifique-se de ter:

| Requisito | Versão Mínima | Verificação |
|---|---|---|
| **Node.js** | ≥ 20.0.0 | `node --version` |
| **npm** | ≥ 10.0.0 | `npm --version` |
| **Git** | qualquer | `git --version` |

> [!NOTE]
> O A2 PDV utiliza **SQLite** (via better-sqlite3), então **não** é necessário instalar MySQL, PostgreSQL ou outro SGBD externo. O banco é criado automaticamente na primeira execução.

---

## 🚀 Instalação

### 1. Clone o repositório

```bash
git clone https://github.com/a2tech/a2-pdv.git
cd a2-pdv
```

### 2. Instale as dependências (backend + frontend)

```bash
# Instala tudo de uma vez (script raiz)
npm run install:all

# Ou manualmente:
cd backend && npm install
cd ../frontend && npm install
```

### 3. Configure as variáveis de ambiente

```bash
# Cria o .env a partir do template
cp backend/.env.example backend/.env

# No Windows:
copy backend\.env.example backend\.env
```

Abra o arquivo `backend/.env` e configure os valores necessários.

---

## 🔐 Variáveis de Ambiente

Edite o arquivo `backend/.env` com as configurações do seu ambiente:

```env
# ─── Servidor ──────────────────────────────────────────────
PORT=3001                           # Porta do backend
NODE_ENV=development                # development | production

# ─── Autenticação ─────────────────────────────────────────
# GERE UM VALOR SEGURO com:
#   node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
JWT_SECRET=MUDE_PARA_UM_SECRET_LONGO_E_ALEATORIO

# ─── Admin Master (SaaS) ──────────────────────────────────
ADMIN_EMAIL=admin@a2pdv.com
ADMIN_PASSWORD=MUDE_ESTA_SENHA      # Senha forte em produção!

# ─── CORS ──────────────────────────────────────────────────
ALLOWED_ORIGIN=http://localhost:5000 # URL do frontend

# ─── URLs ──────────────────────────────────────────────────
FRONTEND_URL=http://localhost:5000   # Para links em e-mails
WEBHOOK_URL=                         # URL pública do backend (produção)

# ─── Banco de Dados ───────────────────────────────────────
DB_PATH=./database/master.db         # Banco principal

# ─── Mercado Pago (opcional) ──────────────────────────────
# MP_ACCESS_TOKEN=APP_USR-...
# MP_WEBHOOK_SECRET=...

# ─── Email SMTP (opcional) ────────────────────────────────
# EMAIL_HOST=smtp.gmail.com
# EMAIL_PORT=587
# EMAIL_USER=seu@email.com
# EMAIL_PASS=sua_senha_de_app        # Use "senha de app" do Google
# EMAIL_FROM=A2 PDV <seu@email.com>
```

> [!WARNING]
> **Nunca** commite o arquivo `.env` no repositório! Ele já está no `.gitignore`.

---

## ▶️ Como Executar

### Opção 1 — Script automático (Windows PowerShell)

```powershell
# A partir da raiz do projeto:
.\start.ps1
```

Isso inicia backend e frontend em terminais separados.

### Opção 2 — Manual (qualquer SO)

**Terminal 1 — Backend:**
```bash
cd backend
npm run dev        # Modo desenvolvimento (auto-reload)
# ou
npm start          # Modo produção
```

**Terminal 2 — Frontend:**
```bash
cd frontend
npm run dev        # Servidor Vite com HMR
```

### Acessos

| Serviço | URL | Descrição |
|---|---|---|
| **Frontend** | http://localhost:5000 | Interface do sistema |
| **Backend API** | http://localhost:3001 | Endpoints REST |
| **Health Check** | http://localhost:3001/api/health | Status da API |

### Credenciais de Teste (Admin)

| Campo | Valor |
|---|---|
| Email | `TesteAdmin@gmail.com` |
| Senha | `Admin@0303` |

> [!CAUTION]
> Altere as credenciais padrão antes de usar em produção!

---

## 📡 Endpoints da API

### Rotas Públicas (sem autenticação)

| Método | Endpoint | Descrição |
|---|---|---|
| `GET` | `/api/health` | Health check (status do servidor) |
| `POST` | `/api/auth/register` | Cadastro de nova loja |
| `POST` | `/api/auth/login` | Login (retorna JWT) |
| `GET` | `/api/auth/verify` | Verificação de token |
| `GET` | `/api/vitrine/:slug` | Vitrine pública da loja |
| `GET` | `/api/garantia-publica/:code` | Consulta pública de garantia (QR) |
| `POST` | `/api/webhooks/mercadopago` | Webhook de pagamentos |
| `GET` | `/api/system/info` | Informações do sistema |

### Rotas Protegidas (JWT + tenant)

#### 💰 Vendas
| Método | Endpoint | Descrição |
|---|---|---|
| `POST` | `/api/sales` | Registrar nova venda |
| `GET` | `/api/sales` | Listar vendas (com filtros) |
| `GET` | `/api/sales/:id` | Detalhes de uma venda |
| `PUT` | `/api/sales/:id` | Atualizar venda |
| `DELETE` | `/api/sales/:id` | Cancelar venda |
| `GET` | `/api/sales/receipt/:id` | Gerar recibo PDF |

#### 📦 Estoque
| Método | Endpoint | Descrição |
|---|---|---|
| `POST` | `/api/stock` | Cadastrar produto |
| `GET` | `/api/stock` | Listar produtos |
| `GET` | `/api/stock/:id` | Detalhes do produto |
| `PUT` | `/api/stock/:id` | Atualizar produto |
| `DELETE` | `/api/stock/:id` | Remover produto |

#### 🔧 Ordens de Serviço
| Método | Endpoint | Descrição |
|---|---|---|
| `POST` | `/api/service-orders` | Abrir nova OS |
| `GET` | `/api/service-orders` | Listar OS (com filtros) |
| `GET` | `/api/service-orders/:id` | Detalhes da OS |
| `PUT` | `/api/service-orders/:id` | Atualizar OS |
| `PATCH` | `/api/service-orders/:id/status` | Alterar status |
| `DELETE` | `/api/service-orders/:id` | Cancelar OS |

#### 🛡️ Garantias
| Método | Endpoint | Descrição |
|---|---|---|
| `POST` | `/api/warranties` | Emitir garantia |
| `GET` | `/api/warranties` | Listar garantias |
| `GET` | `/api/warranties/:id` | Detalhes / QR Code |
| `PUT` | `/api/warranties/:id` | Atualizar garantia |

#### 👥 Clientes & Funcionários
| Método | Endpoint | Descrição |
|---|---|---|
| `POST` | `/api/clients` | Cadastrar cliente |
| `GET` | `/api/clients` | Listar clientes |
| `POST` | `/api/employees` | Cadastrar funcionário |
| `GET` | `/api/employees` | Listar funcionários |

#### 💼 Financeiro
| Método | Endpoint | Descrição |
|---|---|---|
| `POST` | `/api/financial/transactions` | Registrar transação |
| `GET` | `/api/financial/transactions` | Listar transações |
| `GET` | `/api/financial/reports` | Gerar relatório |
| `GET` | `/api/bills` | Listar contas a pagar |
| `GET` | `/api/receivables` | Listar contas a receber |

#### 📊 Analytics & Configurações
| Método | Endpoint | Descrição |
|---|---|---|
| `GET` | `/api/analytics/sales` | Analytics de vendas |
| `GET` | `/api/analytics/stock` | Analytics de estoque |
| `GET` | `/api/analytics/financial` | Analytics financeiro |
| `GET` | `/api/settings` | Configurações da loja |
| `PUT` | `/api/settings` | Atualizar configurações |

#### 🔧 Outros Módulos
| Método | Endpoint | Descrição |
|---|---|---|
| `CRUD` | `/api/categories` | Categorias de produto |
| `CRUD` | `/api/suppliers` | Fornecedores |
| `CRUD` | `/api/machines` | Máquinas de cartão |
| `CRUD` | `/api/payment-methods` | Formas de pagamento |
| `CRUD` | `/api/devices` | Dispositivos cadastrados |
| `CRUD` | `/api/fiscal` | Notas fiscais |
| `CRUD` | `/api/tasks` | Tarefas internas |
| `CRUD` | `/api/services` | Catálogo de serviços |
| `POST` | `/api/upload` | Upload de arquivos |

#### 👑 Admin SaaS (super admin)
| Método | Endpoint | Descrição |
|---|---|---|
| `GET` | `/api/admin/tenants` | Listar todas as lojas |
| `GET` | `/api/admin/stats` | Estatísticas globais |
| `PUT` | `/api/admin/maintenance` | Ativar/desativar manutenção |
| `GET` | `/api/subscriptions` | Listar assinaturas |

---

## 🚂 Deploy (Railway)

O projeto está pronto para deploy no [Railway](https://railway.app) via Nixpacks:

```toml
# nixpacks.toml (já incluso no projeto)
[phases.setup]
nixPkgs = ["nodejs_20"]

[phases.install]
cmds = [
  "cd backend && npm ci",
  "cd frontend && npm ci"
]

[phases.build]
cmds = [
  "cd frontend && npm run build",    # Build do React
  "cp -r frontend/dist backend/dist" # Copia para o backend servir
]

[start]
cmd = "cd backend && node server.js"  # Serve API + SPA
```

### Variáveis no Railway

Configure as mesmas variáveis do `.env` no painel do Railway, trocando:
- `NODE_ENV=production`
- `ALLOWED_ORIGIN=https://seudominio.com`
- `FRONTEND_URL=https://seudominio.com`
- `WEBHOOK_URL=https://seudominio.railway.app`
- `JWT_SECRET=<valor_seguro_gerado>`

---

## 📸 Screenshots

<!-- Adicione screenshots do sistema aqui -->

| Tela | Descrição |
|---|---|
| ![Dashboard](imagens/screenshots/dashboard.png) | Dashboard com indicadores em tempo real |
| ![PDV](imagens/screenshots/pdv.png) | Tela de ponto de venda |
| ![OS](imagens/screenshots/os.png) | Gerenciamento de ordens de serviço |
| ![Garantia QR](imagens/screenshots/garantia.png) | Consulta de garantia via QR Code |

> [!TIP]
> Para adicionar screenshots, salve as imagens em `imagens/screenshots/` e atualize os caminhos acima.

---

## 🗺️ Roadmap

### ✅ Implementado
- [x] Sistema multi-tenant (SaaS)
- [x] PDV completo com múltiplas formas de pagamento
- [x] Ordens de serviço com tracking de status
- [x] Garantias com QR Code público
- [x] Relatórios com exportação CSV/PDF/Excel
- [x] Dashboard com gráficos interativos
- [x] Dark mode
- [x] Vitrine online pública
- [x] Integração Mercado Pago (assinaturas)
- [x] Rate limiting e segurança (Helmet, CORS)
- [x] Deploy automatizado via Railway

### 🔄 Em Desenvolvimento
- [ ] Integração com WhatsApp Business API (notificações automáticas)
- [ ] App mobile (React Native)
- [ ] Módulo fiscal completo (SEFAZ)
- [ ] Relatórios avançados com IA

### 🔮 Planejado
- [ ] Marketplace entre lojas
- [ ] Integração com Correios / transportadoras
- [ ] Módulo de comissão para funcionários
- [ ] Backup automático em nuvem
- [ ] PWA (Progressive Web App)
- [ ] API pública documentada (Swagger/OpenAPI)

---

## 🧪 Testes

```bash
# [TODO] Implementar suíte de testes
# Backend:
cd backend && npm test

# Frontend:
cd frontend && npm test
```

> [!NOTE]
> A suíte de testes está em fase de implementação. Contribuições são bem-vindas!

---

## 🤝 Contribuindo

1. Faça um fork do projeto
2. Crie uma branch para sua feature (`git checkout -b feature/minha-feature`)
3. Commit suas mudanças (`git commit -m 'feat: adiciona minha feature'`)
4. Push para a branch (`git push origin feature/minha-feature`)
5. Abra um Pull Request

### Convenção de Commits

| Prefixo | Uso |
|---|---|
| `feat:` | Nova funcionalidade |
| `fix:` | Correção de bug |
| `docs:` | Documentação |
| `style:` | Formatação (sem mudança de lógica) |
| `refactor:` | Refatoração de código |
| `test:` | Adição/correção de testes |
| `chore:` | Tarefas de manutenção |

---

## 📄 Licença

Distribuído sob a licença **ISC**. Veja o arquivo [LICENSE](LICENSE) para mais informações.

---

## 👨‍💻 Autor & Contato

**A2 TECH**

| Canal | Link |
|---|---|
| 📧 E-mail | [admin@a2pdv.com](mailto:admin@a2pdv.com) |
| 🌐 Website | [a2pdv.com](https://a2pdv.com) |
| 📱 WhatsApp | [Entrar em contato](https://wa.me/55XXXXXXXXXXX) |
| 💼 GitHub | [github.com/a2tech](https://github.com/a2tech) |

---

<div align="center">

**Feito com ❤️ por A2 TECH — Tecnologia para quem conserta tecnologia.**

</div>
]]>
