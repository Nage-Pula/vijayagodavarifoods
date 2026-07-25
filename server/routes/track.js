const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const db = require('../db');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { getClientIP, parseUA, geolocateIP } = require('../lib/trackHelpers');

// ── POST / — public, fire-and-forget general click tracking ──────────────────
router.post('/', async (req, res) => {
  res.json({ success: true }); // always respond immediately

  const {
    click_type, source_page, event_label,
    referrer, user_id, user_name, user_email, user_phone,
  } = req.body;

  if (!click_type) return;

  const ip = getClientIP(req);
  const ua = req.headers['user-agent'] || '';
  const { deviceType, browser, os } = parseUA(ua);
  const clientGeo = req.body?.geo;
  const geo = (clientGeo?.source === 'gps' && (clientGeo.city || clientGeo.country))
    ? { country: clientGeo.country || '', city: clientGeo.city || '', region: '', latitude: null, longitude: null }
    : await geolocateIP(ip);

  const isLoggedIn = user_email ? 1 : 0;
  const id = crypto.randomUUID();

  try {
    await db.query(
      `INSERT INTO order_clicks
        (id, click_type, source_page, event_label,
         ip_address, device_type, browser, os_name,
         country, city, region, latitude, longitude,
         referrer, user_id, user_name, user_email, user_phone, is_logged_in)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [
        id, click_type, source_page || null, event_label || null,
        ip || null, deviceType, browser, os,
        geo.country || null, geo.city || null, geo.region || null,
        geo.latitude || null, geo.longitude || null,
        referrer || null, user_id || null, user_name || null,
        user_email || null, user_phone || null, isLoggedIn,
      ]
    );
  } catch (err) {
    console.error('track insert error:', err.message);
  }
});

// ── GET /events — admin only, returns all click_events (not just orders) ─────
router.get('/events', [requireAuth, requireAdmin], async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT * FROM order_clicks
       WHERE click_type != 'order'
       ORDER BY clicked_at DESC LIMIT 500`
    );
    res.json(rows);
  } catch (err) {
    console.error('track events fetch error:', err.message);
    res.status(500).json({ error: 'Failed to fetch events' });
  }
});

module.exports = router;
