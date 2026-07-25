const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const db = require('../db');
const { requireAuth, optionalAuth, requireAdmin } = require('../middleware/auth');

// Place order (Optional Auth: logged in user OR guest/call center)
router.post('/', optionalAuth, async (req, res) => {
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();

    const { items, ship_full_name, ship_phone, ship_address_line, ship_pin_code, ship_city, ship_state, delivery_type, notes, source } = req.body;
    
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Order must contain at least one item' });
    }

    const orderId = crypto.randomUUID();
    const userId = req.user ? req.user.id : null;
    
    // Calculate total in rupees, then convert to paise for DB storage
    // (frontend sends prices in rupees; DB stores BIGINT paise)
    let totalRupees = 0;
    for (const item of items) {
      totalRupees += (Number(item.price) || 0) * (Number(item.quantity) || 1);
    }
    const totalPaise = Math.round(totalRupees * 100);

    // Insert order
    await connection.query(
      `INSERT INTO orders (id, user_id, ship_full_name, ship_phone, ship_address_line, ship_pin_code, ship_city, ship_state, delivery_type, total_amount, status, payment_status, notes, source)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        orderId, userId, ship_full_name, ship_phone, ship_address_line, ship_pin_code, ship_city,
        ship_state || 'Andhra Pradesh', delivery_type || 'home', totalPaise, 'pending', 'pending', notes || null, source || 'website'
      ]
    );

    // Insert order items
    for (const item of items) {
      await connection.query(
        'INSERT INTO order_items (id, order_id, product_name, quantity) VALUES (?, ?, ?, ?)',
        [crypto.randomUUID(), orderId, item.product_name || item.name, item.quantity || 1]
      );
    }

    // Update or insert customer record summary
    if (ship_phone) {
      await connection.query(
        `INSERT INTO customers (id, phone, name, city, pin_code, total_orders, total_spent, last_order_at)
         VALUES (?, ?, ?, ?, ?, 1, ?, CURRENT_TIMESTAMP)
         ON DUPLICATE KEY UPDATE
           name = COALESCE(VALUES(name), name),
           city = COALESCE(VALUES(city), city),
           pin_code = COALESCE(VALUES(pin_code), pin_code),
           total_orders = total_orders + 1,
           total_spent = total_spent + VALUES(total_spent),
           last_order_at = CURRENT_TIMESTAMP`,
        [crypto.randomUUID(), ship_phone, ship_full_name, ship_city, ship_pin_code, totalPaise]
      );
    }

    await connection.commit();
    // Return total in rupees to the frontend (DB stores paise, API returns rupees)
    res.status(201).json({ id: orderId, message: 'Order placed successfully', total_amount: totalRupees });
  } catch (error) {
    await connection.rollback();
    console.error('Place order error:', error);
    res.status(500).json({ error: 'Failed to place order' });
  } finally {
    connection.release();
  }
});

// Get user orders
router.get('/my-orders', requireAuth, async (req, res) => {
  try {
    const [orders] = await db.query('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC', [req.user.id]);
    
    // Fetch items for these orders
    for (const o of orders) {
      const [items] = await db.query('SELECT product_name, quantity FROM order_items WHERE order_id = ?', [o.id]);
      o.items = items;
      // Divide paise by 100 to return rupees to the frontend
      o.total_amount = Number(o.total_amount) / 100;
    }

    res.json(orders);
  } catch (error) {
    console.error('Fetch my-orders error:', error);
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

// Admin: Get all orders with filtering
router.get('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { status, source, pin, date, search } = req.query;
    let query = 'SELECT * FROM orders WHERE 1=1';
    const params = [];

    if (status && status !== 'all') {
      query += ' AND status = ?';
      params.push(status);
    }
    if (source && source !== 'all') {
      query += ' AND source = ?';
      params.push(source);
    }
    if (pin) {
      query += ' AND ship_pin_code LIKE ?';
      params.push(`%${pin}%`);
    }
    if (search) {
      query += ' AND (id LIKE ? OR ship_full_name LIKE ? OR ship_phone LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (date) {
      const now = new Date();
      if (date === 'today') {
        now.setHours(0, 0, 0, 0);
        query += ' AND created_at >= ?';
        params.push(now.toISOString());
      } else if (date === 'yesterday') {
        const y = new Date(now);
        y.setDate(y.getDate() - 1);
        y.setHours(0, 0, 0, 0);
        query += ' AND created_at >= ?';
        params.push(y.toISOString());
      }
    }

    query += ' ORDER BY created_at DESC LIMIT 500';

    const [orders] = await db.query(query, params);
    
    // Attach order items or summary
    const orderIds = orders.map(o => o.id);
    if (orderIds.length > 0) {
      const [items] = await db.query('SELECT order_id, product_name, quantity FROM order_items WHERE order_id IN (?)', [orderIds]);
      orders.forEach(o => {
        // Divide paise by 100 to return rupees to the frontend
        o.total_amount = Number(o.total_amount) / 100;
        o.items = items.filter(i => i.order_id === o.id);
      });
    }

    res.json(orders);
  } catch (error) {
    console.error('Admin fetch orders error:', error);
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

// Admin: Update order status
router.patch('/:id/status', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { status, payment_status } = req.body;
    const updates = [];
    const params = [];

    if (status) {
      updates.push('status = ?');
      params.push(status);
    }
    if (payment_status) {
      updates.push('payment_status = ?');
      params.push(payment_status);
    }

    if (updates.length === 0) return res.status(400).json({ error: 'No status provided' });

    params.push(req.params.id);
    await db.query(`UPDATE orders SET ${updates.join(', ')} WHERE id = ?`, params);

    res.json({ message: 'Status updated successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Error updating order status' });
  }
});

module.exports = router;
