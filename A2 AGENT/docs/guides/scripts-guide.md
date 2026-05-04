# Scripts Guide

## Criar Novo Projeto

```powershell
powershell -ExecutionPolicy Bypass -File ".\scripts\new-project.ps1" -Name "nome-do-projeto"
```

O script:
- copia `projects/_template`
- cria a nova pasta do projeto
- ajusta o título do `README.md`

## Listar Projetos

```powershell
powershell -ExecutionPolicy Bypass -File ".\scripts\list-projects.ps1"
```

## Observação

Os scripts foram pensados para Windows e para este workspace local.

