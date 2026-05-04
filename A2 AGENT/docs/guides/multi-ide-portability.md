# Multi IDE Portability

Curadoria baseada na estrutura observada em `projetos`, que replica agentes e regras entre `.codex`, `.claude`, `.antigravity` e outros ambientes.

## Ideia Principal

Separar:
- conhecimento do sistema
- regras
- agentes
- skills

para que possam ser adaptados a diferentes ferramentas sem reescrever tudo do zero.

## No A2 AGENT

O `A2 AGENT` já atua como camada neutra.

As pastas mais próximas dessa função são:
- `skills/`
- `prompts/`
- `templates/`
- `agents/`
- `docs/`

## Regra Prática

Quando precisar portar para outra IDE ou outro agente:
- levar primeiro `skills`
- depois `prompts`
- depois `templates`
- só então adaptar convenções específicas da ferramenta

