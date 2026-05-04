# A2 AGENT

Workspace neutro para organizar agentes, skills, prompts, templates e documentação para múltiplas ferramentas de IA.

Comece por aqui:
- [start-here.md](</C:\Users\andin\OneDrive\Desktop\A2 AGENT\docs\guides\start-here.md>)

## Estrutura

### `shared/`
Materiais reutilizáveis por todas as áreas:
- contexto do negócio
- personas
- tom de voz
- regras de marca
- glossário
- padrões gerais

### `programming/`
Conteúdo voltado para desenvolvimento:
- arquitetura
- implementação
- debugging
- testes
- refactor
- documentação técnica

### `social-media/`
Conteúdo para redes sociais:
- calendário editorial
- ideias de posts
- legendas
- carrosséis
- CTAs
- reaproveitamento de conteúdo

### `ads-copy/`
Conteúdo para anúncios e copy:
- headlines
- ofertas
- páginas de vendas
- anúncios
- objeções
- VSL
- promessas e CTAs

### `video/`
Conteúdo para criação de vídeos:
- roteiros
- hooks
- storyboard
- thumbnails
- captions
- estrutura de reels e shorts

### `agents/`
Definições de agentes e especializações:
- perfis
- responsabilidades
- handoffs
- regras de atuação

### `templates/`
Modelos prontos para acelerar trabalho:
- briefings
- PRDs
- prompts-base
- checklists
- campanhas
- tarefas

### `prompts/`
Biblioteca de prompts operacionais por área:
- agentes
- programação
- social media
- ads copy
- vídeo
- pesquisa

### `skills/`
Capacidades formais do sistema por domínio:
- orchestration
- programming
- research
- documentation
- integration
- social-media
- ads-copy
- video
- branding

### `kits/`
Pacotes prontos de execução por objetivo:
- desenvolvimento de feature
- campanha de lançamento
- conteúdo semanal
- validação de produto
- início rápido de marca
- documentação e spec
- servidor MCP

### `scripts/`
Automação simples do workspace:
- criar novo projeto a partir do template
- listar projetos existentes

### `tasks/`
Workflows específicos adaptados do framework:
- desenvolvimento
- documentação
- orquestração
- dados

### `checklists/`
Validações reutilizáveis de execução e qualidade.

### `squads/`
Agrupamentos leves de papéis por objetivo.

### `docs/`
Documentação do workspace:
- guias de uso
- convenções
- exemplos
- mapa da estrutura

### `projects/`
Contextos específicos por projeto:
- cada projeto pode ter sua própria marca
- seus próprios workflows
- suas próprias personas
- sua própria operação

## Sugestão de Uso

1. Coloque em `shared/` tudo o que deve servir para todas as áreas.
2. Separe em `programming/`, `social-media/`, `ads-copy/` e `video/` apenas o que for específico de cada domínio.
3. Use `agents/` para descrever papéis e fluxos entre agentes.
4. Use `templates/` para guardar modelos reutilizáveis.
5. Documente decisões e padrões em `docs/`.
6. Coloque materiais específicos dentro de `projects/{nome-do-projeto}/`.
7. Use `prompts/` para operações rápidas e `templates/` para briefings estruturados.
8. Use `scripts/` para acelerar tarefas repetitivas do workspace.

## Próximos Passos

- adicionar um guia de convenções em `docs/`
- criar templates iniciais para cada área
- importar e adaptar materiais de repositórios selecionados
- testar a estrutura com casos reais
