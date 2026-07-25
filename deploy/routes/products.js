const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const db = require('../db');
const { requireAuth, requireAdmin } = require('../middleware/auth');

function formatProduct(p) {
  return {
    ...p,
    price: Number(p.price),
    in_stock: Boolean(p.in_stock),
    seasonal: Boolean(p.seasonal),
    is_hero: Boolean(p.is_hero),
    is_hidden: Boolean(p.is_hidden),
  };
}

// Auto-add is_hidden column if it doesn't exist
async function ensureHiddenColumn() {
  try {
    const [cols] = await db.query("SHOW COLUMNS FROM products LIKE 'is_hidden'");
    if (cols.length === 0) {
      await db.query('ALTER TABLE products ADD COLUMN is_hidden TINYINT(1) NOT NULL DEFAULT 0');
      console.log('✓ Added is_hidden column to products');
    }
  } catch (err) {
    console.error('Could not ensure is_hidden column:', err.message);
  }
}
ensureHiddenColumn();

// Admin: get ALL products including hidden (must be before /:id)
router.get('/admin', [requireAuth, requireAdmin], async (req, res) => {
  try {
    const [products] = await db.query('SELECT * FROM products ORDER BY sort_order ASC, created_at ASC');
    res.json(products.map(formatProduct));
  } catch (error) {
    console.error('Error fetching admin products:', error);
    res.status(500).json({ error: 'Failed to fetch products' });
  }
});

// Get all products — public
// OLD (before is_hidden): returned all products including hidden ones
// router.get('/', async (req, res) => {
//   const [products] = await db.query('SELECT * FROM products ORDER BY sort_order ASC, created_at ASC')
//   res.json(products.map(p => ({ ...p, price: Number(p.price), in_stock: Boolean(p.in_stock), seasonal: Boolean(p.seasonal), is_hero: Boolean(p.is_hero) })))
// })
// NEW: filters out hidden products
router.get('/', async (req, res) => {
  try {
    const [products] = await db.query('SELECT * FROM products WHERE is_hidden = 0 ORDER BY sort_order ASC, created_at ASC');
    res.json(products.map(formatProduct));
  } catch (error) {
    console.error('Error fetching products:', error);
    res.status(500).json({ error: 'Failed to fetch products' });
  }
});

// Get single product
router.get('/:id', async (req, res) => {
  try {
    const [products] = await db.query('SELECT * FROM products WHERE id = ?', [req.params.id]);
    if (products.length === 0) return res.status(404).json({ error: 'Product not found' });
    res.json(formatProduct(products[0]));
  } catch (error) {
    res.status(500).json({ error: 'Error fetching product' });
  }
});

// Create new product (Admin only)
router.post('/', [requireAuth, requireAdmin], async (req, res) => {
  try {
    const {
      name, telugu_name, description, price, unit, image_url,
      category, in_stock, seasonal, is_hero, is_hidden,
      available_from_month, available_to_month, sort_order
    } = req.body;
    const id = crypto.randomUUID();

    await db.query(
      `INSERT INTO products (id, name, telugu_name, description, price, unit, image_url, category, in_stock, seasonal, is_hero, is_hidden, available_from_month, available_to_month, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id, name, telugu_name || null, description || null,
        price || 0, unit || 'Per Box', image_url || null,
        category || 'specialty',
        in_stock ? 1 : 0, seasonal ? 1 : 0, is_hero ? 1 : 0, is_hidden ? 1 : 0,
        available_from_month || 7, available_to_month || 9, sort_order || 0
      ]
    );

    const [created] = await db.query('SELECT * FROM products WHERE id = ?', [id]);
    res.status(201).json(formatProduct(created[0]));
  } catch (error) {
    console.error('Create product error:', error);
    res.status(500).json({ error: 'Failed to create product' });
  }
});

// Bulk reorder products — must appear before /:id so "reorder" is not treated as an id
router.patch('/reorder', [requireAuth, requireAdmin], async (req, res) => {
  const items = req.body;
  if (!Array.isArray(items)) return res.status(400).json({ error: 'Expected array of { id, sort_order }' });
  try {
    for (const { id, sort_order } of items) {
      await db.query('UPDATE products SET sort_order = ? WHERE id = ?', [sort_order, id]);
    }
    res.json({ success: true });
  } catch (err) {
    console.error('Reorder error:', err);
    res.status(500).json({ error: 'Failed to reorder products' });
  }
});

// Update product (Admin only)
router.patch('/:id', [requireAuth, requireAdmin], async (req, res) => {
  try {
    const fields = req.body;
    const updates = [];
    const values = [];

    for (const [key, val] of Object.entries(fields)) {
      if (['name', 'telugu_name', 'description', 'price', 'unit', 'image_url', 'category', 'sort_order', 'available_from_month', 'available_to_month'].includes(key)) {
        updates.push(`${key} = ?`);
        values.push(val);
      // OLD boolean fields: ['in_stock', 'seasonal', 'is_hero']
      // NEW: added 'is_hidden'
      } else if (['in_stock', 'seasonal', 'is_hero', 'is_hidden'].includes(key)) {
        updates.push(`${key} = ?`);
        values.push(val ? 1 : 0);
      }
    }

    if (updates.length === 0) return res.json({ message: 'No changes provided' });

    values.push(req.params.id);
    await db.query(`UPDATE products SET ${updates.join(', ')} WHERE id = ?`, values);

    const [updated] = await db.query('SELECT * FROM products WHERE id = ?', [req.params.id]);
    res.json(formatProduct(updated[0]));
  } catch (error) {
    console.error('Update product error:', error);
    res.status(500).json({ error: 'Failed to update product' });
  }
});

// Delete product (Admin only)
router.delete('/:id', [requireAuth, requireAdmin], async (req, res) => {
  try {
    await db.query('DELETE FROM products WHERE id = ?', [req.params.id]);
    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete product' });
  }
});

module.exports = router;
