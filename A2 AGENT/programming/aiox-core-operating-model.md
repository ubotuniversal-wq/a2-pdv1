# AIOX Core Operating Model

Guia resumido e adaptado a partir do `AIOX-CORE` para uso neste workspace.

## Princípios Centrais

- começar por requisito, história ou objetivo claro
- implementar apenas o necessário para atender critérios definidos
- validar qualidade antes de concluir
- evitar invenção sem base em requisito
- preferir organização por papéis e responsabilidades

## Fluxo Recomendado

1. definir objetivo e critérios de aceite
2. escolher o agente ou papel certo
3. implementar apenas o escopo combinado
4. validar com testes e checklist
5. registrar decisões importantes

## Quality Gates

Adapte conforme o projeto, mas use sempre esta lógica:

- lint
- typecheck
- testes
- build quando aplicável

## Papéis Técnicos Inspirados no AIOX

- `analyst`: pesquisa e clareza de requisitos
- `architect`: arquitetura e decisões estruturais
- `dev`: implementação
- `qa`: validação e risco
- `devops`: release, integração e automação
- `data-engineer`: modelagem e dados
- `pm`: visão de produto
- `po`: refinamento de escopo
- `sm`: decomposição e fluxo de execução
- `ux-expert`: experiência e interface

## Como Usar Neste Workspace

- guias de programação devem nascer em `programming/`
- regras de papel e handoff devem ficar em `agents/`
- prompts-base e briefings devem ir para `templates/`

## Fonte Base

- `_sources/aiox-core/AGENTS.md`
- `_sources/aiox-core/.aiox-core/development/agents/`

