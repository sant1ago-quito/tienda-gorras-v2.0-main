import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { dbAll, dbRun } from '../database/init.js';

const router = express.Router();
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const uploadDir = path.join(__dirname, '../uploads/products');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${Date.now()}${ext}`);
  }
});

const upload = multer({ storage });

const withBaseUrl = (req, url) => {
  if (!url) return null;
  if (url.startsWith('http')) return url;
  return `${req.protocol}://${req.get('host')}${url}`;
};

// GET all
router.get('/', async (req, res) => {
  try {
    const rows = await dbAll('SELECT * FROM products ORDER BY created_at DESC');
    const mapped = rows.map(p => ({
      ...p,
      image_url: withBaseUrl(req, p.image_url)
    }));
    res.json(mapped);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST create
router.post('/', upload.single('image'), async (req, res) => {
  try {
    const { name, category, unit_price, stock, description, sizes } = req.body;
    const sku = `SKU-${Date.now()}`;
    const image_url = req.file ? `/uploads/products/${req.file.filename}` : null;

    await dbRun(
      `INSERT INTO products (sku, name, category, unit_price, stock, description, image_url, sizes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [sku, name, category, unit_price, stock, description || '', image_url, sizes || null]
    );

    res.json({ message: 'Producto creado' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT update
router.put('/:id', upload.single('image'), async (req, res) => {
  try {
    const { id } = req.params;
    const { name, category, unit_price, stock, description, sizes } = req.body;

    let sql = `
      UPDATE products
      SET name = ?, category = ?, unit_price = ?, stock = ?, description = ?, sizes = ?
    `;
    const params = [name, category, unit_price, stock, description || '', sizes || null];

    if (req.file) {
      const image_url = `/uploads/products/${req.file.filename}`;
      sql += `, image_url = ?`;
      params.push(image_url);
    }

    sql += ` WHERE id = ?`;
    params.push(id);

    await dbRun(sql, params);
    res.json({ message: 'Producto actualizado' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await dbRun('DELETE FROM products WHERE id = ?', [id]);
    res.json({ message: 'Producto eliminado' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;