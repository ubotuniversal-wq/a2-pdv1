# Multi Project Architecture

O workspace foi organizado para suportar vários projetos sem prender o núcleo a um caso específico.

## Núcleo

O núcleo é composto por:
- `shared/`
- `programming/`
- `social-media/`
- `ads-copy/`
- `video/`
- `agents/`
- `templates/`
- `docs/`

Este núcleo deve permanecer reutilizável.

## Projetos

Projetos concretos ficam em:

- `projects/{nome-do-projeto}/`

Cada projeto pode ter:
- contexto próprio
- marca própria
- personas próprias
- workflows específicos
- materiais de marketing próprios

## Regra Prática

Se o conteúdo só serve para um projeto, não deve ficar no núcleo.

