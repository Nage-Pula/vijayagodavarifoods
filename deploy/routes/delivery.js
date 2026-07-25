const express = require('express');
const router = express.Router();
const db = require('../db');
const { requireAuth, requireAdmin } = require('../middleware/auth');

// Admin: Get delivery pipeline orders
router.get('/pipeline', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { tab, pin, city, status } = req.query;
    let query = 'SELECT * FROM orders WHERE 1=1';
    const params = [];

    if (tab === 'today') {
      const now = new Date();
      now.setHours(0, 0, 0, 0);
      query += ' AND created_at >= ?';
      params.push(now.toISOString());
    } else if (tab === 'ready') {
      query += ' AND status IN ("confirmed", "preparing")';
    } else if (tab === 'dispatched') {
      query += ' AND status = "dispatched"';
    } else if (tab === 'delivered') {
      query += ' AND status = "delivered"';
    } else {
      // default: active pipeline
      query += ' AND status IN ("confirmed", "preparing", "dispatched")';
    }

    if (pin) {
      query += ' AND ship_pin_code LIKE ?';
      params.push(`%${pin}%`);
    }
    if (city) {
      query += ' AND ship_city LIKE ?';
      params.push(`%${city}%`);
    }
    if (status && status !== 'all') {
      query += ' AND status = ?';
      params.push(status);
    }

    query += ' ORDER BY created_at DESC LIMIT 500';

    const [orders] = await db.query(query, params);

    const orderIds = orders.map(o => o.id);
    if (orderIds.length > 0) {
      const [items] = await db.query('SELECT order_id, product_name, quantity FROM order_items WHERE order_id IN (?)', [orderIds]);
      orders.forEach(o => {
        o.total_amount = Number(o.total_amount);
        o.items = items.filter(i => i.order_id === o.id);
      });
    }

    res.json(orders);
  } catch (error) {
    console.error('Delivery pipeline error:', error);
    res.status(500).json({ error: 'Failed to fetch delivery pipeline' });
  }
});

module.exports = router;
