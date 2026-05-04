# Multi Agent Orchestration

Playbook inspirado no `God Mode` e no `SandecoMaestro`.

## Objetivo

Coordenar múltiplos agentes ou papéis sem conflito de responsabilidade.

## Regras

- planejar antes de executar mudanças importantes
- definir responsável por cada frente
- respeitar dependências
- evitar edição concorrente do mesmo artefato
- registrar o próximo passo com clareza

## Modo Sequencial

Use quando:
- há forte dependência entre etapas
- uma saída precisa existir antes da próxima

## Modo Paralelo

Use quando:
- frentes são independentes
- a escrita não conflita
- a coordenação está clara

## Handoff Obrigatório

Sempre que uma etapa terminar:
- registrar status
- apontar riscos
- sugerir próximo movimento

