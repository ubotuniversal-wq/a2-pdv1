# New Project Setup

Guia para abrir um novo projeto a partir de `projects/_template/`.

## Método Manual

1. copie `projects/_template`
2. renomeie para o nome do novo projeto
3. preencha os arquivos-base
4. registre o status inicial em `docs/project-status.md`

## Método Semi-Automático

```powershell
powershell -ExecutionPolicy Bypass -File ".\scripts\new-project.ps1" -Name "nome-do-projeto"
```

## Arquivos Para Preencher Primeiro

- `shared/project-context.md`
- `programming/project-tech-map.md`
- `social-media/content-direction.md`
- `ads-copy/offer-map.md`
- `video/video-direction.md`
- `docs/project-status.md`

## Regra

Se o material só serve para esse projeto, mantenha dentro dele.
