import PDFDocument from 'pdfkit';
import fs from 'fs';
import https from 'https';
import http from 'http';
import path from 'path';

// ── Helpers ──────────────────────────────────────────────────────────────────
const fmtMoney = (v) => `R$ ${Number(v || 0).toFixed(2).replace('.', ',')}`;
const fmtDate  = (d) => {
  if (!d) return '-';
  const dt = new Date(d);
  return dt.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });
};
const fmtDatetime = (d) => {
  if (!d) return '-';
  const dt = new Date(d);
  return dt.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', hour12: false });
};
const fmtCnpj = (v = '') => {
  const c = v.replace(/\D/g, '');
  return c.length === 14 ? c.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5') : v;
};
const fmtCpf = (v = '') => {
  const c = v.replace(/\D/g, '');
  return c.length === 11 ? c.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4') : v;
};
const fmtPhone = (v = '') => {
  const c = v.replace(/\D/g, '');
  if (c.length === 11) return c.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
  if (c.length === 10) return c.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3');
  return v;
};
const payLabel = (m = '') => {
  const map = {
    dinheiro: 'Dinheiro', pix: 'PIX', credito: 'Cartao Credito',
    debito: 'Cartao Debito', boleto: 'Boleto',
    transferencia: 'Transferencia', fiado: 'Fiado'
  };
  return map[m.toLowerCase()] || m;
};

// ── Fetch logo as buffer (HTTP/HTTPS, /uploads/ path, base64) ───────────────
const BACKEND_ROOT = process.cwd(); // pasta raiz do backend

function fetchLogoBuffer(logoUrl) {
  return new Promise((resolve) => {
    if (!logoUrl) return resolve(null);

    // base64 data URL
    if (logoUrl.startsWith('data:image')) {
      try {
        const base64 = logoUrl.split(',')[1];
        return resolve(Buffer.from(base64, 'base64'));
      } catch { return resolve(null); }
    }

    // /uploads/... — resolve relative to backend root
    if (logoUrl.startsWith('/uploads/') || logoUrl.startsWith('uploads/')) {
      const rel = logoUrl.startsWith('/') ? logoUrl.slice(1) : logoUrl;
      const abs = path.join(BACKEND_ROOT, rel);
      try {
        if (fs.existsSync(abs)) return resolve(fs.readFileSync(abs));
      } catch {}
      return resolve(null);
    }

    // Full local path
    if (!logoUrl.startsWith('http')) {
      try {
        const abs = path.resolve(logoUrl);
        if (fs.existsSync(abs)) return resolve(fs.readFileSync(abs));
      } catch {}
      return resolve(null);
    }

    // HTTP / HTTPS URL
    const client = logoUrl.startsWith('https') ? https : http;
    client.get(logoUrl, (res) => {
      if (res.statusCode !== 200) return resolve(null);
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => resolve(Buffer.concat(chunks)));
      res.on('error', () => resolve(null));
    }).on('error', () => resolve(null));
  });
}

// ── Layout constants ──────────────────────────────────────────────────────────
const PAGE_W  = 595.28;
const MARGIN  = 36;
const CONTENT = PAGE_W - MARGIN * 2;

// ── Color palette ─────────────────────────────────────────────────────────────
const C = {
  primary: '#0f172a',
  accent:  '#1d4ed8',
  light:   '#e2e8f0',
  muted:   '#64748b',
  white:   '#ffffff',
  rowAlt:  '#f8fafc',
  header:  '#1e3a5f',
};

// ── Main generator ─────────────────────────────────────────────────────────────
export async function generateReceipt(vendaId, db) {
  // ── Data ────────────────────────────────────────────────────────────────────
  const venda = db.prepare(`
    SELECT v.*,
           c.nome          AS cliente_nome,
           c.cpf           AS cliente_cpf,
           c.telefone      AS cliente_telefone,
           c.email         AS cliente_email,
           c.endereco      AS cliente_endereco,
           c.cidade        AS cliente_cidade,
           c.estado        AS cliente_estado,
           f.nome          AS vendedor_nome
    FROM vendas v
    LEFT JOIN clientes   c ON v.cliente_id    = c.id
    LEFT JOIN funcionarios f ON v.funcionario_id = f.id
    WHERE v.id = ?
  `).get(vendaId);

  if (!venda) throw new Error('Venda nao encontrada');

  const store = db.prepare(`
    SELECT * FROM configuracoes_loja WHERE usuario_id = ?
  `).get(venda.usuario_id) || {};

  let produtos;
  try { produtos = JSON.parse(venda.produtos || '[]'); }
  catch { produtos = []; }

  // Fetch logo buffer before creating PDF (async)
  const logoBuffer = await fetchLogoBuffer(store.logo_url || null);

  // ── PDF ──────────────────────────────────────────────────────────────────────
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: 'A4', margin: 0, info: { Title: `Venda #${vendaId}` } });
      const chunks = [];
      doc.on('data', c => chunks.push(c));
      doc.on('end',  ()  => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      let y = MARGIN;

      // ═════════════════════ HEADER ═══════════════════════════════════════════
      const HEADER_H = 110;
      doc.rect(MARGIN, y, CONTENT, HEADER_H).fillAndStroke(C.white, C.light);

      // ── Logo block (left 90px) ──────────────────────────────────────────────
      const LOGO_AREA_W = 82;
      if (logoBuffer) {
        try {
          doc.image(logoBuffer, MARGIN + 6, y + 6, { fit: [LOGO_AREA_W - 4, HEADER_H - 12] });
        } catch {
          drawLogoPlaceholder(doc, MARGIN, y, LOGO_AREA_W, HEADER_H, store.nome_loja || 'LOJA');
        }
      } else {
        drawLogoPlaceholder(doc, MARGIN, y, LOGO_AREA_W, HEADER_H, store.nome_loja || 'LOJA');
      }

      // ── Store info (middle) ─────────────────────────────────────────────────
      const INFO_X = MARGIN + LOGO_AREA_W + 8;
      const META_W  = 110;
      const INFO_W  = CONTENT - LOGO_AREA_W - 8 - META_W - 6;
      let iy = y + 10;

      doc.fillColor(C.primary).font('Helvetica-Bold').fontSize(14)
         .text(store.nome_loja || 'Minha Loja', INFO_X, iy, { width: INFO_W });
      iy += 18;

      if (store.cnpj) {
        doc.fillColor(C.muted).font('Helvetica').fontSize(8)
           .text(`CNPJ: ${fmtCnpj(store.cnpj)}`, INFO_X, iy, { width: INFO_W });
        iy += 11;
      }
      if (store.inscricao_estadual) {
        doc.fillColor(C.muted).font('Helvetica').fontSize(8)
           .text(`I.E.: ${store.inscricao_estadual}`, INFO_X, iy, { width: INFO_W });
        iy += 11;
      }
      if (store.endereco) {
        doc.fillColor(C.muted).font('Helvetica').fontSize(8)
           .text(`End.: ${store.endereco}`, INFO_X, iy, { width: INFO_W });
        iy += 11;
      }
      const contacts = [
        store.email_contato && `E-mail: ${store.email_contato}`,
        store.telefone      && `Fone: ${fmtPhone(store.telefone)}`,
      ].filter(Boolean).join('   ');
      if (contacts) {
        doc.fillColor(C.muted).font('Helvetica').fontSize(8)
           .text(contacts, INFO_X, iy, { width: INFO_W });
        iy += 11;
      }
      if (venda.vendedor_nome) {
        doc.fillColor(C.muted).font('Helvetica').fontSize(8)
           .text(`Vendedor: ${venda.vendedor_nome}`, INFO_X, iy, { width: INFO_W });
      }

      // ── Sale meta block (right) ─────────────────────────────────────────────
      const META_X = MARGIN + CONTENT - META_W;
      let my = y + 8;

      doc.rect(META_X, y + 4, META_W, HEADER_H - 8)
         .fillAndStroke('#f0f4ff', '#c7d2fe');

      doc.fillColor(C.accent).font('Helvetica-Bold').fontSize(11)
         .text(`#Venda: ${String(vendaId).padStart(3, '0')}`, META_X, my, { width: META_W, align: 'center' });
      my += 22;

      doc.fillColor(C.muted).font('Helvetica').fontSize(7.5)
         .text('Emissao:', META_X, my, { width: META_W, align: 'center' });
      my += 11;
      doc.fillColor(C.primary).font('Helvetica-Bold').fontSize(9)
         .text(fmtDate(venda.data_venda), META_X, my, { width: META_W, align: 'center' });
      my += 16;

      if (venda.garantia_data) {
        doc.fillColor(C.muted).font('Helvetica').fontSize(7.5)
           .text('Garantia ate:', META_X, my, { width: META_W, align: 'center' });
        my += 11;
        doc.fillColor(C.primary).font('Helvetica-Bold').fontSize(9)
           .text(fmtDate(venda.garantia_data), META_X, my, { width: META_W, align: 'center' });
      }

      y += HEADER_H + 8;

      // ═════════════════════ CLIENTE ═══════════════════════════════════════════
      const CL_H = 52;
      doc.rect(MARGIN, y, CONTENT, CL_H).fillAndStroke(C.white, C.light);

      doc.fillColor(C.primary).font('Helvetica-Bold').fontSize(9)
         .text('Cliente', MARGIN + 8, y + 6);
      doc.moveTo(MARGIN + 8, y + 17).lineTo(MARGIN + CONTENT - 8, y + 17)
         .strokeColor(C.light).lineWidth(0.5).stroke();

      const clNome  = venda.cliente_nome || 'Consumidor Final';
      const clCpf   = venda.cliente_cpf  ? fmtCpf(venda.cliente_cpf) : '';
      const clTel   = venda.cliente_telefone ? fmtPhone(venda.cliente_telefone) : '';
      const clEmail = venda.cliente_email || '';

      doc.fillColor(C.primary).font('Helvetica').fontSize(8.5)
         .text(`${clNome}${clCpf ? '  -  ' + clCpf : ''}`, MARGIN + 8, y + 21, { width: CONTENT * 0.65 });

      const contactLine = [clTel, clEmail].filter(Boolean).join('   ');
      if (contactLine) {
        doc.fillColor(C.muted).font('Helvetica').fontSize(8)
           .text(contactLine, MARGIN + 8, y + 33, { width: CONTENT * 0.65 });
      }
      if (venda.cliente_endereco) {
        const addr = [venda.cliente_endereco, venda.cliente_cidade, venda.cliente_estado].filter(Boolean).join(', ');
        doc.fillColor(C.muted).font('Helvetica').fontSize(7.5)
           .text(addr, MARGIN + 8, y + 42, { width: CONTENT * 0.70 });
      }

      // Payment badge
      if (venda.forma_pagamento) {
        doc.rect(MARGIN + CONTENT - 104, y + 14, 96, 22).fillAndStroke('#dbeafe', '#93c5fd');
        doc.fillColor(C.accent).font('Helvetica-Bold').fontSize(9)
           .text(payLabel(venda.forma_pagamento), MARGIN + CONTENT - 104, y + 20, { width: 96, align: 'center' });
      }

      y += CL_H + 8;

      // ═════════════════════ TABLE ══════════════════════════════════════════════
      const COL = {
        cod:   { x: MARGIN + 5,   w: 28  },
        nome:  { x: MARGIN + 38,  w: 220 },
        qt:    { x: MARGIN + 265, w: 30  },
        un:    { x: MARGIN + 302, w: 74  },
        total: { x: MARGIN + 382, w: 74  },
      };

      // Header row
      const TH = 17;
      doc.rect(MARGIN, y, CONTENT, TH).fillAndStroke(C.header, C.header);
      [
        { col: 'cod',   label: 'Cod',       align: 'left'  },
        { col: 'nome',  label: 'Produto',   align: 'left'  },
        { col: 'qt',    label: 'Qt',        align: 'right' },
        { col: 'un',    label: 'V.UN R$',   align: 'right' },
        { col: 'total', label: 'S.Total R$',align: 'right' },
      ].forEach(({ col, label, align }) => {
        doc.fillColor(C.white).font('Helvetica-Bold').fontSize(7.5)
           .text(label, COL[col].x, y + 5, { width: COL[col].w, align });
      });
      y += TH;

      // Product rows
      let subtotal = 0;
      if (produtos.length === 0) {
        doc.rect(MARGIN, y, CONTENT, 18).fillAndStroke(C.white, C.light);
        doc.fillColor(C.muted).font('Helvetica').fontSize(8)
           .text('Nenhum item', MARGIN + 5, y + 5, { width: CONTENT - 10, align: 'center' });
        y += 18;
      }
      produtos.forEach((item, i) => {
        const prod      = item.produto_id
          ? db.prepare('SELECT produto, preco_venda, preco_unitario FROM estoque WHERE id = ?').get(item.produto_id)
          : null;
        const nomeProd  = prod?.produto || item.nome || `Produto ${item.produto_id || '-'}`;
        const precoUnit = parseFloat(item.preco_unitario || prod?.preco_venda || prod?.preco_unitario || 0);
        const qty       = parseInt(item.quantidade || 1);
        const totalItem = precoUnit * qty;
        subtotal += totalItem;

        const RH = 16;
        const bg = i % 2 === 0 ? C.white : C.rowAlt;
        doc.rect(MARGIN, y, CONTENT, RH).fillAndStroke(bg, C.light);

        doc.fillColor(C.accent).font('Helvetica').fontSize(8)
           .text(String(item.produto_id || '-'), COL.cod.x, y + 4, { width: COL.cod.w });
        doc.fillColor(C.primary).font('Helvetica').fontSize(8)
           .text(nomeProd.substring(0, 40), COL.nome.x, y + 4, { width: COL.nome.w });
        doc.fillColor(C.primary).font('Helvetica').fontSize(8)
           .text(String(qty), COL.qt.x, y + 4, { width: COL.qt.w, align: 'right' });
        doc.fillColor(C.accent).font('Helvetica').fontSize(8)
           .text(precoUnit.toFixed(2).replace('.', ','), COL.un.x, y + 4, { width: COL.un.w, align: 'right' });
        doc.fillColor(C.accent).font('Helvetica').fontSize(8)
           .text(totalItem.toFixed(2).replace('.', ','), COL.total.x, y + 4, { width: COL.total.w, align: 'right' });
        y += RH;
      });

      // ── Totals ─────────────────────────────────────────────────────────────
      doc.moveTo(MARGIN, y).lineTo(MARGIN + CONTENT, y).strokeColor(C.light).lineWidth(0.5).stroke();
      y += 6;

      const desconto   = parseFloat(venda.desconto || 0);
      const totalFinal = parseFloat(venda.valor_total || subtotal);
      const SUM_X      = MARGIN + CONTENT - 155;
      const LBL_W      = 75;
      const VAL_X      = MARGIN + CONTENT - 76;
      const VAL_W      = 72;

      doc.fillColor(C.muted).font('Helvetica').fontSize(8)
         .text('Subtotal:', SUM_X, y, { width: LBL_W, align: 'right' });
      doc.fillColor(C.primary).font('Helvetica').fontSize(8)
         .text(fmtMoney(subtotal), VAL_X, y, { width: VAL_W, align: 'right' });
      y += 13;

      if (desconto > 0) {
        doc.fillColor(C.muted).font('Helvetica').fontSize(8)
           .text('Desconto:', SUM_X, y, { width: LBL_W, align: 'right' });
        doc.fillColor('#dc2626').font('Helvetica').fontSize(8)
           .text(`- ${fmtMoney(desconto)}`, VAL_X, y, { width: VAL_W, align: 'right' });
        y += 13;
      }

      // Total highlight
      doc.rect(MARGIN + CONTENT - 158, y - 2, 158, 19).fillAndStroke(C.header, C.header);
      doc.fillColor(C.white).font('Helvetica-Bold').fontSize(10)
         .text('Total:', SUM_X, y + 2, { width: LBL_W, align: 'right' });
      doc.fillColor(C.white).font('Helvetica-Bold').fontSize(10)
         .text(fmtMoney(totalFinal), VAL_X, y + 2, { width: VAL_W, align: 'right' });
      y += 24;

      if (venda.parcelas && parseInt(venda.parcelas) > 1) {
        doc.fillColor(C.muted).font('Helvetica').fontSize(7.5)
           .text(`${venda.parcelas}x de ${fmtMoney(totalFinal / venda.parcelas)}`, MARGIN + CONTENT - 158, y, { width: 158, align: 'right' });
        y += 13;
      }

      y += 8;

      // ═════════════════════ OBSERVATIONS ══════════════════════════════════════
      const OBS_H = 38;
      doc.rect(MARGIN, y, CONTENT, OBS_H).fillAndStroke(C.white, C.light);
      doc.fillColor(C.primary).font('Helvetica-Bold').fontSize(8.5)
         .text('Observacoes:', MARGIN + 8, y + 6);
      doc.fillColor(C.muted).font('Helvetica').fontSize(8)
         .text(venda.observacoes || '-', MARGIN + 8, y + 18, { width: CONTENT - 16 });
      y += OBS_H + 14;

      // ═════════════════════ SIGNATURE LINES ═══════════════════════════════════
      const sigY = y + 20;
      doc.moveTo(MARGIN + 20, sigY).lineTo(MARGIN + 185, sigY)
         .strokeColor(C.muted).lineWidth(0.5).stroke();
      doc.moveTo(MARGIN + CONTENT - 185, sigY).lineTo(MARGIN + CONTENT - 20, sigY)
         .stroke();
      doc.fillColor(C.muted).font('Helvetica').fontSize(7.5)
         .text('Assinatura do Cliente', MARGIN + 20, sigY + 4, { width: 165, align: 'center' })
         .text('Assinatura do Responsavel', MARGIN + CONTENT - 185, sigY + 4, { width: 165, align: 'center' });

      // ── Footer ────────────────────────────────────────────────────────────
      doc.fillColor(C.muted).font('Helvetica-Oblique').fontSize(7.5)
         .text(store.mensagem_recibo || 'Obrigado pela preferencia!', MARGIN, sigY + 22, { width: CONTENT, align: 'center' });
      doc.fillColor(C.muted).font('Helvetica').fontSize(7)
         .text(`Documento gerado em ${fmtDatetime(new Date())}  -  ${store.nome_loja || ''}`, MARGIN, sigY + 34, { width: CONTENT, align: 'center' });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

// ── Logo placeholder helper ───────────────────────────────────────────────────
function drawLogoPlaceholder(doc, MARGIN, y, W, H, nome) {
  doc.rect(MARGIN + 6, y + 6, W - 6, H - 12).fillAndStroke('#1e3a5f', '#1e3a5f');
  const initials = nome.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase();
  doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(16)
     .text(initials, MARGIN + 6, y + H / 2 - 16, { width: W - 6, align: 'center' });
  const shortName = nome.split(' ')[0].toUpperCase();
  doc.fontSize(7).text(shortName, MARGIN + 6, y + H / 2 + 4, { width: W - 6, align: 'center' });
}

export default { generateReceipt };
