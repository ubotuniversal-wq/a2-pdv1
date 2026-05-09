import bcrypt from 'bcryptjs';

/**
 * Inicializa o schema completo de um banco de dados de tenant.
 * Chamado toda vez que um novo tenant é criado.
 * @param {import('better-sqlite3').Database} db
 */
export function initTenantSchema(db) {
  // Tabela interna de usuário (sempre terá id=1 = dono do tenant)
  db.exec(`
    CREATE TABLE IF NOT EXISTS usuarios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      senha TEXT NOT NULL,
      telefone TEXT,
      endereco TEXT,
      status_pagamento TEXT DEFAULT 'Pago',
      trial_ends_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Tabela de Clientes
  db.exec(`
    CREATE TABLE IF NOT EXISTS clientes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER NOT NULL DEFAULT 1,
      nome TEXT NOT NULL,
      email TEXT,
      telefone TEXT,
      cpf TEXT,
      endereco TEXT,
      cidade TEXT,
      estado TEXT,
      cep TEXT,
      data_nascimento TEXT,
      observacoes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
    )
  `);

  // Tabela de Funcionários
  db.exec(`
    CREATE TABLE IF NOT EXISTS funcionarios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER NOT NULL DEFAULT 1,
      nome TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      senha TEXT,
      funcao TEXT NOT NULL CHECK(funcao IN ('vendedor', 'estoque', 'suporte', 'gerente', 'admin')),
      permissoes TEXT DEFAULT '[]',
      ativo INTEGER DEFAULT 1,
      ultimo_acesso DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
    )
  `);

  // Tabela de Configurações da Loja
  db.exec(`
    CREATE TABLE IF NOT EXISTS configuracoes_loja (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER NOT NULL UNIQUE DEFAULT 1,
      nome_loja TEXT,
      logo_url TEXT,
      endereco TEXT,
      telefone TEXT,
      email_contato TEXT,
      cor_primaria TEXT DEFAULT '#0066cc',
      cor_secundaria TEXT DEFAULT '#004499',
      mensagem_recibo TEXT,
      cnpj TEXT,
      inscricao_estadual TEXT,
      horario_funcionamento TEXT,
      redes_sociais TEXT,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
    )
  `);

  // Tabela de Categorias
  db.exec(`
    CREATE TABLE IF NOT EXISTS categorias (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      descricao TEXT,
      categoria_pai_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (categoria_pai_id) REFERENCES categorias(id) ON DELETE SET NULL
    )
  `);

  // Tabela de Estoque
  db.exec(`
    CREATE TABLE IF NOT EXISTS estoque (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER NOT NULL DEFAULT 1,
      produto TEXT NOT NULL,
      descricao TEXT,
      categoria_id INTEGER,
      quantidade INTEGER NOT NULL DEFAULT 0,
      preco_unitario REAL NOT NULL,
      preco_venda REAL,
      codigo_barras TEXT,
      imagem_url TEXT,
      imei TEXT,
      cor TEXT,
      armazenamento TEXT,
      tipo TEXT DEFAULT 'produto',
      estoque_minimo INTEGER DEFAULT 5,
      marca TEXT,
      compatibilidade TEXT,
      na_vitrine INTEGER DEFAULT 0,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
      FOREIGN KEY (categoria_id) REFERENCES categorias(id) ON DELETE SET NULL
    )
  `);

  // Tabela de Aparelhos
  db.exec(`
    CREATE TABLE IF NOT EXISTS aparelhos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER NOT NULL DEFAULT 1,
      data_entrada TEXT,
      fornecedor_id INTEGER,
      tipo TEXT DEFAULT 'CELULAR',
      condicao TEXT DEFAULT 'SEMINOVO',
      marca TEXT,
      modelo TEXT,
      cor TEXT,
      ram TEXT,
      armazenamento TEXT,
      imei TEXT,
      numero_serie TEXT,
      saude_bateria INTEGER,
      reparado TEXT DEFAULT 'NAO',
      custo_reparo REAL DEFAULT 0,
      obs_condicoes TEXT,
      obs_reparos TEXT,
      preco_compra REAL NOT NULL DEFAULT 0,
      preco_venda REAL NOT NULL DEFAULT 0,
      imagem_url TEXT,
      na_vitrine INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
      FOREIGN KEY (fornecedor_id) REFERENCES fornecedores(id) ON DELETE SET NULL
    )
  `);

  // Tabela de Vendas
  db.exec(`
    CREATE TABLE IF NOT EXISTS vendas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER NOT NULL DEFAULT 1,
      cliente_id INTEGER,
      valor_total REAL NOT NULL,
      produtos TEXT NOT NULL,
      desconto REAL DEFAULT 0,
      forma_pagamento TEXT,
      forma_pagamento_id INTEGER,
      maquininha_id INTEGER,
      parcelas INTEGER DEFAULT 1,
      taxa_aplicada REAL DEFAULT 0,
      valor_liquido REAL,
      funcionario_id INTEGER,
      observacoes TEXT,
      status TEXT DEFAULT 'concluida',
      data_venda DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
      FOREIGN KEY (cliente_id) REFERENCES clientes(id) ON DELETE SET NULL
    )
  `);

  // Tabela de Fornecedores
  db.exec(`
    CREATE TABLE IF NOT EXISTS fornecedores (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER NOT NULL DEFAULT 1,
      nome TEXT NOT NULL,
      cnpj TEXT,
      email TEXT,
      telefone TEXT,
      endereco TEXT,
      cidade TEXT,
      estado TEXT,
      cep TEXT,
      contato_nome TEXT,
      contato_telefone TEXT,
      observacoes TEXT,
      ativo INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
    )
  `);

  // Tabela de Maquininhas
  db.exec(`
    CREATE TABLE IF NOT EXISTS maquininhas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER NOT NULL DEFAULT 1,
      nome TEXT NOT NULL,
      taxa_debito REAL DEFAULT 0,
      taxa_credito_vista REAL DEFAULT 0,
      taxa_credito_2x REAL DEFAULT 0,
      taxa_credito_3x REAL DEFAULT 0,
      taxa_credito_4x REAL DEFAULT 0,
      taxa_credito_5x REAL DEFAULT 0,
      taxa_credito_6x REAL DEFAULT 0,
      taxa_credito_7x REAL DEFAULT 0,
      taxa_credito_8x REAL DEFAULT 0,
      taxa_credito_9x REAL DEFAULT 0,
      taxa_credito_10x REAL DEFAULT 0,
      taxa_credito_11x REAL DEFAULT 0,
      taxa_credito_12x REAL DEFAULT 0,
      ativo INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
    )
  `);

  // Tabela de Formas de Pagamento
  db.exec(`
    CREATE TABLE IF NOT EXISTS formas_pagamento (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER NOT NULL DEFAULT 1,
      nome TEXT NOT NULL,
      tipo TEXT NOT NULL CHECK(tipo IN ('dinheiro', 'pix', 'debito', 'credito', 'boleto', 'transferencia', 'outros')),
      ativo INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
    )
  `);

  // Tabela de Contas a Pagar
  db.exec(`
    CREATE TABLE IF NOT EXISTS contas_pagar (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER NOT NULL DEFAULT 1,
      fornecedor_id INTEGER,
      descricao TEXT NOT NULL,
      valor REAL NOT NULL,
      data_vencimento DATE NOT NULL,
      data_pagamento DATE,
      status TEXT DEFAULT 'pendente' CHECK(status IN ('pendente', 'pago', 'atrasado', 'cancelado')),
      categoria TEXT,
      forma_pagamento TEXT,
      observacoes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
      FOREIGN KEY (fornecedor_id) REFERENCES fornecedores(id) ON DELETE SET NULL
    )
  `);

  // Tabela de Ordens de Serviço
  db.exec(`
    CREATE TABLE IF NOT EXISTS ordens_servico (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER NOT NULL DEFAULT 1,
      cliente_id INTEGER,
      funcionario_id INTEGER,
      numero_os TEXT,
      equipamento TEXT NOT NULL,
      marca TEXT,
      modelo TEXT,
      numero_serie TEXT,
      cor TEXT,
      imei TEXT,
      imei2 TEXT,
      acessorios TEXT,
      defeito_relatado TEXT NOT NULL,
      laudo_tecnico TEXT,
      servico_realizado TEXT,
      pecas_utilizadas TEXT,
      valor_pecas REAL DEFAULT 0,
      valor_servico REAL DEFAULT 0,
      valor_total REAL DEFAULT 0,
      valor_pago REAL DEFAULT 0,
      desconto TEXT DEFAULT '{"tipo":"valor","valor":0}',
      forma_pagamento_id INTEGER,
      status TEXT DEFAULT 'aguardando' CHECK(status IN ('aguardando','em_analise','aprovado','em_andamento','concluido','entregue','cancelado')),
      prioridade TEXT DEFAULT 'normal' CHECK(prioridade IN ('baixa','normal','alta','urgente')),
      categoria TEXT,
      checklist TEXT,
      anotacoes_checkin TEXT,
      anotacoes_internas TEXT,
      validade_orcamento TEXT,
      tipo TEXT DEFAULT 'os',
      garantia_dias INTEGER DEFAULT 0,
      garantia_data TEXT,
      motivo_cancelamento TEXT,
      venda_id INTEGER,
      data_entrada DATETIME DEFAULT CURRENT_TIMESTAMP,
      data_previsao DATE,
      data_conclusao DATE,
      data_entrega DATE,
      observacoes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
      FOREIGN KEY (cliente_id) REFERENCES clientes(id) ON DELETE SET NULL,
      FOREIGN KEY (funcionario_id) REFERENCES funcionarios(id) ON DELETE SET NULL,
      FOREIGN KEY (forma_pagamento_id) REFERENCES formas_pagamento(id) ON DELETE SET NULL
    )
  `);

  // Tabela de Garantias
  db.exec(`
    CREATE TABLE IF NOT EXISTS garantias (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER NOT NULL DEFAULT 1,
      ordem_servico_id INTEGER,
      venda_id INTEGER,
      cliente_id INTEGER,
      tipo TEXT NOT NULL CHECK(tipo IN ('servico', 'produto')),
      descricao TEXT NOT NULL,
      dias_garantia INTEGER NOT NULL DEFAULT 90,
      data_inicio DATE NOT NULL,
      data_fim DATE NOT NULL,
      status TEXT DEFAULT 'ativa' CHECK(status IN ('ativa', 'expirada', 'utilizada', 'cancelada')),
      observacoes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
      FOREIGN KEY (ordem_servico_id) REFERENCES ordens_servico(id) ON DELETE SET NULL,
      FOREIGN KEY (venda_id) REFERENCES vendas(id) ON DELETE SET NULL,
      FOREIGN KEY (cliente_id) REFERENCES clientes(id) ON DELETE SET NULL
    )
  `);

  // Tabela de Serviços de OS
  db.exec(`
    CREATE TABLE IF NOT EXISTS os_servicos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ordem_servico_id INTEGER NOT NULL,
      nome TEXT NOT NULL,
      preco REAL NOT NULL DEFAULT 0,
      quantidade INTEGER NOT NULL DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (ordem_servico_id) REFERENCES ordens_servico(id) ON DELETE CASCADE
    )
  `);

  // Tabela de Peças de OS
  db.exec(`
    CREATE TABLE IF NOT EXISTS os_pecas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ordem_servico_id INTEGER NOT NULL,
      produto_id INTEGER,
      nome TEXT NOT NULL,
      preco REAL NOT NULL DEFAULT 0,
      quantidade INTEGER NOT NULL DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (ordem_servico_id) REFERENCES ordens_servico(id) ON DELETE CASCADE,
      FOREIGN KEY (produto_id) REFERENCES estoque(id) ON DELETE SET NULL
    )
  `);

  // Tabela de Contas a Receber
  db.exec(`
    CREATE TABLE IF NOT EXISTS contas_receber (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER NOT NULL DEFAULT 1,
      cliente_id INTEGER,
      descricao TEXT NOT NULL,
      valor REAL NOT NULL DEFAULT 0,
      data_vencimento TEXT,
      data_recebimento TEXT,
      status TEXT NOT NULL DEFAULT 'pendente' CHECK(status IN ('pendente','recebido','cancelado')),
      forma_pagamento TEXT,
      categoria TEXT DEFAULT 'Receita',
      origem TEXT,
      venda_id INTEGER,
      ordem_servico_id INTEGER,
      observacoes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
      FOREIGN KEY (cliente_id) REFERENCES clientes(id) ON DELETE SET NULL,
      FOREIGN KEY (venda_id) REFERENCES vendas(id) ON DELETE SET NULL,
      FOREIGN KEY (ordem_servico_id) REFERENCES ordens_servico(id) ON DELETE SET NULL
    )
  `);

  // Tabela de Fechamentos de Caixa
  db.exec(`
    CREATE TABLE IF NOT EXISTS fechamentos_caixa (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER NOT NULL DEFAULT 1,
      data TEXT NOT NULL,
      saldo_abertura REAL NOT NULL DEFAULT 0,
      saldo_fechamento REAL NOT NULL DEFAULT 0,
      saldo_esperado REAL NOT NULL DEFAULT 0,
      diferenca REAL NOT NULL DEFAULT 0,
      total_vendas REAL NOT NULL DEFAULT 0,
      qtd_vendas INTEGER NOT NULL DEFAULT 0,
      total_dinheiro REAL DEFAULT 0,
      total_pix REAL DEFAULT 0,
      total_cartao REAL DEFAULT 0,
      total_outros REAL DEFAULT 0,
      observacoes TEXT,
      status TEXT NOT NULL DEFAULT 'ok' CHECK(status IN ('ok','sobra','falta')),
      fechado_em DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
    )
  `);

  // Tabela de Pagamentos (interna da loja, para assinatura SaaS não é aqui)
  db.exec(`
    CREATE TABLE IF NOT EXISTS pagamentos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER NOT NULL DEFAULT 1,
      valor REAL NOT NULL,
      status TEXT DEFAULT 'Pendente' CHECK(status IN ('Pendente', 'Pago')),
      data_pagamento DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
    )
  `);

  // Tabelas do Programa de Fidelidade
  db.exec(`
    CREATE TABLE IF NOT EXISTS config_fidelidade (
      id                    INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id            INTEGER NOT NULL UNIQUE DEFAULT 1,
      ativo                 INTEGER DEFAULT 0,
      pontos_por_real       REAL DEFAULT 1,
      minimo_resgate        INTEGER DEFAULT 100,
      validade_pontos_dias  INTEGER DEFAULT 365,
      bonus_aniversario     INTEGER DEFAULT 200,
      updated_at            DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS premios_fidelidade (
      id                 INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id         INTEGER NOT NULL DEFAULT 1,
      nome               TEXT NOT NULL,
      descricao          TEXT,
      pontos_necessarios INTEGER NOT NULL,
      tipo               TEXT NOT NULL CHECK(tipo IN ('desconto_percentual','desconto_fixo','produto','servico')),
      valor_desconto     REAL,
      produto_id         INTEGER,
      ativo              INTEGER DEFAULT 1,
      created_at         DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
      FOREIGN KEY (produto_id) REFERENCES estoque(id) ON DELETE SET NULL
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS fidelidade_clientes (
      id                 INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id         INTEGER NOT NULL DEFAULT 1,
      cliente_id         INTEGER NOT NULL,
      pontos_acumulados  INTEGER DEFAULT 0,
      pontos_utilizados  INTEGER DEFAULT 0,
      nivel              TEXT DEFAULT 'bronze' CHECK(nivel IN ('bronze','prata','ouro','diamante')),
      updated_at         DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(usuario_id, cliente_id),
      FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
      FOREIGN KEY (cliente_id) REFERENCES clientes(id) ON DELETE CASCADE
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS historico_fidelidade (
      id                INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id        INTEGER NOT NULL DEFAULT 1,
      cliente_id        INTEGER NOT NULL,
      tipo              TEXT NOT NULL CHECK(tipo IN ('ganho','resgate','expiracao','ajuste')),
      pontos            INTEGER NOT NULL,
      descricao         TEXT,
      venda_id          INTEGER,
      ordem_servico_id  INTEGER,
      premio_id         INTEGER,
      created_at        DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
      FOREIGN KEY (cliente_id) REFERENCES clientes(id) ON DELETE CASCADE
    )
  `);

  // Criar índices para performance
  try {
    db.exec(`CREATE INDEX IF NOT EXISTS idx_clientes_usuario ON clientes(usuario_id)`);
    db.exec(`CREATE INDEX IF NOT EXISTS idx_vendas_usuario ON vendas(usuario_id)`);
    db.exec(`CREATE INDEX IF NOT EXISTS idx_vendas_data ON vendas(data_venda)`);
    db.exec(`CREATE INDEX IF NOT EXISTS idx_estoque_usuario ON estoque(usuario_id)`);
    db.exec(`CREATE INDEX IF NOT EXISTS idx_os_usuario ON ordens_servico(usuario_id)`);
    db.exec(`CREATE INDEX IF NOT EXISTS idx_os_status ON ordens_servico(status)`);
    db.exec(`CREATE INDEX IF NOT EXISTS idx_contas_receber_status ON contas_receber(status)`);
    db.exec(`CREATE INDEX IF NOT EXISTS idx_contas_pagar_status ON contas_pagar(status)`);
    db.exec(`CREATE INDEX IF NOT EXISTS idx_funcionarios_email ON funcionarios(email)`);
    db.exec(`CREATE INDEX IF NOT EXISTS idx_estoque_vitrine ON estoque(na_vitrine)`);
    db.exec(`CREATE INDEX IF NOT EXISTS idx_aparelhos_vitrine ON aparelhos(na_vitrine)`);
  } catch (e) {
    // Ignorar erros de índices já existentes
  }

  // Migrations: adicionar colunas que podem não existir em bancos antigos
  try { db.exec(`ALTER TABLE estoque ADD COLUMN na_vitrine INTEGER DEFAULT 0`); } catch (_) {}
  try { db.exec(`ALTER TABLE aparelhos ADD COLUMN na_vitrine INTEGER DEFAULT 0`); } catch (_) {}
  try { db.exec(`ALTER TABLE configuracoes_loja ADD COLUMN msg_whatsapp TEXT`); } catch (_) {}

  console.log('✅ Schema do tenant inicializado!');
}

// Compatibilidade: exportar um db "vazio" para não quebrar imports antigos
// Todas as rotas devem usar req.tenantDb em vez disto
import { openTenantDb } from './tenantManager.js';
export { openTenantDb };

// Export default vazio para compatibilidade durante migração (não usar em produção)
export default null;
