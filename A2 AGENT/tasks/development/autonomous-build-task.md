# Autonomous Build Task

Task adaptada de `build-autonomous`.

## Purpose

Executar uma sequência de subtarefas com checkpoints, retries e self-critique.

## Quando Usar

- implementação grande
- fluxo com subtarefas claras
- execução com pouca supervisão

## Workflow

1. carregar plano
2. iniciar estado de execução
3. executar subtarefa
4. aplicar self-critique
5. validar
6. criar checkpoint
7. repetir até concluir ou falhar

## Regras

- máximo de retries por subtarefa
- timeout global opcional
- registrar último ponto seguro

