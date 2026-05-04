# PDV Feature Workflow

Workflow específico para evoluções do `A2 PDV Local`.

## Módulos Prioritários

- clientes
- estoque
- vendas
- ordens de serviço
- garantias
- relatórios

## Fluxo

1. definir o módulo afetado
2. descrever o problema operacional real
3. mapear impacto em banco, Electron e interface
4. decidir se a mudança afeta fluxo de loja, caixa ou suporte
5. implementar
6. validar com cenário real de uso

## Checklist de Impacto

- altera cadastro?
- altera estoque?
- altera fechamento de venda?
- altera OS?
- altera relatório?
- altera seed ou setup inicial?

## Regra

Toda feature deve melhorar a rotina real da loja, não apenas “adicionar tela”.

