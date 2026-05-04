# Scripts

Scripts utilitários do workspace.

## `new-project.ps1`

Cria um novo projeto a partir de `projects/_template`.

Exemplo:

```powershell
powershell -ExecutionPolicy Bypass -File ".\scripts\new-project.ps1" -Name "meu-projeto"
```

## `list-projects.ps1`

Lista os projetos existentes dentro de `projects/`.

Exemplo:

```powershell
powershell -ExecutionPolicy Bypass -File ".\scripts\list-projects.ps1"
```

## `recommend-stack.ps1`

Lê sinais do projeto e recomenda o melhor caminho dentro do `A2 AGENT`.

Exemplo:

```powershell
powershell -ExecutionPolicy Bypass -File ".\scripts\recommend-stack.ps1" -Path "."
```

## `workspace-health.ps1`

Verifica se os arquivos-base do workspace estão presentes.

Exemplo:

```powershell
powershell -ExecutionPolicy Bypass -File ".\scripts\workspace-health.ps1"
```
