# Conventions

Estas convenções ajudam a manter o workspace limpo, reutilizável e compatível com múltiplas ferramentas de IA.

## Organização

- `shared/` contém apenas materiais que servem para mais de uma área.
- `projects/` contém materiais específicos de um projeto concreto.
- cada pasta de domínio deve conter apenas materiais específicos daquela função.
- `templates/` guarda modelos reutilizáveis e não conteúdos finais.
- `docs/` guarda decisões, regras, guias e mapas do workspace.
- `agents/` guarda descrições de papéis, responsabilidades e fluxos entre agentes.

## Nomeação

- prefira nomes curtos, claros e em minúsculas.
- use hífen para separar palavras em nomes de arquivos.
- exemplos:
  - `brand-voice.md`
  - `landing-page-brief.md`
  - `video-hook-template.md`

## Tipos de Arquivo

- use `.md` para instruções, prompts, guias e documentação.
- use subpastas para separar contextos quando a área crescer.
- evite duplicar o mesmo conteúdo em várias áreas.

## Regras de Conteúdo

- tudo que for base da marca deve nascer em `shared/`.
- tudo que for específico de uma marca ou produto deve ir para `projects/{projeto}/`.
- tudo que for prompt reutilizável deve ir para `templates/` ou para uma subpasta claramente identificada.
- tudo que for específico de programação deve ficar em `programming/`.
- campanhas, copies e criativos devem ser separados por finalidade.

## Fluxo Recomendado

1. definir contexto e regras em `shared/`
2. se houver projeto específico, registrar em `projects/{projeto}/`
3. criar templates reaproveitáveis em `templates/`
4. adaptar para cada domínio
5. documentar decisões em `docs/`
6. só depois importar mais materiais externos

## Importação de Repositórios

- não copiar repositórios inteiros sem curadoria.
- priorizar adaptação de partes úteis em vez de espelhamento bruto.
- registrar a origem do material importado em `docs/source-map.md`.
