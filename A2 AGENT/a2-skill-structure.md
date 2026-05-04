# Estrutura Proposta de Skills - A2 AGENT
Data: 2026-04-21

## Objetivo
Definir a estrutura exata das 5 skills prioritarias que mais amadurecem o A2 AGENT sem inflar o nucleo.

Principio guia:
- poucas skills
- alto reaproveitamento
- responsabilidades claras
- integracao com agentes, prompts, kits e squads ja existentes

## Visao Geral
As 5 skills recomendadas para a proxima fase do A2 sao:
1. `token-reduction`
2. `coding-guardrails`
3. `codebase-navigation`
4. `spec-driven-delivery`
5. `quality-audit`

Elas formam um pipeline natural:
- `token-reduction` decide como gastar contexto e modelo
- `codebase-navigation` entende o projeto antes de agir
- `spec-driven-delivery` organiza a execucao
- `coding-guardrails` controla a qualidade da mudanca
- `quality-audit` valida risco, UX e robustez antes de fechar

---

## Estrutura recomendada no A2 AGENT

```text
A2 AGENT/
  skills/
    token-reduction/
      README.md
      context/
      references/
      templates/
    coding-guardrails/
      README.md
      context/
      references/
      templates/
    codebase-navigation/
      README.md
      context/
      references/
      templates/
      scripts/
    spec-driven-delivery/
      README.md
      context/
      references/
      templates/
    quality-audit/
      README.md
      context/
      references/
      templates/
      checklists/
```

## 1. Skill: `token-reduction`
### Missao
Reduzir desperdicio de tokens, contexto e chamadas de alto custo.

### Base externa principal
- `local-llm-router` de `hoodini/ai-agents-skills`
- conhecimento ja curado de `sandeco-token`, agora com nome consolidado `token-reduction`

### Quando acionar
- exploracao inicial de projeto
- classificacao de tarefa
- resumo de arquivos longos
- triagem de logs
- comparacoes de baixo risco
- roteamento entre tarefa simples e tarefa complexa

### O que ela faz
- classifica a tarefa por complexidade
- decide se a tarefa pede contexto total ou contexto parcial
- recomenda modo resumido, progressivo ou aprofundado
- define quando vale usar modelo premium e quando vale usar modelo local/leve
- sugere chunking de leitura e compressao de contexto

### Estrutura interna
```text
skills/token-reduction/
  README.md
  context/
    routing-principles.md
    complexity-rubric.md
    token-budget-matrix.md
  references/
    local-llm-router-notes.md
    sandeco-token-notes.md
  templates/
    task-triage-template.md
    context-compression-template.md
```

### Conteudo recomendado
- `README.md`
  - objetivo da skill
  - triggers
  - regras de roteamento
  - matriz de decisao por complexidade
- `routing-principles.md`
  - quando resumir
  - quando comprimir
  - quando ler tudo
  - quando interromper e pedir confirmacao
- `complexity-rubric.md`
  - simples
  - moderada
  - alta
  - critica
- `token-budget-matrix.md`
  - tipo de tarefa x profundidade x custo aceitavel

### Valor para o A2
- economia real de tokens
- menos ruido no contexto
- respostas mais consistentes
- menos desgaste do agente em tarefas simples

---

## 2. Skill: `coding-guardrails`
### Missao
Reduzir erros tipicos de implementacao por agente e manter mudancas cirurgicas.

### Base externa principal
- `coding-guidelines` da Tech Leads Club
- parte de `honest-agent` para reforcar postura objetiva

### Quando acionar
- feature
- bugfix
- refactor
- review
- escrita de teste
- manutencao incremental

### O que ela faz
- impede overengineering
- reforca mudanca minima necessaria
- exige criterio de verificacao
- evita abstrair cedo demais
- obriga rastreabilidade entre pedido e alteracao

### Estrutura interna
```text
skills/coding-guardrails/
  README.md
  context/
    editing-principles.md
    verification-loop.md
    anti-overengineering.md
  references/
    coding-guidelines-notes.md
    honest-agent-notes.md
  templates/
    implementation-checklist.md
    bugfix-loop-template.md
    review-criteria-template.md
```

### Conteudo recomendado
- `editing-principles.md`
  - tocar so o necessario
  - nao corrigir o que nao foi pedido
  - nao apagar contexto util sem motivo
- `verification-loop.md`
  - definir sucesso
  - executar
  - verificar
  - corrigir
- `anti-overengineering.md`
  - sinais de complexidade desnecessaria
  - exemplos de simplificacao

### Valor para o A2
- melhora confiabilidade de execucao
- reduz regressao
- aproxima o comportamento do agente de um senior pragmático

---

## 3. Skill: `codebase-navigation`
### Missao
Entender projetos reais com rapidez, mapa mental e memoria operacional.

### Base externa principal
- `codenavi` da Tech Leads Club
- patterns uteis do A2 atual em research/programming

### Quando acionar
- projeto desconhecido
- onboarding tecnico
- auditoria inicial
- investigacao de bug
- mapeamento de fluxo
- leitura antes de refactor

### O que ela faz
- identifica entrada do sistema
- mapeia modulos principais
- liga arquivos a responsabilidades
- detecta riscos, pontos cegos e dependencias
- produz resumo operacional antes da mudanca

### Estrutura interna
```text
skills/codebase-navigation/
  README.md
  context/
    project-scan-flow.md
    architecture-map-pattern.md
    risk-signal-list.md
  references/
    codenavi-notes.md
  templates/
    project-summary-template.md
    module-map-template.md
    investigation-template.md
  scripts/
    suggested-scan-commands.md
```

### Conteudo recomendado
- `project-scan-flow.md`
  - como iniciar leitura
  - como localizar ponto de entrada
  - como mapear componentes e servicos
- `architecture-map-pattern.md`
  - frontend
  - backend
  - monorepo
  - desktop
- `risk-signal-list.md`
  - ausencia de testes
  - configs duplicadas
  - acoplamento forte
  - pastas mortas
  - fluxo nao documentado

### Valor para o A2
- deixa o agente menos impulsivo
- melhora entendimento antes de editar
- ajuda muito em projetos SaaS, React e desktop

---

## 4. Skill: `spec-driven-delivery`
### Missao
Converter pedidos vagos em execucao com contexto, plano, criterio de sucesso e entrega verificavel.

### Base externa principal
- `tlc-spec-driven`
- `create-rfc`
- `create-technical-design-doc`
- complementarmente `write-product-spec`

### Quando acionar
- pedido vago
- feature grande
- refactor estrutural
- mudanca arquitetural
- integracao externa
- projeto novo dentro do A2

### O que ela faz
- organiza contexto
- explicita restricoes
- cria plano de execucao
- define criterio de verificacao
- decide quando precisa RFC vs design doc vs plano curto

### Estrutura interna
```text
skills/spec-driven-delivery/
  README.md
  context/
    spec-routing.md
    design-doc-framework.md
    rfc-framework.md
    success-criteria-guide.md
  references/
    tlc-spec-driven-notes.md
    create-rfc-notes.md
    create-technical-design-doc-notes.md
  templates/
    short-spec-template.md
    technical-design-template.md
    rfc-template.md
    implementation-plan-template.md
```

### Conteudo recomendado
- `spec-routing.md`
  - quando usar nota curta
  - quando usar design doc
  - quando usar RFC
- `success-criteria-guide.md`
  - como tornar pedido verificavel
- `technical-design-template.md`
  - contexto
  - arquitetura
  - tradeoffs
  - riscos
  - rollout

### Valor para o A2
- reduz improviso
- melhora handoff entre agentes
- aumenta qualidade em tarefas grandes

---

## 5. Skill: `quality-audit`
### Missao
Executar auditoria tecnica especializada antes de considerar uma entrega realmente boa.

### Base externa principal
- `security-best-practices`
- `core-web-vitals`
- `web-accessibility`
- `browser-automation`
- opcionalmente `chrome-devtools`

### Quando acionar
- antes de release
- depois de feature importante
- em landing pages
- em apps React
- em fluxo critico de checkout/login/cadastro
- em revisao de SaaS

### O que ela faz
- audita seguranca basica
- revisa performance e sinais de gargalo
- verifica acessibilidade minima
- orienta validacao de fluxo real no navegador
- consolida findings por risco e impacto

### Estrutura interna
```text
skills/quality-audit/
  README.md
  context/
    audit-scope-guide.md
    severity-model.md
  references/
    security-best-practices-notes.md
    core-web-vitals-notes.md
    web-accessibility-notes.md
    browser-automation-notes.md
  templates/
    audit-report-template.md
    release-readiness-template.md
  checklists/
    security-checklist.md
    performance-checklist.md
    accessibility-checklist.md
    browser-flow-checklist.md
```

### Conteudo recomendado
- `audit-scope-guide.md`
  - o que entra em uma auditoria leve
  - o que entra em uma auditoria profunda
- `severity-model.md`
  - critico
  - alto
  - medio
  - baixo
- `audit-report-template.md`
  - finding
  - risco
  - impacto
  - recomendacao
  - prioridade

### Valor para o A2
- faz o agente sair do modo “implementei” para “validei tecnicamente”
- melhora muito utilidade em projetos web reais

---

## Como essas skills se conectam com o A2 atual

### Agentes mais impactados
- `architect`
  - ganha `spec-driven-delivery`, `quality-audit` e `coding-guardrails`
- `developer`
  - ganha `coding-guardrails`, `codebase-navigation` e `token-reduction`
- `qa`
  - ganha `quality-audit` e `spec-driven-delivery`
- `analyst`
  - ganha `codebase-navigation` e `token-reduction`
- `pm`
  - ganha `spec-driven-delivery`

### Skills atuais que serao reforcadas
- `programming`
  - com guardrails, navigation e audit
- `research`
  - com token reduction e melhor leitura de projeto
- `documentation`
  - com RFC, design doc e spec-driven
- `integration`
  - com auditoria e design mais formal

---

## Ordem real de implementacao recomendada
1. `token-reduction`
2. `coding-guardrails`
3. `codebase-navigation`
4. `spec-driven-delivery`
5. `quality-audit`

## Por que essa ordem
- `token-reduction` melhora eficiencia do sistema inteiro
- `coding-guardrails` melhora toda alteracao daqui para frente
- `codebase-navigation` melhora leitura de projetos reais
- `spec-driven-delivery` organiza trabalhos maiores
- `quality-audit` fecha o ciclo com validacao tecnica

---

## Recomendacao final
Se a meta for amadurecer o A2 AGENT sem torná-lo pesado, essa e a composicao ideal:
- 1 skill de eficiencia operacional
- 2 skills de execucao e entendimento
- 1 skill de decisao e especificacao
- 1 skill de auditoria tecnica

Ou seja, o A2 passa a operar em cinco modos mais maduros:
- pensar custo
- entender contexto
- executar com disciplina
- planejar com clareza
- validar com criterio

Essa combinacao e suficiente para subir bastante o nivel do agente sem transformar o nucleo numa colagem de repositorios externos.
