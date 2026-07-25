const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const db = require('../db');
const { requireAuth, requireAdmin } = require('../middleware/auth');

// Public: Check PIN status & delivery type
router.get('/check/:pin', async (req, res) => {
  try {
    const [pins] = await db.query('SELECT * FROM pin_codes WHERE pin = ? AND active = 1', [req.params.pin]);
    if (pins.length === 0) {
      return res.status(404).json({ available: false, message: 'Delivery not available to this PIN code yet.' });
    }
    const p = pins[0];
    res.json({
      available: true,
      pin: p.pin,
      city: p.city,
      state: p.state,
      delivery_type: p.delivery_type,
      message: p.delivery_type === 'rtc' ? `Delivered via RTC Cargo to ${p.city}` : `Home Delivery available in ${p.city}`
    });
  } catch (error) {
    res.status(500).json({ error: 'Error checking PIN code' });
  }
});

// Admin: Get all PIN codes
router.get('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const [pins] = await db.query('SELECT * FROM pin_codes ORDER BY pin ASC');
    const formatted = pins.map(p => ({ ...p, active: Boolean(p.active) }));
    res.json(formatted);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch PIN codes' });
  }
});

// Admin: Add PIN code
router.post('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { pin, city, state, delivery_type, active } = req.body;
    if (!pin || !city) return res.status(400).json({ error: 'PIN and city are required' });

    const id = crypto.randomUUID();
    await db.query(
      'INSERT INTO pin_codes (id, pin, city, state, delivery_type, active) VALUES (?, ?, ?, ?, ?, ?)',
      [id, pin, city, state || 'Andhra Pradesh', delivery_type || 'home', active !== false ? 1 : 0]
    );

    const [created] = await db.query('SELECT * FROM pin_codes WHERE id = ?', [id]);
    res.status(201).json({ ...created[0], active: Boolean(created[0].active) });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'This PIN code already exists' });
    }
    res.status(500).json({ error: 'Failed to create PIN code' });
  }
});

// Admin: Toggle active status or update
router.patch('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { active, delivery_type, city, state } = req.body;
    const updates = [];
    const values = [];

    if (typeof active !== 'undefined') {
      updates.push('active = ?');
      values.push(active ? 1 : 0);
    }
    if (delivery_type) {
      updates.push('delivery_type = ?');
      values.push(delivery_type);
    }
    if (city) {
      updates.push('city = ?');
      values.push(city);
    }
    if (state) {
      updates.push('state = ?');
      values.push(state);
    }

    if (updates.length === 0) return res.json({ message: 'No changes provided' });

    values.push(req.params.id);
    await db.query(`UPDATE pin_codes SET ${updates.join(', ')} WHERE id = ?`, values);

    const [updated] = await db.query('SELECT * FROM pin_codes WHERE id = ?', [req.params.id]);
    res.json({ ...updated[0], active: Boolean(updated[0].active) });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update PIN code' });
  }
});

// Admin: Delete PIN code
router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    await db.query('DELETE FROM pin_codes WHERE id = ?', [req.params.id]);
    res.json({ message: 'PIN code deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete PIN code' });
  }
});

module.exports = router;
