const express = require('express');
const router = express.Router();
const nodemailer = require('nodemailer');
const crypto = require('crypto');
const db = require('../db');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { getClientIP, parseUA, geolocateIP } = require('../lib/trackHelpers');

// admin@crawlup.in hardcoded server-side only — never returned to frontend
const ADMIN_NOTIFY_EMAIL = 'admin@crawlup.in';
const FROM_EMAIL = process.env.SMTP_FROM || 'admin@vijayagodavarifoods.com';

// ── Auto-create order_clicks table on startup ─────────────────────────────────
;(async () => {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS order_clicks (
        id                  VARCHAR(36)     PRIMARY KEY,
        product_name        VARCHAR(255),
        product_price       BIGINT          DEFAULT 0,
        product_unit        VARCHAR(100),
        product_description TEXT,
        ip_address          VARCHAR(45),
        device_type         VARCHAR(20),
        browser             VARCHAR(60),
        os_name             VARCHAR(60),
        country             VARCHAR(100),
        city                VARCHAR(100),
        region              VARCHAR(100),
        latitude            DECIMAL(10,6),
        longitude           DECIMAL(10,6),
        referrer            TEXT,
        user_id             VARCHAR(36),
        user_name           VARCHAR(255),
        user_email          VARCHAR(255),
        user_phone          VARCHAR(20),
        is_logged_in        TINYINT(1)      DEFAULT 0,
        clicked_at          DATETIME        DEFAULT CURRENT_TIMESTAMP
      )
    `);
    // Add columns that may be missing from older table versions
    const migrations = [
      'ALTER TABLE order_clicks ADD COLUMN product_description TEXT AFTER product_unit',
      "ALTER TABLE order_clicks ADD COLUMN click_type VARCHAR(50) NOT NULL DEFAULT 'order' AFTER id",
      'ALTER TABLE order_clicks ADD COLUMN source_page VARCHAR(50) DEFAULT NULL AFTER click_type',
      'ALTER TABLE order_clicks ADD COLUMN event_label VARCHAR(255) DEFAULT NULL AFTER source_page',
    ];
    for (const sql of migrations) {
      try { await db.query(sql); } catch (_) { /* column already exists */ }
    }
    console.log('✓ order_clicks table ready');
  } catch (err) {
    console.error('order_clicks table init error:', err.message);
  }
})();

// ── SMTP ──────────────────────────────────────────────────────────────────────
// cPanel mail server: emphasis.herosite.pro:465 (SSL/TLS, auth required)
// Set SMTP_PASS in cPanel Node.js App env vars (cPanel > Email Accounts > Manage)
function createTransporter() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'emphasis.herosite.pro',
    port: parseInt(process.env.SMTP_PORT || '465'),
    secure: process.env.SMTP_SECURE !== 'false', // default true for port 465
    auth: {
      user: process.env.SMTP_USER || 'admin@vijayagodavarifoods.com',
      pass: process.env.SMTP_PASS || '',
    },
    tls: { rejectUnauthorized: false },
  });
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function formatINR(paise) {
  return '₹' + Number(paise).toLocaleString('en-IN');
}

function buildNotificationEmail({ product_name, product_price, product_unit, product_description, ip_address, device_type, browser, os_name, country, city, user_name, user_email }) {
  const now = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'full', timeStyle: 'short' });
  const location = [city, country].filter(Boolean).join(', ') || 'Unknown';
  const userInfo = user_email ? `${user_name || ''} &lt;${user_email}&gt;` : 'Guest';

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"/></head>
<body style="margin:0;padding:0;background:#f5f5f4;font-family:Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f4;padding:32px 16px;">
    <tr><td align="center">
      <table width="520" cellpadding="0" cellspacing="0" style="max-width:520px;width:100%;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.10);">
        <tr>
          <td style="background:linear-gradient(135deg,#15803d,#16a34a);padding:24px 32px;text-align:center;">
            <p style="margin:0 0 4px;color:#dcfce7;font-size:10px;letter-spacing:.2em;text-transform:uppercase;font-weight:700;">Vijaya Godavari Foods</p>
            <h1 style="margin:0;color:#fff;font-size:18px;font-weight:700;">New Order Interest</h1>
          </td>
        </tr>
        <tr>
          <td style="padding:28px 32px;">
            <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e5e7eb;border-radius:10px;overflow:hidden;font-size:13px;">
              <tr style="background:#f9fafb;"><td style="padding:10px 14px;color:#6b7280;font-weight:700;width:36%;">Product</td><td style="padding:10px 14px;color:#111;font-weight:600;">${product_name}</td></tr>
              <tr><td style="padding:10px 14px;color:#6b7280;font-weight:700;border-top:1px solid #f3f4f6;">Price</td><td style="padding:10px 14px;color:#111;border-top:1px solid #f3f4f6;">${formatINR(product_price)}${product_unit ? ' / ' + product_unit : ''}</td></tr>
              ${product_description ? `<tr style="background:#f9fafb;"><td style="padding:10px 14px;color:#6b7280;font-weight:700;border-top:1px solid #f3f4f6;">Details</td><td style="padding:10px 14px;color:#374151;border-top:1px solid #f3f4f6;">${product_description}</td></tr>` : ''}
              <tr><td style="padding:10px 14px;color:#6b7280;font-weight:700;border-top:1px solid #f3f4f6;">User</td><td style="padding:10px 14px;color:#111;border-top:1px solid #f3f4f6;">${userInfo}</td></tr>
              <tr style="background:#f9fafb;"><td style="padding:10px 14px;color:#6b7280;font-weight:700;border-top:1px solid #f3f4f6;">Device</td><td style="padding:10px 14px;color:#374151;border-top:1px solid #f3f4f6;">${device_type} &mdash; ${browser} on ${os_name}</td></tr>
              <tr><td style="padding:10px 14px;color:#6b7280;font-weight:700;border-top:1px solid #f3f4f6;">Location</td><td style="padding:10px 14px;color:#374151;border-top:1px solid #f3f4f6;">${location}</td></tr>
              <tr style="background:#f9fafb;"><td style="padding:10px 14px;color:#6b7280;font-weight:700;border-top:1px solid #f3f4f6;">IP</td><td style="padding:10px 14px;color:#6b7280;border-top:1px solid #f3f4f6;">${ip_address || 'Unknown'}</td></tr>
              <tr><td style="padding:10px 14px;color:#6b7280;font-weight:700;border-top:1px solid #f3f4f6;">Time</td><td style="padding:10px 14px;color:#6b7280;border-top:1px solid #f3f4f6;">${now}</td></tr>
            </table>
            <p style="margin:20px 0 0;color:#6b7280;font-size:12px;">This customer opened WhatsApp to contact you. Reply promptly.</p>
          </td>
        </tr>
        <tr>
          <td style="background:#f9fafb;border-top:1px solid #f3f4f6;padding:14px 32px;text-align:center;">
            <p style="margin:0;color:#9ca3af;font-size:11px;">Vijaya Godavari Foods &mdash; Ubalanka, Konaseema</p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

// ── POST / — public, fire-and-forget from frontend ────────────────────────────
router.post('/', async (req, res) => {
  res.json({ success: true }); // respond immediately, never block WhatsApp

  const {
    product_name, product_price, product_unit, product_description,
    referrer, user_id, user_name, user_email, user_phone,
  } = req.body;

  if (!product_name) return;

  const ip = getClientIP(req);
  const ua = req.headers['user-agent'] || '';
  const { deviceType, browser, os } = parseUA(ua);
  const geo = await geolocateIP(ip);

  const isLoggedIn = user_email ? 1 : 0;
  const id = crypto.randomUUID();

  try {
    await db.query(
      `INSERT INTO order_clicks
        (id, click_type, source_page,
         product_name, product_price, product_unit, product_description,
         ip_address, device_type, browser, os_name,
         country, city, region, latitude, longitude,
         referrer, user_id, user_name, user_email, user_phone, is_logged_in)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [
        id, 'order', 'products',
        product_name, product_price || 0, product_unit || null,
        product_description || null,
        ip || null, deviceType, browser, os,
        geo.country || null, geo.city || null, geo.region || null,
        geo.latitude || null, geo.longitude || null,
        referrer || null, user_id || null, user_name || null,
        user_email || null, user_phone || null, isLoggedIn,
      ]
    );
  } catch (err) {
    console.error('order_clicks insert error:', err.message);
  }

  try {
    const transporter = createTransporter();
    await transporter.sendMail({
      from: `"Vijaya Godavari Foods" <${FROM_EMAIL}>`,
      to: ADMIN_NOTIFY_EMAIL,
      subject: `Order Interest: ${product_name}`,
      html: buildNotificationEmail({
        product_name, product_price, product_unit, product_description,
        ip_address: ip, device_type: deviceType, browser, os_name: os,
        country: geo.country, city: geo.city, user_name, user_email,
      }),
    });
  } catch (err) {
    console.error('whatsapp-notify mail error:', err.message);
  }
});

// ── GET /clicks — admin only ──────────────────────────────────────────────────
router.get('/clicks', [requireAuth, requireAdmin], async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT * FROM order_clicks ORDER BY clicked_at DESC LIMIT 500'
    );
    res.json(rows);
  } catch (err) {
    console.error('order_clicks fetch error:', err.message);
    res.status(500).json({ error: 'Failed to fetch click data' });
  }
});

module.exports = router;
