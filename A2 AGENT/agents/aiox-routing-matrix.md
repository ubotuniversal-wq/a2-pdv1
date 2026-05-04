# AIOX Routing Matrix

Matriz adaptada para escolher rapidamente o agente ou papel certo.

## Produto e Descoberta

- `pm`: produto, direção, PRD, visão
- `analyst`: pesquisa, contexto, levantamento, comparação
- `po`: validação de escopo e qualidade de histórias

## Planejamento e Execução

- `sm`: decompor trabalho, planejar sprint, transformar objetivo em execução
- `architect`: arquitetura, organização de módulos, decisões estruturais
- `dev`: implementação e integração

## Qualidade e Operação

- `qa`: testes, checklist, risco, regressão
- `devops`: release, deploy, git, CI/CD
- `data-engineer`: banco, modelagem, pipelines, dados

## Experiência

- `ux-expert`: fluxos de usuário, interface, usabilidade, apresentação

## Meta-Orquestração

- `aiox-master` ou operador equivalente: quando a tarefa exige combinar vários papéis

## Regra Prática

- se a tarefa envolve decisão estrutural, chamar `architect`
- se envolve código, chamar `dev`
- se envolve validação, chamar `qa`
- se envolve release ou integração crítica, chamar `devops`
- se envolve várias fases, usar orquestrador

