# SaaS Transition Workflow

Workflow para pensar a evolução futura de uma base local para uma possível linha SaaS.

## Objetivo

Separar o que é próprio do produto local do que poderia virar estrutura SaaS depois.

## Etapas

1. identificar o módulo atual
2. separar o que é local do que poderia ser multi-tenant
3. mapear dependência de SQLite, Electron e arquivo local
4. identificar o que exigiria backend remoto
5. registrar riscos de transição

## Perguntas-Chave

- este recurso depende de banco local?
- este recurso exige sincronização?
- este recurso precisaria de autenticação remota?
- este recurso faz sentido para múltiplas lojas?

## Resultado Esperado

- manter clareza entre produto local e futura expansão SaaS

