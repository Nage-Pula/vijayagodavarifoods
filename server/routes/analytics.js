'use strict';
const express = require('express');
const db = require('../db');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();
const guard = [requireAuth, requireAdmin];

function dateParam(val, fallback) {
  if (val && /^\d{4}-\d{2}-\d{2}$/.test(val)) return val;
  return fallback;
}

function daysAgo(n) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

// GET /api/analytics/overview?days=30
router.get('/overview', guard, async (req, res) => {
  try {
    const days = Math.min(parseInt(req.query.days) || 30, 365);
    const from = daysAgo(days);

    const [dau] = await db.query(
      `SELECT DATE(started_at) AS date,
              COUNT(DISTINCT anonymous_id) AS dau,
              COUNT(*) AS sessions,
              COALESCE(AVG(TIMESTAMPDIFF(SECOND, started_at, last_activity_at)) * 1000, 0) AS avg_session_ms,
              COALESCE(ROUND(AVG(is_bounce) * 10000), 0) AS bounce_rate_bps
       FROM sessions WHERE DATE(started_at) >= ?
       GROUP BY DATE(started_at) ORDER BY date ASC`,
      [from]
    );
    const [pages] = await db.query(
      `SELECT page_path,
              COUNT(*) AS views,
              COUNT(DISTINCT anonymous_id) AS unique_visitors,
              AVG(COALESCE(duration_ms, 0)) AS avg_duration_ms
       FROM events WHERE event_name = 'page_view' AND DATE(created_at) >= ?
       GROUP BY page_path ORDER BY views DESC LIMIT 15`,
      [from]
    );
    const [devices] = await db.query(
      `SELECT device_type, COUNT(*) AS sessions
       FROM sessions WHERE DATE(started_at) >= ?
       GROUP BY device_type ORDER BY sessions DESC`,
      [from]
    );
    const [sources] = await db.query(
      `SELECT referrer_category, COUNT(*) AS sessions
       FROM sessions WHERE DATE(started_at) >= ?
       GROUP BY referrer_category ORDER BY sessions DESC`,
      [from]
    );
    const [cities] = await db.query(
      `SELECT city, COUNT(*) AS sessions
       FROM sessions WHERE DATE(started_at) >= ? AND city IS NOT NULL AND city != ''
       GROUP BY city ORDER BY sessions DESC LIMIT 8`,
      [from]
    );
    const [eventTrend] = await db.query(
      `SELECT DATE(created_at) AS date, event_name, COUNT(*) AS count
       FROM events WHERE DATE(created_at) >= ?
         AND event_name IN ('page_view','order-click','whatsapp-fab','order_click','whatsapp_fab')
       GROUP BY DATE(created_at), event_name ORDER BY date ASC`,
      [from]
    );

    res.json({ dau, pages, devices, sources, cities, eventTrend });
  } catch (err) {
    console.error('[analytics/overview]', err.message);
    res.status(500).json({ error: 'Failed to load overview' });
  }
});

// GET /api/analytics/pages?from=&to=
router.get('/pages', guard, async (req, res) => {
  try {
    const from = dateParam(req.query.from, daysAgo(7));
    const to = dateParam(req.query.to, new Date().toISOString().slice(0, 10));
    const [rows] = await db.query(
      `SELECT page_path,
              DATE(created_at) AS date,
              COUNT(*) AS views,
              COUNT(DISTINCT anonymous_id) AS unique_visitors,
              AVG(COALESCE(duration_ms, 0)) AS avg_duration_ms
       FROM events
       WHERE event_name = 'page_view' AND DATE(created_at) >= ? AND DATE(created_at) <= ?
       GROUP BY page_path, DATE(created_at) ORDER BY date ASC`,
      [from, to]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load pages' });
  }
});

// GET /api/analytics/events?from=&to=
router.get('/events', guard, async (req, res) => {
  try {
    const from = dateParam(req.query.from, daysAgo(7));
    const to = dateParam(req.query.to, new Date().toISOString().slice(0, 10));
    const [rows] = await db.query(
      `SELECT date, event_type, event_name, target_selector, SUM(count) AS count, SUM(unique_visitors) AS unique_visitors
       FROM daily_events WHERE date >= ? AND date <= ?
       GROUP BY date, event_type, event_name, target_selector ORDER BY date ASC, count DESC`,
      [from, to]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load events' });
  }
});

// GET /api/analytics/funnel?from=&to=
router.get('/funnel', guard, async (req, res) => {
  try {
    const from = dateParam(req.query.from, daysAgo(7));
    const to = dateParam(req.query.to, new Date().toISOString().slice(0, 10));
    const [rows] = await db.query(
      `SELECT date, step, SUM(count) AS count
       FROM daily_funnel WHERE date >= ? AND date <= ?
       GROUP BY date, step ORDER BY date ASC`,
      [from, to]
    );

    // Top products from order_clicks (existing table) for the period
    const [topProducts] = await db.query(
      `SELECT product_name, COUNT(*) AS clicks
       FROM order_clicks WHERE click_type = 'order'
         AND clicked_at >= ? AND clicked_at <= DATE_ADD(?, INTERVAL 1 DAY)
       GROUP BY product_name ORDER BY clicks DESC LIMIT 8`,
      [from, to]
    );

    res.json({ funnel: rows, topProducts });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load funnel' });
  }
});

// GET /api/analytics/journey?q=anonymous_id_or_user_id_or_ip
router.get('/journey', guard, async (req, res) => {
  try {
    const q = (req.query.q || '').trim();

    let sessions;
    if (!q) {
      [sessions] = await db.query(
        `SELECT * FROM sessions ORDER BY started_at DESC LIMIT 50`
      );
    } else {
      [sessions] = await db.query(
        `SELECT * FROM sessions
         WHERE anonymous_id = ? OR user_id = ? OR ip = ?
         ORDER BY started_at DESC LIMIT 50`,
        [q, q, q]
      );
    }
    if (sessions.length === 0) return res.json({ sessions: [], events: [] });

    const sessionIds = sessions.map(s => s.id);
    const placeholders = sessionIds.map(() => '?').join(',');
    const [events] = await db.query(
      `SELECT * FROM events WHERE session_id IN (${placeholders}) ORDER BY created_at ASC LIMIT 2000`,
      sessionIds
    );

    res.json({ sessions, events });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load journey' });
  }
});

// GET /api/analytics/today -- today's data from raw tables (no rollup needed)
router.get('/today', guard, async (req, res) => {
  try {
    const [[summary]] = await db.query(
      `SELECT COUNT(*) AS total_sessions,
              COUNT(DISTINCT anonymous_id) AS unique_visitors,
              COALESCE(SUM(is_bounce), 0) AS bounces,
              COALESCE(AVG(TIMESTAMPDIFF(SECOND, started_at, last_activity_at)), 0) AS avg_duration_s,
              SUM(CASE WHEN device_type='Mobile' THEN 1 ELSE 0 END) AS mobile,
              SUM(CASE WHEN device_type='Desktop' THEN 1 ELSE 0 END) AS desktop,
              SUM(CASE WHEN device_type='Tablet' THEN 1 ELSE 0 END) AS tablet
       FROM sessions WHERE DATE(started_at) = CURDATE()`
    );
    const [topPages] = await db.query(
      `SELECT page_path, COUNT(*) AS views, COUNT(DISTINCT anonymous_id) AS unique_visitors
       FROM events WHERE event_name='page_view' AND DATE(created_at) = CURDATE()
       GROUP BY page_path ORDER BY views DESC LIMIT 10`
    );
    const [eventBreakdown] = await db.query(
      `SELECT event_name, COUNT(*) AS count
       FROM events WHERE DATE(created_at) = CURDATE()
       GROUP BY event_name ORDER BY count DESC`
    );
    const [recentSessions] = await db.query(
      `SELECT * FROM sessions WHERE DATE(started_at) = CURDATE()
       ORDER BY started_at DESC LIMIT 20`
    );
    res.json({ summary, topPages, eventBreakdown, recentSessions });
  } catch (err) {
    console.error('[analytics/today]', err.message);
    res.status(500).json({ error: 'Failed to load today data' });
  }
});

// GET /api/analytics/live -- sessions active in last 5 minutes
router.get('/live', guard, async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT s.*,
              (SELECT COUNT(*) FROM events e WHERE e.session_id = s.id) AS event_count_live
       FROM sessions s
       WHERE last_activity_at > DATE_SUB(UTC_TIMESTAMP(3), INTERVAL 5 MINUTE)
       ORDER BY last_activity_at DESC LIMIT 50`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load live data' });
  }
});

module.exports = router;
