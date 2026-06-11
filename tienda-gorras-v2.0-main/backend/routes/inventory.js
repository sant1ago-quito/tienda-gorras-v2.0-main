import express from 'express';
import { dbRun, dbGet, dbAll } from '../database/init.js';
import { logAudit } from '../services/auditService.js';

const router = express.Router();

// Obtener todos los productos
router.get('/products', async (req, res) => {
  try {
    const products = await dbAll('SELECT * FROM products ORDER BY name ASC');
    res.json(products);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Crear producto
router.post('/products', async (req, res) => {
  try {
    const { sku, name, category, unit_price, stock = 0, min_stock = 5 } = req.body;

    if (!sku || !name || !category || unit_price === undefined) {
      return res.status(400).json({ error: 'Datos incompletos' });
    }

    const result = await dbRun(`
      INSERT INTO products (sku, name, category, unit_price, stock, min_stock)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [sku, name, category, unit_price, stock, min_stock]);

    await logAudit('product', result.id, 'CREATE', null, 
      `Producto creado: ${name} (${sku})`);

    res.status(201).json({ 
      id: result.id, 
      sku, 
      name, 
      category, 
      unit_price, 
      stock, 
      min_stock 
    });

  } catch (error) {
    if (error.message.includes('UNIQUE')) {
      return res.status(400).json({ error: 'SKU ya existe' });
    }
    res.status(500).json({ error: error.message });
  }
});

// Obtener variantes (talla/color) de un producto
router.get('/products/:product_id/variants', async (req, res) => {
  try {
    const variants = await dbAll(
      'SELECT * FROM product_variants WHERE product_id = ?',
      [req.params.product_id]
    );
    res.json(variants);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Crear variante de producto
router.post('/products/:product_id/variants', async (req, res) => {
  try {
    const { size, color, stock = 0, sku_variant } = req.body;
    const product_id = req.params.product_id;

    if (!size || !color || !sku_variant) {
      return res.status(400).json({ error: 'Datos incompletos' });
    }

    const result = await dbRun(`
      INSERT INTO product_variants (product_id, size, color, stock, sku_variant)
      VALUES (?, ?, ?, ?, ?)
    `, [product_id, size, color, stock, sku_variant]);

    await logAudit('product_variant', result.id, 'CREATE', null,
      `Variante creada: talla ${size}, color ${color}`);

    res.status(201).json({
      id: result.id,
      product_id,
      size,
      color,
      stock,
      sku_variant
    });

  } catch (error) {
    if (error.message.includes('UNIQUE')) {
      return res.status(400).json({ error: 'SKU variante ya existe' });
    }
    res.status(500).json({ error: error.message });
  }
});

// Obtener stock disponible
router.get('/stock/:sku', async (req, res) => {
  try {
    const product = await dbGet(
      'SELECT id, sku, name, stock FROM products WHERE sku = ?',
      [req.params.sku]
    );

    if (!product) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }

    const variants = await dbAll(
      'SELECT size, color, stock FROM product_variants WHERE product_id = ?',
      [product.id]
    );

    res.json({
      product,
      variants,
      low_stock: product.stock < 5
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Actualizar stock (al vender)
router.put('/stock/:sku/reduce', async (req, res) => {
  try {
    const { quantity, variant_size, variant_color } = req.body;

    if (!quantity || quantity < 1) {
      return res.status(400).json({ error: 'Cantidad inválida' });
    }

    // Si hay variante, reducir solo la variante
    if (variant_size && variant_color) {
      const variant = await dbGet(
        'SELECT id, stock FROM product_variants WHERE size = ? AND color = ? AND product_id = (SELECT id FROM products WHERE sku = ?)',
        [variant_size, variant_color, req.params.sku]
      );

      if (!variant || variant.stock < quantity) {
        return res.status(400).json({ error: 'Stock insuficiente' });
      }

      await dbRun(
        'UPDATE product_variants SET stock = stock - ? WHERE id = ?',
        [quantity, variant.id]
      );
    } else {
      // Reducir stock general
      const product = await dbGet(
        'SELECT id, stock FROM products WHERE sku = ?',
        [req.params.sku]
      );

      if (!product || product.stock < quantity) {
        return res.status(400).json({ error: 'Stock insuficiente' });
      }

      await dbRun(
        'UPDATE products SET stock = stock - ? WHERE sku = ?',
        [quantity, req.params.sku]
      );
    }

    await logAudit('stock', null, 'REDUCE', null,
      `Stock reducido: ${req.params.sku} - ${quantity} unidades`);

    res.json({ success: true, message: 'Stock actualizado' });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
