# PRD MASTER — A2 PDV Desktop (.exe)
## Ecossistema de Modernizacao Nivel Enterprise

**Versao:** 2.0 (Master Consolidado)
**Data:** Abril 2026
**Autor:** A2 AGENT — Staff Engineer + PM Senior
**Metodo:** Benchmarking por Engenharia Reversa — 5 Sistemas
**Substitui:** PRD V1.1 + PRD-Benchmarking-Apex.md

---

## FONTES DE BENCHMARK

| # | Sistema | Tipo de Acesso | Foco Principal |
|---|---|---|---|
| 1 | Inforos | Login real | Financeiro e Dashboard |
| 2 | MAPOS Modificado | Login real | OS e Servicos |
| 3 | A2 PDV Web | Login real | Frente de Caixa UX |
| 4 | iTech Single | Analise publica | UX, Atalhos, Busca |
| 5 | Apex Comercio | Login real + Screenshots | Crediario e Granularidade |

---

## PARTE 1 — VISAO GERAL E ESTRATEGIA

### 1.1 Conceito Central: PDV Sem Friccao

O benchmarking de 5 sistemas revelou uma convergencia clara: o mercado exige velocidade de operacao zero-friccao combinada com inteligencia contextual no ponto de decisao. Um operador novo deve conseguir fechar uma venda em menos de 5 minutos. Um gerente deve ver o estado financeiro da loja em menos de 10 segundos.

A oportunidade estrategica e que nenhum sistema web consegue simultaneamente ser rapido, funcionar offline e integrar nativamente com perifericos. O A2 PDV Desktop tem essa vantagem estrutural.

### 1.2 DNA Estrategico — Os 5 Pilares

`
+----------------+----------------+----------------+----------------+----------------+
|    MAPOS       |  A2 PDV Web    |   INFOROS      | iTech Single   | Apex Comercio  |
+----------------+----------------+----------------+----------------+----------------+
| Robustez das   | Velocidade na  | Confiabilidade | Facilidade de  | Granularidade  |
| regras de      | frente de      | dos dados e    | uso, atalhos   | de controle    |
| negocio e      | caixa e UX de  | sincronizacao  | e design       | por entidade   |
| gestao de OS   | checkout       | financeira     | clean/agil     | produto/cliente|
+----------------+----------------+----------------+----------------+----------------+
|  RESULTADO: Superior ao web em performance. Premium em experiencia de uso.        |
+-----------------------------------------------------------------------------------+
`

### 1.3 Vantagens Estruturais do Desktop

| Vantagem Nativa | Como Usamos |
|---|---|
| Offline 100% | SQLite com fila de sync prioritaria |
| Latencia zero ESC/POS | Impressao < 1s, gaveta por serial |
| Banco local veloz | Crediario instantaneo, busca < 50ms |
| Atalhos de teclado globais | F1-F12 + ALT/CTRL em toda operacao |
| Notificacoes nativas Windows | Toast nativo para alertas criticos |
| Memoria controlada | Processo unico < 200MB RAM |


---

## PARTE 2 — MATRIZ COMPLETA DE FEATURES (12 Features, 5 Sistemas)

| # | Feature | Origem | Prioridade |
|---|---|---|---|
| F01 | Crediario com Toggle por Cliente + Limite Individual | Apex Comercio | P0 CRITICO |
| F02 | 7 Formas de Pagamento em Grid Visual | Apex Comercio | P0 CRITICO |
| F03 | Controle de IMEI por Toggle no Produto + Rastreio | Apex + iTech | P0 CRITICO |
| F04 | PDV Split-View (2/3 + 1/3) com Cadastro Inline | Apex Comercio | P1 ALTO |
| F05 | Calculadora de Margem + Comissao por Produto | Apex Comercio | P1 ALTO |
| F06 | Controles Granulares de Estoque por Produto | Apex Comercio | P1 ALTO |
| F07 | Chips de Garantia Rapida (1 clique) | A2 PDV Web | P1 ALTO |
| F08 | WhatsApp Direto + Modelos de Mensagem | A2 PDV Web + Apex | P1 ALTO |
| F09 | Painel de Acoes Rapidas Sidebar Configuravel | iTech Single | P1 ALTO |
| F10 | Busca Universal Inteligente Ctrl+K | iTech Single | P2 MEDIO |
| F11 | Dashboard Financeiro Previsao vs Real | Inforos | P2 MEDIO |
| F12 | Tags de Status Visual para OS | MAPOS + A2 PDV | P2 MEDIO |

---

## PARTE 3 — EPICOS E HISTORIAS DE USUARIO (10 Epicos)

### [EP-01] Modulo de Crediario Nativo
**Fonte:** Apex Comercio (toggle + limite individual confirmados em screenshot)

**User Story:** Como atendente de balcao, eu quero habilitar crediario para um cliente especifico com limite individual e ter a opcao de crediario disponivel automaticamente no PDV para que eu formalize o fiado sem planilha paralela.

| # | Criterio de Aceite | Tipo |
|---|---|---|
| CA-01 | Toggle "Permitir crediario" no formulario de cliente exibe campo "Limite de credito (R$)" ao ser ativado | Funcional |
| CA-02 | Forma "Crediario" so aparece no PDV quando o cliente selecionado tem a flag ativa | Funcional |
| CA-03 | Sistema bloqueia finalizacao se valor > saldo disponivel, exibindo mensagem com saldo atual | Validacao |
| CA-04 | Venda via crediario gera lancamento automatico em Contas a Receber com cliente, valor e vencimento | Integracao |
| CA-05 | Tela Contas a Receber: cliente, valor original, valor pago, saldo devedor, vencimento, status | Funcional |
| CA-06 | 100% das operacoes de crediario funcionam offline — saldo, bloqueio e registro sem internet | Nao Funcional |
| CA-07 | Configuracoes globais: prazo padrao, limite maximo, juros por atraso, bloquear inadimplente | Configuracao |
| CA-08 | Fechamento de caixa exibe total de vendas por crediario como linha separada | Relatorio |

---

### [EP-02] 7 Formas de Pagamento em Grid Visual
**Fonte:** Apex Comercio (confirmado em screenshot: Dinheiro/Pix/Debito/Credito/Cheque/Conta/Crediario)

**User Story:** Como operador de caixa, eu quero ver todas as formas de pagamento em botoes visuais grandes para fechar qualquer venda em 1 clique sem buscar em menus.

| # | Criterio de Aceite | Tipo |
|---|---|---|
| CA-01 | Grid de botoes com icone + label: Dinheiro, Pix, Cartao Debito, Cartao Credito, Cheque, Conta, Crediario | UI/Funcional |
| CA-02 | Para Cheque: solicitar numero e data de compensacao; registrar em Contas a Receber | Funcional |
| CA-03 | Para Conta (promissoria): gerar lancamento em Contas a Receber sem exigir cliente cadastrado | Funcional |
| CA-04 | Para Credito: selecionar parcelas 1-12x, exibir valor por parcela e simular taxa da maquininha | Funcional |
| CA-05 | Suporte a pagamento misto: soma dos pagamentos = total da venda (validacao em tempo real) | Validacao |
| CA-06 | Formas ativaveis/desativaveis globalmente nas configuracoes | Configuracao |
| CA-07 | Atalhos: F1=Dinheiro, F2=Pix, F3=Debito, F4=Credito, F5=Cheque, F6=Conta, F7=Crediario | Acessibilidade |

---

### [EP-03] Controle de IMEI e Rastreio de Ciclo de Vida
**Fonte:** Apex Comercio (tab IMEI + 4 toggles confirmados) · iTech Single (IMEI no core)

**User Story:** Como lojista de eletronicos, eu quero ativar o controle de IMEI produto a produto e exigir o IMEI no ato da venda para que eu tenha rastreio completo do ciclo de vida de cada aparelho.

| # | Criterio de Aceite | Tipo |
|---|---|---|
| CA-01 | Toggle "Controlar IMEI/Serie" no produto — quando ativo, exige informe a cada saida | Funcional |
| CA-02 | No PDV, ao confirmar venda com produto IMEI-controlado, abre modal para insercao do IMEI | Funcional |
| CA-03 | Sistema rejeita IMEIs duplicados — alerta bloqueante com historico do IMEI | Validacao |
| CA-04 | Busca global retorna resultados ao digitar IMEI parcial ou completo | Funcional |
| CA-05 | Cupom/comprovante imprime o IMEI quando controlado | Impressao |
| CA-06 | Historico do IMEI: entrada no estoque, OS realizadas, data de venda, cliente final | Funcional |
| CA-07 | Entrada de IMEI por scanner USB (HID direto, sem digitar) | Integracao |

---

### [EP-04] PDV Split-View + Cadastro Rapido Inline
**Fonte:** Apex Comercio (layout 2/3 + 1/3 confirmado em screenshot real)

**User Story:** Como operador de caixa, eu quero ver o catalogo e o carrinho na mesma tela e cadastrar um novo produto sem sair da venda para nao perder o ritmo.

| # | Criterio de Aceite | Tipo |
|---|---|---|
| CA-01 | Layout split-view: painel esquerdo 2/3 para produtos, painel direito 1/3 fixo para carrinho | UI |
| CA-02 | Barra de busca no PDV: nome, codigo de barras e referencia simultaneamente | Funcional |
| CA-03 | Produto na lista exibe: nome, preco, estoque com indicador colorido verde/amarelo/vermelho | UI |
| CA-04 | Tag "Estoque insuficiente" no item do carrinho quando zerado e "Bloquear" = false | UI/Funcional |
| CA-05 | Botao "+ Cadastrar novo produto/cliente" inline — abre formulario sem sair da venda | Funcional |
| CA-06 | Tempo de resposta do checkout: < 10ms (processamento local, sem rede) | Performance |
| CA-07 | Identificacao do vendedor ativo no header da tela de venda | UI |

---

### [EP-05] Calculadora de Margem e Comissao por Produto
**Fonte:** Apex Comercio (botao "Calcular preco de venda" + campo comissao confirmados)

**User Story:** Como comprador e estoquista, eu quero calcular o preco de venda informando custo e margem desejada, e configurar a comissao por produto para que nunca venda abaixo do custo.

| # | Criterio de Aceite | Tipo |
|---|---|---|
| CA-01 | Botao "Calcular Preco de Venda" no cadastro de produto — abre painel inline | UI/Funcional |
| CA-02 | Painel: Custo (R$) + Margem (%) → calcula Preco de venda automaticamente + botao "Usar este preco" | Funcional |
| CA-03 | Calculo instantaneo < 50ms, 100% local, sem API | Performance |
| CA-04 | Campo "Comissao (%)" por produto — sobrepoe a comissao global quando preenchido | Configuracao |
| CA-05 | Alerta visual (icone vermelho) quando preco de venda < custo, no cadastro e no PDV | Validacao |
| CA-06 | Relatorio de comissoes: vendedor, produto, valor da venda, comissao %, comissao R$ | Relatorio |

---

### [EP-06] Controles Granulares de Estoque por Produto
**Fonte:** Apex Comercio (4 toggles independentes por produto confirmados em screenshot)

**User Story:** Como gerente, eu quero configurar individualmente por produto se permite vender sem estoque ou fracionado para que o sistema sirva para qualquer tipo de produto sem travar o fluxo.

| # | Criterio de Aceite | Tipo |
|---|---|---|
| CA-01 | Toggles independentes por produto: Controlar estoque, Bloquear sem estoque, Permite vender fracionado | Configuracao |
| CA-02 | Bloquear desativado: produto entra no carrinho com saldo zero, exibe tag "Estoque insuficiente" | UI/Funcional |
| CA-03 | Bloquear ativado: produto bloqueado no PDV com tooltip "Produto sem estoque" | Validacao |
| CA-04 | Para fracionados: campo de quantidade aceita decimais (ex: 1,5 kg), unidade configuravel | Funcional |
| CA-05 | Indicador de estoque na lista do PDV: verde >= minimo, amarelo abaixo do minimo, vermelho zerado | UI |
| CA-06 | Alerta de estoque minimo via notificacao Toast nativa do Windows | Nao Funcional |

---

### [EP-07] Chips de Garantia + WhatsApp + Modelos de Mensagem
**Fonte:** A2 PDV Web (chips) · Apex Comercio ("Modelos de mensagens" nas configuracoes)

**User Story:** Como atendente de balcao, eu quero selecionar a garantia com 1 clique e notificar o cliente no WhatsApp com modelo pronto para eliminar erros e agilizar o pos-venda.

| # | Criterio de Aceite | Tipo |
|---|---|---|
| CA-01 | Chips de garantia: 7 dias, 30 dias, 90 dias, 6 meses, 1 ano, Sem Garantia — na venda e na OS | Funcional |
| CA-02 | Clicar no chip preenche "Data de vencimento da garantia" automaticamente | Funcional |
| CA-03 | Chips respondem a atalhos ALT+1 a ALT+6 para operar sem mouse | Acessibilidade |
| CA-04 | Data de garantia impressa no cupom e no comprovante de OS | Impressao |
| CA-05 | Botao "Enviar WhatsApp" no cliente e na OS abre wa.me/ com numero + modelo pre-preenchido | Funcional |
| CA-06 | Modulo de Modelos de Mensagem: criar, editar, atribuir por evento | Configuracao |
| CA-07 | Periodo padrao de garantia configuravel por categoria de produto | Configuracao |

---

### [EP-08] Painel de Acoes Rapidas (Sidebar Configuravel)
**Fonte:** iTech Single

**User Story:** Como operador de caixa, eu quero um painel de Acoes Rapidas sempre visivel com Sangria, Reforco e Consultar Preco para nao navegar por menus durante o atendimento.

| # | Criterio de Aceite | Tipo |
|---|---|---|
| CA-01 | Painel flutuante ou fixo lateralmente, sempre visivel em qualquer tela | UX |
| CA-02 | Cada botao: icone + legenda curta (maximo 2 palavras), sem ambiguidade | UX |
| CA-03 | Atalho de teclado editavel por botao: Alt+S = Sangria, Alt+R = Reforco, Alt+P = Preco | Funcional |
| CA-04 | Painel configuravel por perfil de usuario — operador ve acoes diferentes do gerente | Configuracao |
| CA-05 | Suporte a drag-and-drop para reordenar acoes | UX |
| CA-06 | Configuracao persistida no perfil local apos reinicio | Persistencia |

---

### [EP-09] Busca Universal Inteligente (Ctrl+K)
**Fonte:** iTech Single

**User Story:** Como administrador, eu quero digitar em uma barra de busca unica e ser levado diretamente a qualquer tela, produto ou cliente sem usar o menu principal.

| # | Criterio de Aceite | Tipo |
|---|---|---|
| CA-01 | Busca varre: produtos, clientes e funcoes/telas do sistema em uma entrada unica | Funcional |
| CA-02 | Resultados aparecem conforme o usuario digita (search-as-you-type), sem Enter | UX |
| CA-03 | Tempo de resposta < 50ms (indexacao local SQLite) | Performance |
| CA-04 | Ativado por atalho global Ctrl+K em qualquer tela | Acessibilidade |
| CA-05 | Resultados categorizados: Produtos / Clientes / Funcoes com icones distintos | UX |
| CA-06 | Suporta busca por codigo de barras, nome parcial e IMEI | Funcional |

---

### [EP-10] Tags de Status OS + Dashboard Financeiro
**Fontes:** MAPOS (OS) · Inforos (dashboard) · A2 PDV (tags visuais)

**User Story:** Como gerente, eu quero ver em uma tela o status visual de cada OS na fila e um grafico de receita prevista vs realizada para tomar decisoes sem abrir relatorios.

| # | Criterio de Aceite | Tipo |
|---|---|---|
| CA-01 | Cada OS exibe chip colorido: Urgente (vermelho), VIP (roxo), Aguardando Peca (amarelo), Pronto (verde) | UI |
| CA-02 | OS com prazo vencido destaca automaticamente em vermelho | Validacao |
| CA-03 | Dashboard com cards KPI: vendas do dia, ticket medio, OS em aberto, saldo do caixa | UI |
| CA-04 | Grafico Previsao vs Real do mes, atualizado a cada nova venda (local, sem API) | Funcional |
| CA-05 | Dashboard carrega em < 500ms mesmo com 5+ anos de dados | Performance |
| CA-06 | Botao "Enviar WhatsApp" visivel na lista de OS com template pre-selecionado | Funcional |


---

## PARTE 4 — SCHEMA COMPLETO DO BANCO SQLite

`sql
-- CLIENTES
CREATE TABLE clientes (
    id                INTEGER PRIMARY KEY AUTOINCREMENT,
    nome              TEXT NOT NULL,
    cpf_cnpj          TEXT UNIQUE,
    whatsapp          TEXT,
    telefone          TEXT,
    email             TEXT,
    eh_empresa        BOOLEAN DEFAULT 0,
    permite_crediario BOOLEAN DEFAULT 0,
    limite_credito    REAL DEFAULT 0.00,
    saldo_devedor     REAL DEFAULT 0.00,
    ativo             BOOLEAN DEFAULT 1,
    criado_em         DATETIME DEFAULT CURRENT_TIMESTAMP,
    sincronizado      BOOLEAN DEFAULT 0
);

-- PRODUTOS
CREATE TABLE produtos (
    id                   INTEGER PRIMARY KEY AUTOINCREMENT,
    nome                 TEXT NOT NULL,
    codigo_barras        TEXT,
    referencia           TEXT,
    categoria_id         INTEGER,
    preco_custo          REAL DEFAULT 0.00,
    preco_venda          REAL NOT NULL,
    comissao_pct         REAL DEFAULT 0.00,
    garantia_dias_padrao INTEGER DEFAULT 0,
    controlar_estoque    BOOLEAN DEFAULT 1,
    controlar_imei       BOOLEAN DEFAULT 0,
    bloquear_sem_estoque BOOLEAN DEFAULT 1,
    permite_fracionado   BOOLEAN DEFAULT 0,
    estoque_atual        REAL DEFAULT 0.00,
    estoque_minimo       REAL DEFAULT 0.00,
    validade             DATE,
    ativo                BOOLEAN DEFAULT 1,
    criado_em            DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- IMEI / NUMERO DE SERIE
CREATE TABLE imeis (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    produto_id INTEGER REFERENCES produtos(id),
    numero     TEXT NOT NULL UNIQUE,
    status     TEXT DEFAULT 'em_estoque',
    venda_id   INTEGER,
    os_id      INTEGER,
    entrada_em DATETIME DEFAULT CURRENT_TIMESTAMP,
    saida_em   DATETIME
);

-- VENDAS
CREATE TABLE vendas (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    cliente_id      INTEGER REFERENCES clientes(id),
    vendedor_id     INTEGER,
    total           REAL NOT NULL,
    desconto        REAL DEFAULT 0.00,
    total_liquido   REAL NOT NULL,
    status          TEXT DEFAULT 'finalizada',
    caixa_id        INTEGER,
    criada_em       DATETIME DEFAULT CURRENT_TIMESTAMP,
    sincronizada    BOOLEAN DEFAULT 0
);

-- ITENS DA VENDA
CREATE TABLE venda_itens (
    id                  INTEGER PRIMARY KEY AUTOINCREMENT,
    venda_id            INTEGER REFERENCES vendas(id),
    produto_id          INTEGER REFERENCES produtos(id),
    imei_id             INTEGER REFERENCES imeis(id),
    quantidade          REAL NOT NULL,
    preco_unit          REAL NOT NULL,
    preco_custo         REAL DEFAULT 0.00,
    desconto            REAL DEFAULT 0.00,
    garantia_vencimento DATE,
    comissao            REAL DEFAULT 0.00
);

-- PAGAMENTOS MULTI-FORMA
CREATE TABLE venda_pagamentos (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    venda_id      INTEGER REFERENCES vendas(id),
    forma         TEXT NOT NULL,
    valor         REAL NOT NULL,
    parcelas      INTEGER DEFAULT 1,
    taxa_pct      REAL DEFAULT 0.00,
    cheque_numero TEXT,
    cheque_data   DATE,
    vencimento    DATE
);

-- CONTAS A RECEBER
CREATE TABLE contas_receber (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    cliente_id     INTEGER REFERENCES clientes(id),
    venda_id       INTEGER REFERENCES vendas(id),
    descricao      TEXT,
    valor_original REAL NOT NULL,
    valor_pago     REAL DEFAULT 0.00,
    saldo          REAL,
    vencimento     DATE,
    status         TEXT DEFAULT 'em_aberto',
    criada_em      DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- ORDENS DE SERVICO
CREATE TABLE ordens_servico (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    cliente_id       INTEGER REFERENCES clientes(id),
    tecnico_id       INTEGER,
    imei_id          INTEGER REFERENCES imeis(id),
    status           TEXT DEFAULT 'em_analise',
    prioridade       TEXT DEFAULT 'normal',
    descricao        TEXT NOT NULL,
    diagnostico      TEXT,
    valor_servico    REAL DEFAULT 0.00,
    garantia_dias    INTEGER DEFAULT 90,
    previsao_entrega DATE,
    criada_em        DATETIME DEFAULT CURRENT_TIMESTAMP,
    sincronizada     BOOLEAN DEFAULT 0
);

-- MODELOS DE MENSAGEM
CREATE TABLE modelos_mensagem (
    id       INTEGER PRIMARY KEY AUTOINCREMENT,
    nome     TEXT NOT NULL,
    evento   TEXT,
    template TEXT NOT NULL,
    ativo    BOOLEAN DEFAULT 1
);

-- TRIGGERS
CREATE TRIGGER atualiza_saldo_devedor_insert
AFTER INSERT ON contas_receber
BEGIN
    UPDATE clientes SET saldo_devedor = (
        SELECT COALESCE(SUM(saldo), 0) FROM contas_receber
        WHERE cliente_id = NEW.cliente_id AND status != 'pago'
    ) WHERE id = NEW.cliente_id;
END;

CREATE TRIGGER atualiza_saldo_devedor_update
AFTER UPDATE ON contas_receber
BEGIN
    UPDATE clientes SET saldo_devedor = (
        SELECT COALESCE(SUM(saldo), 0) FROM contas_receber
        WHERE cliente_id = NEW.cliente_id AND status != 'pago'
    ) WHERE id = NEW.cliente_id;
END;

-- INDICES PARA PERFORMANCE < 50ms
CREATE INDEX idx_prod_nome   ON produtos(nome);
CREATE INDEX idx_prod_barras ON produtos(codigo_barras);
CREATE INDEX idx_imei_numero ON imeis(numero);
CREATE INDEX idx_cli_nome    ON clientes(nome);
CREATE INDEX idx_cli_cpf     ON clientes(cpf_cnpj);
CREATE INDEX idx_cr_cliente  ON contas_receber(cliente_id, status, vencimento);
CREATE INDEX idx_vendas_data ON vendas(criada_em, status);
CREATE INDEX idx_os_status   ON ordens_servico(status, prioridade, previsao_entrega);

-- CONFIGURACOES GLOBAIS
CREATE TABLE configuracoes (chave TEXT PRIMARY KEY, valor TEXT);
INSERT INTO configuracoes VALUES ('crediario_prazo_padrao_dias',     '30');
INSERT INTO configuracoes VALUES ('crediario_limite_global_max',     '5000.00');
INSERT INTO configuracoes VALUES ('crediario_juros_atraso_pct',      '2.00');
INSERT INTO configuracoes VALUES ('crediario_bloquear_inadimplente', 'true');
INSERT INTO configuracoes VALUES ('comissao_global_pct',             '3.00');
INSERT INTO configuracoes VALUES ('garantia_padrao_dias',            '90');
INSERT INTO configuracoes VALUES ('alerta_estoque_minimo',           'true');
INSERT INTO configuracoes VALUES ('impressora_escpos_porta',         'USB001');
`

---

## PARTE 5 — REQUISITOS NAO FUNCIONAIS

### 5.1 Design Clean (Nivel Apex + iTech Single)
- Paleta SaaS moderna: fundo #FFFFFF / #F5F5F5, primary verde (#00C853) ou azul (#1976D2)
- Tipografia: Inter, Segoe UI Variable ou Roboto — sem fontes do sistema Windows antigas
- Botoes grandes e espaçados — touch-friendly para tablets de balcao
- Progressive disclosure: campos opcionais colapsados (inspirado no Apex Comercio)
- Card-based UI para dashboards — sem tabelas brutas como primeira tela
- ZERO gradientes 3D, ZERO barras de titulo coloridas, ZERO icones pixelados

### 5.2 Performance e Memoria
- RAM: < 200MB em operacao contínua de 12h+ (sem memory leaks)
- Hardware minimo: 4GB RAM, processadores a partir de 2018
- Busca no PDV e global: < 50ms
- Calculo financeiro (taxa, margem, crediario): < 10ms
- Relatorios com 5+ anos de dados: < 500ms
- Impressao ESC/POS: < 1 segundo apos confirmacao

### 5.3 Resiliencia Offline Total
- 100% das funcoes de venda, OS, crediario e busca sem internet
- Status permanente no rodape: Sincronizado | Offline X pendentes
- Fila de sync: vendas > OS > estoque > clientes > relatorios

### 5.4 Perifericos Nativos
- Impressora ESC/POS via USB/Serial sem driver terceiros
- Scanner de codigo de barras/IMEI via USB HID plug-and-play
- Gaveta de dinheiro via porta serial/kick-out ESC/POS
- WhatsApp via protocolo wa.me/ no navegador padrao do Windows
- Notificacoes Toast nativas do Windows

### 5.5 Atalhos de Teclado Universais
- Todos os fluxos criticos: F1-F12 + ALT + CTRL
- 100% operavel sem mouse nas funcoes de venda e OS
- Tabela de atalhos via F1 em qualquer tela do sistema
- Atalhos customizaveis por perfil de usuario

---

## PARTE 6 — ROADMAP MASTER (6 SPRINTS, ~92 DIAS)

| Sprint | Tema | Dias | Prioridade | Entrega |
|---|---|---|---|---|
| Sprint 1 | Crediario + 7 Formas de Pagamento | 17 | P0 CRITICO | Semana 1-3 |
| Sprint 2 | IMEI + Controles Granulares de Estoque | 12 | P0 CRITICO | Semana 4-6 |
| Sprint 3 | PDV Split-View + Calculadora de Margem + Design | 18 | P1 ALTO | Semana 7-9 |
| Sprint 4 | Painel Atalhos + Busca Universal Ctrl+K | 15 | P1 ALTO | Semana 10-12 |
| Sprint 5 | OS, WhatsApp, Garantia, Tags de Status | 14 | P2 MEDIO | Semana 13-15 |
| Sprint 6 | Dashboard Financeiro + Relatorios + QA Final | 16 | P2 MEDIO | Semana 16-18 |
| **TOTAL** | **6 Sprints** | **92 dias** | | **~4,5 meses** |

### Sprint 1 — Fundacao Financeira (17 dias)
| Tarefa | Esforco |
|---|---|
| Schema completo SQLite (tabelas + triggers + indices) | 2 dias |
| Toggle crediario + limite no cadastro de cliente | 1 dia |
| Calculo saldo devedor em tempo real via trigger | 2 dias |
| Integracao crediario no PDV (verificacao + bloqueio) | 2 dias |
| Tela Contas a Receber com filtros e baixa manual | 3 dias |
| Grid 7 formas de pagamento com ativar/desativar | 2 dias |
| Suporte pagamento misto (split) | 2 dias |
| Cheque (numero + data) e Conta (promissoria) | 1 dia |
| QA — crediario offline, pagamento misto | 2 dias |

### Sprint 2 — IMEI + Estoque Inteligente (12 dias)
| Tarefa | Esforco |
|---|---|
| Tab IMEI + toggle "Controlar IMEI" no produto | 2 dias |
| Modal de IMEI no PDV ao finalizar venda | 1 dia |
| Validacao de IMEI duplicado com historico | 2 dias |
| Leitura de IMEI por scanner USB HID | 1 dia |
| Impressao de IMEI no cupom/recibo | 1 dia |
| Toggles por produto: Bloquear sem estoque + Fracionado | 1 dia |
| Tag "Estoque insuficiente" no carrinho do PDV | 1 dia |
| Indicadores coloridos na lista de produtos | 1 dia |
| QA — IMEI duplicado, venda fracionada | 2 dias |

### Sprint 3 — PDV Moderno + Margem (18 dias)
| Tarefa | Esforco |
|---|---|
| Redesign layout split-view 2/3 + 1/3 | 4 dias |
| Barra de busca PDV: nome + codigo + referencia | 2 dias |
| Identificacao vendedor no header | 1 dia |
| "+ Cadastrar novo" produto/cliente inline | 2 dias |
| Botao "Calcular Preco de Venda" + painel de margem | 2 dias |
| Campo Comissao por produto | 1 dia |
| Alerta preco < custo (icone vermelho) | 1 dia |
| Design Clean: paleta + tipografia + cards | 3 dias |
| QA — UX, checkout < 10ms, busca < 50ms | 2 dias |

### Sprint 4 — UX Premium (15 dias)
| Tarefa | Esforco |
|---|---|
| Painel Acoes Rapidas sidebar configuravel por perfil | 4 dias |
| Atalhos de teclado editaveis por botao | 2 dias |
| Drag-and-drop para reordenar acoes | 1 dia |
| Busca Universal Ctrl+K (3 queries paralelas) | 4 dias |
| Categorizacao visual na busca | 1 dia |
| Tabela de atalhos F1 em qualquer tela | 1 dia |
| QA — atalhos, busca < 50ms, 12h < 200MB RAM | 2 dias |

### Sprint 5 — OS, WhatsApp, Mensagens (14 dias)
| Tarefa | Esforco |
|---|---|
| Chips de garantia rapida + atalhos ALT+1 a ALT+6 | 2 dias |
| WhatsApp via wa.me/ no cliente e na OS | 1 dia |
| Modelos de Mensagem por evento (venda/OS/crediario/garantia) | 3 dias |
| Tags de status visual na OS | 2 dias |
| Destaque automatico OS com prazo vencido | 1 dia |
| WhatsApp direto na lista de OS com template | 1 dia |
| QA — OS completo, WhatsApp, garantia | 4 dias |

### Sprint 6 — Dashboard + Relatorios + QA Final (16 dias)
| Tarefa | Esforco |
|---|---|
| Dashboard com 4 KPIs em cards | 3 dias |
| Grafico Previsao vs Real do mes | 3 dias |
| Relatorio Comissao por Vendedor | 2 dias |
| Relatorio Contas a Receber | 2 dias |
| Relatorio Giro de IMEI | 2 dias |
| Fechamento de caixa por forma de pagamento | 2 dias |
| QA final: stress 12h, memoria < 200MB, offline completo | 2 dias |

---

## APENDICE — EVIDENCIAS E FONTES

### Sistemas com login real:
- Inforos: anderson.santos.jj@gmail.com — dashboard, OS, relatorios
- MAPOS Modificado: a2techloja1@gmail.com — OS, venda de balcao
- A2 PDV Web: admin@a2pdv.com — chips garantia, simulador taxa, tags OS
- Apex Comercio: anderson.santos.jj@gmail.com — TODOS os modulos + screenshots

### Screenshots confirmados do Apex Comercio:
- SCREENSHOT 1: Cadastro cliente — toggle "Permitir crediario" + limite
- SCREENSHOT 2: Cadastro produto — 4 toggles granulares + tab IMEI + "Calcular preco"
- SCREENSHOT 3: PDV pagamento — grid 7 formas confirmado
- SCREENSHOT 4: PDV venda — split-view + "Estoque insuficiente" + "+ Cadastrar novo"
- SCREENSHOT 5: Configuracoes — Crediario / Comissao / Modelos / Creditos I.A. / Integracoes

### Gravacoes das sessoes:
- inforos_pdv_analysis.webp
- mapos_pdv_analysis.webp
- a2pdv_analysis.webp
- apex_comercio_deep_analysis.webp

---

*A2 AGENT | Staff Engineer + PM Senior | Abril 2026*
*DOCUMENTO MASTER — Substitui PRD V1.1 e PRD-Benchmarking-Apex.md*
*Proximo passo sugerido: iniciar Sprint 1 — Fundacao Financeira*
