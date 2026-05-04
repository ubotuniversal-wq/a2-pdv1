import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import { checkTrialStatus } from '../middleware/checkTrialStatus.js';
import { validateRequest } from '../middleware/validateRequest.js';
import { createProductSchema, updateProductSchema } from '../validators/productValidators.js';

const router = express.Router();

router.post('/', authenticateToken, checkTrialStatus, validateRequest(createProductSchema), (req, res) => {
  try {
    const db = req.tenantDb;
    const uid = req.user.ownerId;
    const { produto, descricao, categoria_id, quantidade, preco_unitario, preco_venda,
            codigo_barras, imei, cor, armazenamento, tipo, estoque_minimo, marca, compatibilidade, imagem_url } = req.body;

    if (!produto || quantidade === undefined || !preco_unitario) {
      return res.status(400).json({ error: 'Produto, quantidade e preço unitário são obrigatórios' });
    }

    const result = db.prepare(`
      INSERT INTO estoque (usuario_id, produto, descricao, categoria_id, quantidade, preco_unitario, preco_venda,
        codigo_barras, imei, cor, armazenamento, tipo, estoque_minimo, marca, compatibilidade, imagem_url)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(uid, produto, descricao || null, categoria_id || null, quantidade, preco_unitario,
          preco_venda || preco_unitario, codigo_barras || null, imei || null, cor || null,
          armazenamento || null, tipo || 'produto', estoque_minimo ?? 5, marca || null,
          compatibilidade || null, imagem_url || null);

    res.status(201).json({ message: 'Produto adicionado ao estoque', produtoId: result.lastInsertRowid });
  } catch (e) {
    console.error('Erro ao adicionar produto:', e);
    res.status(500).json({ error: e.message || 'Erro ao adicionar produto' });
  }
});

router.get('/', authenticateToken, (req, res) => {
  try {
    const db = req.tenantDb;
    const uid = req.user.ownerId;
    const { search, categoria_id, tipo, page = 1, limit = 100 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    let q = `SELECT e.*, c.nome as categoria_nome FROM estoque e
             LEFT JOIN categorias c ON e.categoria_id = c.id WHERE e.usuario_id = ?`;
    const p = [uid];

    if (search) { q += ' AND (e.produto LIKE ? OR e.codigo_barras LIKE ?)'; const s = `%${search}%`; p.push(s, s); }
    if (categoria_id) { q += ' AND e.categoria_id = ?'; p.push(categoria_id); }
    if (tipo) { q += ' AND e.tipo = ?'; p.push(tipo); }

    q += ` ORDER BY e.produto LIMIT ? OFFSET ?`;
    p.push(parseInt(limit), offset);

    const produtos = db.prepare(q).all(...p);
    res.json({ produtos, pagination: { page: parseInt(page), limit: parseInt(limit), total: produtos.length } });
  } catch (e) {
    console.error('Erro ao listar estoque:', e);
    res.status(500).json({ error: 'Erro ao listar estoque' });
  }
});

router.get('/:id', authenticateToken, (req, res) => {
  try {
    const db = req.tenantDb;
    const uid = req.user.ownerId;
    const p = db.prepare('SELECT e.*, c.nome as categoria_nome FROM estoque e LEFT JOIN categorias c ON e.categoria_id = c.id WHERE e.id = ? AND e.usuario_id = ?').get(req.params.id, uid);
    if (!p) return res.status(404).json({ error: 'Produto não encontrado' });
    res.json(p);
  } catch (e) {
    res.status(500).json({ error: 'Erro ao buscar produto' });
  }
});

router.put('/:id', authenticateToken, validateRequest(updateProductSchema), (req, res) => {
  try {
    const db = req.tenantDb;
    const uid = req.user.ownerId;
    const prod = db.prepare('SELECT id FROM estoque WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!prod) return res.status(404).json({ error: 'Produto não encontrado' });

    const fields = ['produto','descricao','categoria_id','quantidade','preco_unitario','preco_venda',
                    'codigo_barras','imei','cor','armazenamento','tipo','estoque_minimo','marca','compatibilidade','imagem_url'];
    const updates = []; const vals = [];
    fields.forEach(f => { if (req.body[f] !== undefined) { updates.push(`${f} = ?`); vals.push(req.body[f]); }});
    if (updates.length === 0) return res.status(400).json({ error: 'Nenhum campo para atualizar' });

    updates.push('updated_at = CURRENT_TIMESTAMP');
    vals.push(req.params.id, uid);
    db.prepare(`UPDATE estoque SET ${updates.join(', ')} WHERE id = ? AND usuario_id = ?`).run(...vals);
    res.json({ message: 'Produto atualizado com sucesso' });
  } catch (e) {
    console.error('Erro ao atualizar produto:', e);
    res.status(500).json({ error: e.message || 'Erro ao atualizar produto' });
  }
});

router.patch('/:id/quantidade', authenticateToken, (req, res) => {
  try {
    const db = req.tenantDb;
    const uid = req.user.ownerId;
    const { operacao, valor } = req.body;

    if (!operacao || valor === undefined || isNaN(parseInt(valor))) {
      return res.status(400).json({ error: 'Operação e valor são obrigatórios' });
    }

    const produto = db.prepare('SELECT id, quantidade FROM estoque WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!produto) return res.status(404).json({ error: 'Produto não encontrado' });

    const qtdAtual = produto.quantidade || 0;
    const qtdValor = parseInt(valor);
    let novaQtd;

    if (operacao === 'entrada')      novaQtd = qtdAtual + qtdValor;
    else if (operacao === 'saida')   novaQtd = Math.max(0, qtdAtual - qtdValor);
    else if (operacao === 'ajuste')  novaQtd = Math.max(0, qtdValor);
    else return res.status(400).json({ error: 'Operação inválida. Use: entrada, saida ou ajuste' });

    db.prepare('UPDATE estoque SET quantidade = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND usuario_id = ?').run(novaQtd, req.params.id, uid);
    res.json({ message: 'Quantidade atualizada', quantidade_anterior: qtdAtual, quantidade_nova: novaQtd });
  } catch (e) {
    res.status(500).json({ error: 'Erro ao ajustar quantidade' });
  }
});

router.delete('/:id', authenticateToken, (req, res) => {
  try {
    const db = req.tenantDb;
    const uid = req.user.ownerId;
    const p = db.prepare('SELECT id FROM estoque WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!p) return res.status(404).json({ error: 'Produto não encontrado' });
    db.prepare('DELETE FROM estoque WHERE id = ? AND usuario_id = ?').run(req.params.id, uid);
    res.json({ message: 'Produto deletado com sucesso' });
  } catch (e) {
    res.status(500).json({ error: 'Erro ao deletar produto' });
  }
});

// ── Lookup de produto por código de barras ─────────────────────────
router.get('/barcode-lookup/:code', authenticateToken, async (req, res) => {
  const { code } = req.params;
  if (!code || code.length < 8) return res.status(400).json({ error: 'Código inválido' });

  let product = null;

  // ─── 1. Tenta Open Food Facts (100% grátis, sem token) ──────────
  try {
    const offRes = await fetch(
      `https://world.openfoodfacts.org/api/v3/product/${code}.json`,
      { headers: { 'User-Agent': 'A2PDV/1.0 (contact@a2pdv.com)' }, signal: AbortSignal.timeout(5000) }
    );
    if (offRes.ok) {
      const offData = await offRes.json();
      if (offData.status === 'success' && offData.product) {
        const p = offData.product;
        const nome = p.product_name_pt || p.product_name || p.abbreviated_product_name || null;
        if (nome) {
          product = {
            fonte: 'Open Food Facts',
            nome: nome.trim(),
            marca: p.brands?.split(',')[0]?.trim() || null,
            descricao: p.generic_name_pt || p.generic_name || null,
            imagem_url: p.image_front_url || p.image_url || null,
            codigo_barras: code,
          };
        }
      }
    }
  } catch (e) {
    console.warn('Open Food Facts timeout / erro:', e.message);
  }

  // ─── 2. Tenta Bluesoft Cosmos se tiver token configurado ─────────
  if (!product) {
    try {
      const masterDb = (await import('../config/masterDatabase.js')).default;
      const cosmosToken = masterDb.prepare(
        "SELECT valor FROM saas_config WHERE chave = 'cosmos_token'"
      ).get()?.valor;

      if (cosmosToken && cosmosToken.trim() !== '') {
        const cosmosRes = await fetch(
          `https://api.cosmos.bluesoft.com.br/gtins/${code}`,
          {
            headers: {
              'X-Cosmos-Token': cosmosToken,
              'Content-Type': 'application/json',
              'User-Agent': 'A2PDV-Cosmos-Client',
            },
            signal: AbortSignal.timeout(5000),
          }
        );
        if (cosmosRes.ok) {
          const cosmosData = await cosmosRes.json();
          if (cosmosData.description || cosmosData.gtin) {
            product = {
              fonte: 'Bluesoft Cosmos',
              nome: cosmosData.description?.trim() || cosmosData.comercial_unit?.type_package || null,
              marca: cosmosData.brand?.name || null,
              descricao: cosmosData.additional_description || null,
              imagem_url: cosmosData.thumbnail || null,
              codigo_barras: code,
            };
          }
        } else if (cosmosRes.status === 404) {
          // produto não encontrado no Cosmos, normal
        }
      }
    } catch (e) {
      console.warn('Cosmos lookup erro:', e.message);
    }
  }

  if (!product) {
    return res.status(404).json({ error: 'Produto não encontrado nas bases de dados', codigo_barras: code });
  }

  res.json(product);
});

// Toggle na vitrine
router.patch('/:id/vitrine', authenticateToken, (req, res) => {
  try {
    const db = req.tenantDb;
    const uid = req.user.ownerId;
    const produto = db.prepare('SELECT id, na_vitrine FROM estoque WHERE id = ? AND usuario_id = ?').get(req.params.id, uid);
    if (!produto) return res.status(404).json({ error: 'Produto não encontrado' });
    const novoValor = produto.na_vitrine ? 0 : 1;
    db.prepare('UPDATE estoque SET na_vitrine = ? WHERE id = ? AND usuario_id = ?').run(novoValor, req.params.id, uid);
    res.json({ na_vitrine: novoValor, message: novoValor ? 'Produto adicionado à vitrine' : 'Produto removido da vitrine' });
  } catch (e) {
    res.status(500).json({ error: 'Erro ao atualizar vitrine' });
  }
});

export default router;
