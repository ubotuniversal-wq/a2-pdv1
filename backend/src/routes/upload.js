import express from 'express';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Garantir que a pasta uploads existe
const uploadsDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedMimes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif', 'application/pdf'];
  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`Tipo não permitido: ${file.mimetype}. Use JPG, PNG, WEBP, GIF ou PDF`), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB
});

const router = express.Router();

// Handler reutilizável
const handleUpload = (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Nenhum arquivo enviado' });
    const fileUrl = `/uploads/${req.file.filename}`;
    console.log(`✅ Upload realizado: ${req.file.originalname} → ${fileUrl}`);
    res.json({ message: 'Upload realizado com sucesso', url: fileUrl, filename: req.file.filename });
  } catch (e) {
    console.error('Erro no upload:', e);
    res.status(500).json({ error: 'Erro ao fazer upload' });
  }
};

// Rota genérica
router.post('/image', upload.single('image'), handleUpload);

// Alias para imagem de produto (usado pelo StockForm.jsx)
router.post('/product-image', upload.single('image'), handleUpload);

// Error handler multer
router.use((err, req, res, next) => {
  console.error('Multer error:', err.message);
  res.status(400).json({ error: err.message || 'Erro no upload' });
});

export default router;
