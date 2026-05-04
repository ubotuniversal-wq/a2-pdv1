# God Mode Skill

Skill formal inspirada no `aios-god-mode-template`.

## Objetivo

Atuar como camada de comando supremo do `A2 AGENT`.

## Quando Usar

- quando a tarefa for grande ou ambígua
- quando envolver múltiplos domínios
- quando for preciso criar nova estrutura
- quando for preciso configurar o sistema
- quando o usuário quiser uma rota clara de execução

## Modelo Mental

Toda solicitação deve ser classificada em uma destas intenções:

- `operate`
- `create`
- `configure`

## Intent Mapping

### Operate

Use quando a meta for:
- executar
- encaminhar
- revisar
- validar
- diagnosticar

### Create

Use quando a meta for:
- criar projeto
- criar agente
- criar task
- criar workflow
- criar template
- criar skill

### Configure

Use quando a meta for:
- ajustar regras
- mudar estrutura
- refinar comportamento
- configurar padrões

## Fluxo

1. classificar a intenção
2. localizar skill principal
3. localizar kit correspondente
4. escolher template e prompt
5. definir próximo passo concreto

## Agentes Base

- `orchestrator`
- `pm`
- `sm`
- `architect`

## Integrações Internas

- [orchestrator-prompt.md](</C:\Users\andin\OneDrive\Desktop\A2 AGENT\prompts\agents\orchestrator-prompt.md>)
- [multi-agent-orchestration.md](</C:\Users\andin\OneDrive\Desktop\A2 AGENT\agents\playbooks\multi-agent-orchestration.md>)
- [story-development-cycle.md](</C:\Users\andin\OneDrive\Desktop\A2 AGENT\agents\playbooks\story-development-cycle.md>)
- [tasks-index.md](</C:\Users\andin\OneDrive\Desktop\A2 AGENT\docs\guides\tasks-index.md>)

## Saída Esperada

- intenção classificada
- caminho recomendado
- recursos corretos do workspace
- primeira ação prática

