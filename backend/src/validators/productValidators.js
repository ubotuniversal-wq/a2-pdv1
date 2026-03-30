import Joi from 'joi';

export const createProductSchema = Joi.object({
  produto: Joi.string().min(2).max(200).required().messages({
    'string.empty': 'Nome do produto é obrigatório',
    'string.min': 'Nome deve ter no mínimo 2 caracteres',
    'string.max': 'Nome deve ter no máximo 200 caracteres',
    'any.required': 'Nome do produto é obrigatório'
  }),
  descricao: Joi.string().max(1000).allow(null, ''),
  categoria_id: Joi.number().integer().positive().allow(null),
  quantidade: Joi.number().integer().min(0).required().messages({
    'number.base': 'Quantidade deve ser um número',
    'number.integer': 'Quantidade deve ser um número inteiro',
    'number.min': 'Quantidade não pode ser negativa',
    'any.required': 'Quantidade é obrigatória'
  }),
  preco_unitario: Joi.number().positive().required().messages({
    'number.base': 'Preço de custo deve ser um número',
    'number.positive': 'Preço de custo deve ser maior que zero',
    'any.required': 'Preço de custo é obrigatório'
  }),
  preco_venda: Joi.number().min(0).allow(null),
  codigo_barras: Joi.string().max(50).allow(null, ''),
  imei: Joi.string().max(30).allow(null, ''),
  cor: Joi.string().max(50).allow(null, ''),
  armazenamento: Joi.string().max(30).allow(null, ''),
  tipo: Joi.string().valid('produto', 'peca').default('produto'),
  estoque_minimo: Joi.number().integer().min(0).default(5),
  marca: Joi.string().max(100).allow(null, ''),
  compatibilidade: Joi.string().max(500).allow(null, ''),
  imagem_url: Joi.string().max(500).allow(null, '')
});

export const updateProductSchema = Joi.object({
  produto: Joi.string().min(2).max(200),
  descricao: Joi.string().max(1000).allow(null, ''),
  categoria_id: Joi.number().integer().positive().allow(null),
  quantidade: Joi.number().integer().min(0),
  preco_unitario: Joi.number().positive(),
  preco_venda: Joi.number().min(0).allow(null),
  codigo_barras: Joi.string().max(50).allow(null, ''),
  imei: Joi.string().max(30).allow(null, ''),
  cor: Joi.string().max(50).allow(null, ''),
  armazenamento: Joi.string().max(30).allow(null, ''),
  tipo: Joi.string().valid('produto', 'peca'),
  estoque_minimo: Joi.number().integer().min(0),
  marca: Joi.string().max(100).allow(null, ''),
  compatibilidade: Joi.string().max(500).allow(null, ''),
  imagem_url: Joi.string().max(500).allow(null, '')
});
