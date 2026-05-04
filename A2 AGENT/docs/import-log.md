# Import Log

Registro da curadoria inicial feita a partir das fontes baixadas em `_sources/`.

## Fontes analisadas

- `aiox-core`
- `aios-god-mode-template`
- `anthropic-skills`
- `autoskills`
- `sandeco-prompts`
- `sandeco-crewai`

## Observações

- `sandeco/PROMPT-CHATGPT` não foi importado diretamente por incompatibilidade de nomes de arquivo com Windows durante o checkout.
- a estratégia adotada foi curar e adaptar conteúdos em vez de copiar repositórios inteiros.
- os arquivos criados nesta fase são guias operacionais, matrizes e kits temáticos baseados nas fontes.

## Resultado da Fase

### Programming
- modelo operacional do AIOX
- guia de skills técnicas recomendadas

### Agents
- matriz de roteamento
- modelo de orquestração

### Shared
- base de direção de design e marca

### Social Media
- kit para produção de conteúdo

### Ads Copy
- framework inicial de oferta e ângulo

### Video
- kit inicial de SEO e roteiro para YouTube

## Personalização Aplicada

O workspace passou a refletir o contexto do projeto atual:

- marca base `A2 TECH`
- produto atual `A2 PDV Local`
- stack atual `Electron + React + SQLite`
- foco em operação local desktop
- frentes modeladas: `PDV`, `SaaS futuro` e `conteúdo`

## Reorganização Posterior

Como o workspace precisa servir para vários projetos, o conteúdo específico do `A2 PDV Local` passou a ter sua própria área em:

- `projects/a2-pdv-local/`

O núcleo principal permanece genérico e reutilizável.
