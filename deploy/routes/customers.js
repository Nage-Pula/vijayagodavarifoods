const express = require('express');
const router = express.Router();
const db = require('../db');
const { requireAuth, requireAdmin } = require('../middleware/auth');

// Admin: Get all customers with search
router.get('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { search } = req.query;
    let query = 'SELECT * FROM customers WHERE 1=1';
    const params = [];

    if (search) {
      query += ' AND (name LIKE ? OR phone LIKE ? OR city LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    query += ' ORDER BY last_order_at DESC LIMIT 500';

    const [customers] = await db.query(query, params);
    const formatted = customers.map(c => ({
      ...c,
      // Divide paise by 100 to return rupees to the frontend
      total_spent: Number(c.total_spent) / 100
    }));
    res.json(formatted);
  } catch (error) {
    console.error('Fetch customers error:', error);
    res.status(500).json({ error: 'Failed to fetch customers' });
  }
});

module.exports = router;
