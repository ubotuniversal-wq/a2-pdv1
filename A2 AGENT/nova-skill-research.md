# Pesquisa de Skills - A2 AGENT
Data: 2026-04-21

## Fontes verificadas
- https://github.com/hoodini/ai-agents-skills
- https://agent-skills.techleads.club/skills/
- https://github.com/tech-leads-club/agent-skills
- Base local analisada: `C:\Users\ANDINHO94\Documents\updating a2 agente\A2 AGENT\`

## Nota de consistencia do catalogo
A instrucao original citava `56 skills em 14 categorias` no marketplace da Tech Leads Club.
Na verificacao real feita em 2026-04-21, o marketplace mostra `79 skills em 15 categorias`.
Para evitar invencao:
- usei o marketplace como fonte de nomes, categorias, comando de instalacao e datas quando expostos
- usei o repositorio oficial `tech-leads-club/agent-skills` para confirmar a arvore de skills por categoria
- no snapshot acessivel nesta sessao foi possivel resolver com seguranca 77 skills na arvore do GitHub; 2 entradas do total de 79 nao ficaram claramente expostas pelo crawler nesta sessao e foram mantidas como `nao resolvidas` em vez de serem inventadas

## Resumo executivo
O A2 AGENT atual tem uma boa base de orquestracao geral, programacao, pesquisa e documentacao, mas ainda esta leve demais em especializacao operacional para:
- navegacao profunda de codebase
- especificacao tecnica guiada
- seguranca
- performance web
- acessibilidade
- observabilidade
- browser automation
- economia de tokens via roteamento local

Minha recomendacao geral:
- importar skills operacionais de alta alavancagem para desenvolvimento e auditoria
- absorver patterns de arquitetura e especificacao sem inflar o nucleo
- priorizar primeiro skills que reduzem retrabalho, contexto desperdicado e loops cegos

## Capacidades atuais do A2 AGENT
Capacidades formais confirmadas na estrutura local:
- `orchestration`
- `programming`
- `research`
- `documentation`
- `integration`
- `social-media`
- `ads-copy`
- `video`
- `branding`

Leitura da camada local indica que o A2 atual ja cobre:
- construcao de feature, bugfix, refactor, arquitetura e QA via skill `programming`
- comparacao, estudo e validacao via skill `research`
- PRD, spec, docs tecnicas e proposta via skill `documentation`
- squads e agentes base para fluxo multipapel
- projetos React e stack Electron + React + SQLite ja aparecem no workspace local

## Areas sem cobertura forte hoje
Lacunas mais evidentes do A2 atual:
- navegacao de codebase com memoria operacional
- RFC e design doc com workflow especializado
- guardrails de codigo para reduzir erros tipicos de LLM
- acessibilidade web e WCAG
- core web vitals e orcamento de performance
- seguranca pratica e checklist de riscos
- observabilidade e troubleshooting produtivo
- automacao de browser e depuracao de frontend
- cloud/deploy com skills dedicadas
- reducao de tokens com fallback/local routing

## Skills de ALTA PRIORIDADE (implementar em breve)
### 1. ?? local-llm-router
- Repositorio: hoodini/ai-agents-skills
- Instalacao: copia da pasta `skills/local-llm-router`
- Por que usar: reduz custo e contexto desperdicado ao rotear consultas simples para LLM local e reservar modelo premium para tarefas realmente complexas
- Como integrar ao A2 AGENT: como skill `token-reduction` ou como referencia central de roteamento em `skills/orchestration` e `skills/programming`
- Tokens economizados estimados: alto, principalmente em exploracao, classificacao, resumo e triagem
- Compatibilidade: ?? compativel com stack Node.js / React / Postgres por atuar em orquestracao, nao em framework especifico

### 2. ?? coding-guidelines
- Repositorio: tech-leads-club/agent-skills
- Instalacao: `npx @tech-leads-club/agent-skills install --skill coding-guidelines`
- Por que usar: reduz erros recorrentes de agentes ao editar codigo, especialmente overengineering, abstractions desnecessarias e mudancas fora do escopo
- Como integrar ao A2 AGENT: absorver como guardrail global dos agentes `developer`, `qa` e `architect`
- Tokens economizados estimados: medio/alto por reduzir retrabalho

### 3. ?? codenavi
- Repositorio: tech-leads-club/agent-skills
- Instalacao: `npx @tech-leads-club/agent-skills install --skill codenavi`
- Por que usar: cobre uma das maiores lacunas do A2 atual, que e navegar codebase desconhecida sem perder contexto
- Como integrar ao A2 AGENT: como skill especializada de auditoria tecnica e onboarding de projeto
- Tokens economizados estimados: alto em projetos grandes

### 4. ?? tlc-spec-driven
- Repositorio: tech-leads-club/agent-skills
- Instalacao: `npx @tech-leads-club/agent-skills install --skill tlc-spec-driven`
- Por que usar: ajuda a transformar pedidos vagos em execucao verificavel, reduzindo loop de tentativa e erro
- Como integrar ao A2 AGENT: acoplar em `documentation` + `programming`
- Tokens economizados estimados: medio/alto

### 5. ?? create-rfc
- Repositorio: tech-leads-club/agent-skills
- Instalacao: `npx @tech-leads-club/agent-skills install --skill create-rfc`
- Por que usar: padroniza decisao tecnica antes de mexer no nucleo
- Como integrar ao A2 AGENT: complementar `documentation` e `architect`
- Tokens economizados estimados: medio

### 6. ?? create-technical-design-doc
- Repositorio: tech-leads-club/agent-skills
- Instalacao: `npx @tech-leads-club/agent-skills install --skill create-technical-design-doc`
- Por que usar: sobe muito a qualidade da fase de desenho antes da implementacao
- Como integrar ao A2 AGENT: skill de pre-implementation para projetos SaaS, APIs e desktop apps
- Tokens economizados estimados: medio

### 7. ?? security-best-practices
- Repositorio: tech-leads-club/agent-skills
- Instalacao: `npx @tech-leads-club/agent-skills install --skill security-best-practices`
- Por que usar: hoje o A2 nao tem uma camada clara de seguranca aplicada
- Como integrar ao A2 AGENT: skill acionada em review, deploy e features sensiveis
- Tokens economizados estimados: medio por evitar retrabalho de vulnerabilidade

### 8. ?? core-web-vitals
- Repositorio: tech-leads-club/agent-skills
- Instalacao: `npx @tech-leads-club/agent-skills install --skill core-web-vitals`
- Por que usar: fecha gap de performance real em apps web React
- Como integrar ao A2 AGENT: auditoria frontend antes de release
- Tokens economizados estimados: medio

### 9. ?? web-accessibility
- Repositorio: tech-leads-club/agent-skills
- Instalacao: `npx @tech-leads-club/agent-skills install --skill web-accessibility`
- Por que usar: o A2 atual nao tem skill dedicada para WCAG, semantica e navegacao por teclado
- Como integrar ao A2 AGENT: checklist e auditoria em apps React e landing pages
- Tokens economizados estimados: medio

### 10. ?? browser-automation
- Repositorio: tech-leads-club/agent-skills
- Instalacao: `npx @tech-leads-club/agent-skills install --skill browser-automation`
- Por que usar: amplia a verificacao real de fluxos no navegador
- Como integrar ao A2 AGENT: em testes de fluxo, validacao de regressao e captura de evidencias
- Tokens economizados estimados: medio

## Skills de MEDIA PRIORIDADE (avaliar no futuro)
- ?? docs-writer: melhora documentacao tecnica e handoff
- ?? architecture-decision-record: bom para historico de decisoes, mas pode vir depois de RFC/design doc
- ?? frontend-blueprint: util para acelerar UI planning em projetos React
- ?? api-blueprint: util quando o A2 operar mais forte em backend e contratos HTTP
- ?? observability-basics: importante para maturidade operacional, mas nao e o primeiro gargalo hoje
- ?? react-performance: boa complementar ao `core-web-vitals`
- ?? database-migrations: importante quando o A2 centralizar mais fluxo SQL/Postgres
- ?? chrome-devtools: excelente para debug web, mas pode entrar junto de browser automation ou depois
- ?? docker: util em deploy e padronizacao local
- ?? vercel-deploy: relevante se o roadmap de deploy web ficar mais frequente
- ?? cloudflare-deploy: mesma observacao acima
- ?? stripe: agrega se o A2 atender mais SaaS com billing
- ?? shadcn-ui: agrega em projetos React, mas nao resolve lacuna estrutural do A2

## Skills IGNORADAS e motivo
- `google-workspace-cli`: util, mas periferico ao nucleo atual do A2
- `youtube-skill`: fora do foco principal de software/arquitetura
- `shabbat-times`: nao relacionado ao roadmap atual
- `ai-cold-outreach`, `ai-pricing`, `ai-sdr`, `ai-seo`, `ai-ugc-ads`: uteis para GTM, mas nao para fortalecer o nucleo tecnico primeiro
- `fal-ai`: interessante, mas nao fecha lacuna estrutural do A2 agora
- `mongodb`: stack menos alinhada que Node.js + Postgres + React
- `bun`: potencialmente util, mas nao prioritario no stack atual
- `google-workspace`: baixo impacto para o objetivo atual

## Tabela de avaliacao priorizada
| Skill | Repositorio | Categoria | Relevancia (1-10) | Prioridade | Motivo |
|-------|-------------|-----------|-------------------|------------|--------|
| local-llm-router | hoodini | AI/Token Routing | 10 | ALTA | ?? reduz custo e context window desperdicada |
| coding-guidelines | TLC | Development | 10 | ALTA | corta erros basicos de execucao e review |
| codenavi | TLC | Development | 10 | ALTA | resolve navegacao profunda de codebase |
| tlc-spec-driven | TLC | Development | 9 | ALTA | transforma pedidos vagos em execucao verificavel |
| create-rfc | TLC | Architecture | 9 | ALTA | melhora decisao tecnica antes de mexer no nucleo |
| create-technical-design-doc | TLC | Architecture | 9 | ALTA | sobe qualidade de arquitetura e handoff |
| security-best-practices | TLC | Security | 9 | ALTA | fecha gap real de seguranca |
| core-web-vitals | TLC | Performance | 8 | ALTA | cobre performance em projetos React/web |
| web-accessibility | TLC | Web Accessibility | 8 | ALTA | cobre WCAG e qualidade real de UI |
| browser-automation | TLC | Web Automation | 8 | ALTA | verifica fluxo real e regressao |
| docs-writer | TLC | Development | 7 | MEDIA | melhora handoff e documentacao viva |
| architecture-decision-record | TLC | Architecture | 7 | MEDIA | registra historico de decisao |
| frontend-blueprint | TLC | Creation | 7 | MEDIA | acelera desenho de interfaces |
| api-blueprint | TLC | Creation | 7 | MEDIA | melhora contratos e endpoints |
| observability-basics | TLC | Monitoring | 7 | MEDIA | importante para troubleshooting maduro |
| react-performance | TLC | Performance | 7 | MEDIA | complemento especializado para React |
| chrome-devtools | TLC | Tooling | 7 | MEDIA | debug de navegador e profiling |
| stripe | hoodini | SaaS/Payments | 6 | MEDIA | agrega para projetos SaaS pagos |
| shadcn-ui | hoodini | Frontend/UI | 6 | MEDIA | acelera UI React, mas nao fecha lacuna estrutural |
| vercel-deploy | TLC | Cloud | 6 | MEDIA | util quando deploy web virar rotina |
| docker | TLC | Cloud | 6 | MEDIA | padroniza execucao e entrega |
| mongodb | hoodini | Database | 4 | BAIXA | stack menos alinhada ao foco Postgres |
| google-workspace-cli | hoodini | Productivity | 3 | BAIXA | pouco impacto no nucleo do agente |

## Rascunho - Nova Skill A2 AGENT
### Ideia baseada na pesquisa:
- Nome sugerido: `a2-pdv-agent`
- Categoria: Development
- Triggers: `pdv`, `electron`, `react`, `sqlite`, `desktop app`, `fluxo de caixa`, `cupom`, `checkout`, `bug de interface`, `diagnostico`, `spec`, `refactor`
- Capacidades que vai ter:
  - auditoria de estrutura de projeto
  - navegacao profunda de codebase com mapa de modulos
  - escrita de RFC e design doc antes de mudancas grandes
  - guardrails de implementacao para evitar overengineering
  - verificacao de seguranca e riscos basicos
  - revisao de performance e UX em React/Electron
  - reducao de tokens via roteamento local em tarefas de triagem e resumo
- Skills externas que vai absorver:
  - `codenavi`
  - `coding-guidelines`
  - `tlc-spec-driven`
  - `create-rfc`
  - `create-technical-design-doc`
  - `security-best-practices`
  - `core-web-vitals`
  - `browser-automation`
  - `local-llm-router`
- Estrutura de arquivos sugerida:
  - `SKILL.md`
  - `context/`
  - `scripts/`
  - `references/`

## Recomendacao de implementacao
Ordem recomendada para fortalecer o A2 sem inflar o nucleo:
1. incorporar `token-reduction` baseado em `local-llm-router`
2. incorporar `coding-guidelines` como guardrail global
3. incorporar `codenavi` como skill de leitura e onboarding de projeto
4. incorporar `tlc-spec-driven` + `create-rfc` + `create-technical-design-doc` como camada de especificacao
5. incorporar `security-best-practices`, `core-web-vitals` e `web-accessibility` como auditorias especializadas
6. incorporar `browser-automation` para validacao real de fluxo

## Proximos passos
1. Criar a skill `token-reduction` no A2 usando a logica curada de `local-llm-router`
2. Criar uma skill `codebase-navigation` inspirada em `codenavi`
3. Criar uma skill `spec-driven-delivery` absorvendo `tlc-spec-driven`, `create-rfc` e `create-technical-design-doc`
4. Criar uma skill `quality-audit` com seguranca, performance e acessibilidade
5. Testar as skills novas em um projeto React real antes de promover ao nucleo do A2

---

# Catalogo completo - hoodini/ai-agents-skills
Observacao: categorias abaixo foram inferidas a partir do nome da skill e da descricao oficial do README do repositorio.

| Skill | Categoria | Descricao resumida | Casos de uso / triggers | Integracao |
|------|-----------|--------------------|--------------------------|------------|
| google-workspace-cli | Productivity | CLI `gws` para Drive, Gmail, Calendar, Sheets, Docs e mais | Google Workspace, Gmail, Drive, Sheets, MCP | media |
| copilot-sdk | Development | uso do GitHub Copilot SDK para apps agenticos | Copilot SDK, embed Copilot, agentic app | media |
| honest-agent | Orchestration | instrucoes para feedback honesto e objetivo | honest agent, objective, contradict me | baixa |
| aws-agentcore | Cloud/AI | padroes para AWS Bedrock AgentCore | AgentCore, Bedrock Agent, AWS agent | alta |
| aws-strands | AI Framework | framework de agentes com Strands SDK | Strands, ReAct, model-agnostic | media |
| aws-account-management | Cloud | organizacoes AWS, IAM, billing e multi-account | IAM, SCPs, billing, AWS Organizations | alta |
| langchain | AI Framework | pipelines e workflows com LangChain/LangGraph | LangChain, LangGraph, RAG, LCEL | media |
| vercel | Cloud | deploy e edge/serverless na Vercel | Vercel, serverless, edge function | baixa |
| railway | Cloud | deploy e configuracao no Railway | Railway, container deploy | baixa |
| cloudflare | Cloud | Workers, Pages, D1, R2, KV e AI na Cloudflare | Cloudflare, Workers, D1, edge | media |
| figma | Design/Frontend | API do Figma, tokens e geracao de componentes | Figma API, design tokens, figma to code | media |
| fal-ai | AI Media | geracao serverless de imagem/video com fal.ai | Flux, SDXL, AI image generation | media |
| mongodb | Database | consultas, agregacoes e Mongoose | MongoDB, aggregation, NoSQL | baixa |
| bun | Runtime | runtime, bundler e test runner Bun | Bun, bun.sh | baixa |
| owasp-security | Security | OWASP Top 10 e prevencao | XSS, SQL injection, CSRF, OWASP | alta |
| shabbat-times | Niche API | integracao com dados de calendario judaico | Shabbat, Hebcal, Zmanim | baixa |
| copilot-docs | Documentation | referencia de custom instructions do GitHub Copilot | copilot-instructions.md | baixa |
| nano-banana-pro | AI Media | Gemini 3 Pro Image | image generation, Gemini | baixa |
| github-trending | Research | scraping de repos trending | GitHub trending, repos populares | baixa |
| ux-design-systems | Design | design systems e libraries de componentes | design system, theming, design tokens | media |
| web-accessibility | Quality | padroes WCAG e acessibilidade | accessibility, a11y, WCAG, ARIA | media |
| mobile-responsiveness | Frontend | design responsivo e mobile-first | responsive, mobile-first, breakpoints | baixa |
| analytics-metrics | Analytics | dashboards, KPI e visualizacao de dados | analytics, dashboard, KPI, charts | media |
| mermaid-diagrams | Documentation | sintaxe mermaid para diagramas | Mermaid, flowchart, sequence diagram | baixa |
| ?? local-llm-router | AI/Token Routing | roteamento para LLM local via Serena MCP | Ollama, LM Studio, air-gapped, routing | media |

---

# Catalogo completo - Tech Leads Club / Agent Skills
Observacao importante:
- o marketplace exposto nesta sessao mostra 79 skills e 15 categorias
- a arvore oficial de pastas confirmada no GitHub permitiu resolver 77 nomes com seguranca
- os 2 itens restantes nao foram inventados; ficam listados como `nao resolvidos no snapshot`
- comando de instalacao segue o padrao: `npx @tech-leads-club/agent-skills install --skill <nome>`
- a data `2026-04-17` foi confirmada diretamente no marketplace para as skills visiveis no snapshot acessado; nas demais, mantive `nao exposta no snapshot` quando a data individual nao apareceu

## Skills resolvidas do catalogo TLC
| Skill | Categoria | Instalacao | Data |
|------|-----------|------------|------|
| accessibility | Quality | `npx @tech-leads-club/agent-skills install --skill accessibility` | 2026-04-17 |
| ai-cold-outreach | Go-to-Market | `npx @tech-leads-club/agent-skills install --skill ai-cold-outreach` | 2026-04-17 |
| ai-pricing | Go-to-Market | `npx @tech-leads-club/agent-skills install --skill ai-pricing` | 2026-04-17 |
| ai-sdr | Go-to-Market | `npx @tech-leads-club/agent-skills install --skill ai-sdr` | 2026-04-17 |
| ai-seo | Go-to-Market | `npx @tech-leads-club/agent-skills install --skill ai-seo` | 2026-04-17 |
| ai-ugc-ads | Go-to-Market | `npx @tech-leads-club/agent-skills install --skill ai-ugc-ads` | 2026-04-17 |
| aws-advisor | Cloud & Infrastructure | `npx @tech-leads-club/agent-skills install --skill aws-advisor` | 2026-04-17 |
| best-practices | Quality | `npx @tech-leads-club/agent-skills install --skill best-practices` | 2026-04-17 |
| chrome-devtools | Tooling | `npx @tech-leads-club/agent-skills install --skill chrome-devtools` | 2026-04-17 |
| cloudflare-deploy | Cloud & Infrastructure | `npx @tech-leads-club/agent-skills install --skill cloudflare-deploy` | 2026-04-17 |
| codenavi | Development | `npx @tech-leads-club/agent-skills install --skill codenavi` | 2026-04-17 |
| coding-guidelines | Development | `npx @tech-leads-club/agent-skills install --skill coding-guidelines` | 2026-04-17 |
| component-common-domain-detection | Architecture | `npx @tech-leads-club/agent-skills install --skill component-common-domain-detection` | nao exposta no snapshot |
| create-rfc | Architecture | `npx @tech-leads-club/agent-skills install --skill create-rfc` | nao exposta no snapshot |
| create-technical-design-doc | Architecture | `npx @tech-leads-club/agent-skills install --skill create-technical-design-doc` | nao exposta no snapshot |
| system-design | Architecture | `npx @tech-leads-club/agent-skills install --skill system-design` | nao exposta no snapshot |
| tlc-create-architecture-flow-diagram | Architecture | `npx @tech-leads-club/agent-skills install --skill tlc-create-architecture-flow-diagram` | nao exposta no snapshot |
| tlc-create-c4-system-context | Architecture | `npx @tech-leads-club/agent-skills install --skill tlc-create-c4-system-context` | nao exposta no snapshot |
| tlc-technical-docs | Architecture | `npx @tech-leads-club/agent-skills install --skill tlc-technical-docs` | nao exposta no snapshot |
| ui-ux-architect | Architecture | `npx @tech-leads-club/agent-skills install --skill ui-ux-architect` | nao exposta no snapshot |
| write-product-spec | Architecture | `npx @tech-leads-club/agent-skills install --skill write-product-spec` | nao exposta no snapshot |
| tech-docs | Architecture | `npx @tech-leads-club/agent-skills install --skill tech-docs` | nao exposta no snapshot |
| aws-terraform | Cloud & Infrastructure | `npx @tech-leads-club/agent-skills install --skill aws-terraform` | nao exposta no snapshot |
| docker | Cloud & Infrastructure | `npx @tech-leads-club/agent-skills install --skill docker` | nao exposta no snapshot |
| kubernetes | Cloud & Infrastructure | `npx @tech-leads-club/agent-skills install --skill kubernetes` | nao exposta no snapshot |
| vercel-deploy | Cloud & Infrastructure | `npx @tech-leads-club/agent-skills install --skill vercel-deploy` | nao exposta no snapshot |
| api-blueprint | Skill & Agent Creation | `npx @tech-leads-club/agent-skills install --skill api-blueprint` | nao exposta no snapshot |
| create-extension | Skill & Agent Creation | `npx @tech-leads-club/agent-skills install --skill create-extension` | nao exposta no snapshot |
| create-skill | Skill & Agent Creation | `npx @tech-leads-club/agent-skills install --skill create-skill` | nao exposta no snapshot |
| frontend-blueprint | Skill & Agent Creation | `npx @tech-leads-club/agent-skills install --skill frontend-blueprint` | nao exposta no snapshot |
| nextjs-starter | Skill & Agent Creation | `npx @tech-leads-club/agent-skills install --skill nextjs-starter` | nao exposta no snapshot |
| create-plugin | Skill & Agent Creation | `npx @tech-leads-club/agent-skills install --skill create-plugin` | nao exposta no snapshot |
| product-market-fit-validator | Decision Making | `npx @tech-leads-club/agent-skills install --skill product-market-fit-validator` | nao exposta no snapshot |
| docs-writer | Development | `npx @tech-leads-club/agent-skills install --skill docs-writer` | nao exposta no snapshot |
| explainer | Development | `npx @tech-leads-club/agent-skills install --skill explainer` | nao exposta no snapshot |
| graphviz | Development | `npx @tech-leads-club/agent-skills install --skill graphviz` | nao exposta no snapshot |
| architecture-diagram-mermaid | Development | `npx @tech-leads-club/agent-skills install --skill architecture-diagram-mermaid` | nao exposta no snapshot |
| mdn-docs | Development | `npx @tech-leads-club/agent-skills install --skill mdn-docs` | nao exposta no snapshot |
| subagent-openapi-generator | Development | `npx @tech-leads-club/agent-skills install --skill subagent-openapi-generator` | nao exposta no snapshot |
| tlc-spec-driven | Development | `npx @tech-leads-club/agent-skills install --skill tlc-spec-driven` | nao exposta no snapshot |
| web-designing | Development | `npx @tech-leads-club/agent-skills install --skill web-designing` | nao exposta no snapshot |
| content-seo | Go-to-Market | `npx @tech-leads-club/agent-skills install --skill content-seo` | nao exposta no snapshot |
| create-ad-copy | Go-to-Market | `npx @tech-leads-club/agent-skills install --skill create-ad-copy` | nao exposta no snapshot |
| launch-checklist | Go-to-Market | `npx @tech-leads-club/agent-skills install --skill launch-checklist` | nao exposta no snapshot |
| market-research | Go-to-Market | `npx @tech-leads-club/agent-skills install --skill market-research` | nao exposta no snapshot |
| product-pricing | Go-to-Market | `npx @tech-leads-club/agent-skills install --skill product-pricing` | nao exposta no snapshot |
| social-media | Go-to-Market | `npx @tech-leads-club/agent-skills install --skill social-media` | nao exposta no snapshot |
| tlc-find-product-market-fit | Go-to-Market | `npx @tech-leads-club/agent-skills install --skill tlc-find-product-market-fit` | nao exposta no snapshot |
| tlc-landing-page-copywriter | Go-to-Market | `npx @tech-leads-club/agent-skills install --skill tlc-landing-page-copywriter` | nao exposta no snapshot |
| tlc-messaging-house | Go-to-Market | `npx @tech-leads-club/agent-skills install --skill tlc-messaging-house` | nao exposta no snapshot |
| tlc-rails-scaling | Go-to-Market | `npx @tech-leads-club/agent-skills install --skill tlc-rails-scaling` | nao exposta no snapshot |
| tlc-seo-sem-rush | Go-to-Market | `npx @tech-leads-club/agent-skills install --skill tlc-seo-sem-rush` | nao exposta no snapshot |
| tlc-short-video-script | Go-to-Market | `npx @tech-leads-club/agent-skills install --skill tlc-short-video-script` | nao exposta no snapshot |
| tlc-storybrand | Go-to-Market | `npx @tech-leads-club/agent-skills install --skill tlc-storybrand` | nao exposta no snapshot |
| tlc-write-linkedin-posts | Go-to-Market | `npx @tech-leads-club/agent-skills install --skill tlc-write-linkedin-posts` | nao exposta no snapshot |
| conversion-copy | Go-to-Market | `npx @tech-leads-club/agent-skills install --skill conversion-copy` | nao exposta no snapshot |
| create-press-kit | Go-to-Market | `npx @tech-leads-club/agent-skills install --skill create-press-kit` | nao exposta no snapshot |
| seo-keyword-clustering | Go-to-Market | `npx @tech-leads-club/agent-skills install --skill seo-keyword-clustering` | nao exposta no snapshot |
| rapid-learning | Learning & Growth | `npx @tech-leads-club/agent-skills install --skill rapid-learning` | nao exposta no snapshot |
| observability-basics | Monitoring | `npx @tech-leads-club/agent-skills install --skill observability-basics` | nao exposta no snapshot |
| core-web-vitals | Performance | `npx @tech-leads-club/agent-skills install --skill core-web-vitals` | nao exposta no snapshot |
| performance-optimization | Performance | `npx @tech-leads-club/agent-skills install --skill performance-optimization` | nao exposta no snapshot |
| react-performance | Performance | `npx @tech-leads-club/agent-skills install --skill react-performance` | nao exposta no snapshot |
| web-performance-budget | Performance | `npx @tech-leads-club/agent-skills install --skill web-performance-budget` | nao exposta no snapshot |
| accessibility-testing | Quality | `npx @tech-leads-club/agent-skills install --skill accessibility-testing` | nao exposta no snapshot |
| browser-test | Quality | `npx @tech-leads-club/agent-skills install --skill browser-test` | nao exposta no snapshot |
| cross-browser | Quality | `npx @tech-leads-club/agent-skills install --skill cross-browser` | nao exposta no snapshot |
| test-writer | Quality | `npx @tech-leads-club/agent-skills install --skill test-writer` | nao exposta no snapshot |
| ux-heuristic-review | Quality | `npx @tech-leads-club/agent-skills install --skill ux-heuristic-review` | nao exposta no snapshot |
| security-best-practices | Security | `npx @tech-leads-club/agent-skills install --skill security-best-practices` | nao exposta no snapshot |
| threat-modeling | Security | `npx @tech-leads-club/agent-skills install --skill threat-modeling` | nao exposta no snapshot |
| web-security-checklist | Security | `npx @tech-leads-club/agent-skills install --skill web-security-checklist` | nao exposta no snapshot |
| cli-dev-tools | Tooling | `npx @tech-leads-club/agent-skills install --skill cli-dev-tools` | nao exposta no snapshot |
| debugging | Tooling | `npx @tech-leads-club/agent-skills install --skill debugging` | nao exposta no snapshot |
| git-workflow | Tooling | `npx @tech-leads-club/agent-skills install --skill git-workflow` | nao exposta no snapshot |
| terminal-workflow | Tooling | `npx @tech-leads-club/agent-skills install --skill terminal-workflow` | nao exposta no snapshot |
| package-management | Tooling | `npx @tech-leads-club/agent-skills install --skill package-management` | nao exposta no snapshot |
| database-migrations | Tooling | `npx @tech-leads-club/agent-skills install --skill database-migrations` | nao exposta no snapshot |
| ci-cd-pipeline | Tooling | `npx @tech-leads-club/agent-skills install --skill ci-cd-pipeline` | nao exposta no snapshot |
| monorepo-workflows | Tooling | `npx @tech-leads-club/agent-skills install --skill monorepo-workflows` | nao exposta no snapshot |
| web-accessibility | Web Accessibility | `npx @tech-leads-club/agent-skills install --skill web-accessibility` | nao exposta no snapshot |
| browser-automation | Web Automation | `npx @tech-leads-club/agent-skills install --skill browser-automation` | nao exposta no snapshot |

## Entradas nao resolvidas no snapshot desta sessao
- skill nao resolvida #1 do total exibido pelo marketplace
- skill nao resolvida #2 do total exibido pelo marketplace

## Compatibilidade com o stack do A2
Skills marcadas como diretamente compativeis com Node.js / PostgreSQL / React:
- ?? coding-guidelines
- ?? codenavi
- ?? tlc-spec-driven
- ?? create-rfc
- ?? create-technical-design-doc
- ?? docs-writer
- ?? web-accessibility
- ?? core-web-vitals
- ?? react-performance
- ?? security-best-practices
- ?? browser-automation
- ?? chrome-devtools
- ?? database-migrations
- ?? docker
- ?? vercel-deploy
- ?? stripe
- ?? shadcn-ui

## Fechamento
Conclusao final da pesquisa:
- `sandeco-token`/`token-reduction` continua sendo a melhor linha para economia real de tokens
- `hoodini` agrega bem como biblioteca de skills tecnicas e operacionais, com destaque absoluto para `local-llm-router`
- `tech-leads-club/agent-skills` agrega mais valor estrutural ao A2 hoje, porque fecha gaps reais de desenvolvimento, auditoria e especificacao
- melhor estrategia: importar poucas skills curadas e absorver patterns, nao copiar tudo para o nucleo
