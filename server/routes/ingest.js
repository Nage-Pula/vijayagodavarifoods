'use strict';
const express = require('express');
const rateLimit = require('express-rate-limit');
const { UAParser } = require('ua-parser-js');
const db = require('../db');
const { geolocateIP } = require('../lib/trackHelpers');

const router = express.Router();

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) =>
    req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.ip || '0.0.0.0',
  handler: (req, res) => res.status(204).end(),
});

const BOT_RE = /bot|crawler|spider|headless|googlebot|bingbot|baiduspider|yandex|facebookexternalhit|slurp|duckduckbot|semrush|ahrefsbot|mj12bot/i;

function classifyReferrer(ref) {
  if (!ref) return 'direct';
  try {
    const host = new URL(ref).hostname;
    if (/google|bing|yahoo|duckduckgo|baidu|yandex/i.test(host)) return 'search';
    if (/facebook|instagram|twitter|linkedin|youtube|whatsapp|t\.co|reddit/i.test(host)) return 'social';
    return 'referral';
  } catch {
    return 'direct';
  }
}

router.post('/', limiter, async (req, res) => {
  res.status(204).end();

  try {
    const { anonymous_id, session_id, events, utm } = req.body || {};
    if (!anonymous_id || !session_id || !Array.isArray(events) || events.length === 0) return;

    const ua = req.headers['user-agent'] || '';
    if (BOT_RE.test(ua)) return;

    const ip = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.ip || null;
    const parser = new UAParser(ua);
    const uaResult = parser.getResult();
    const deviceType = uaResult.device.type === 'mobile' ? 'Mobile'
      : uaResult.device.type === 'tablet' ? 'Tablet'
      : 'Desktop';
    const browser = uaResult.browser.name || null;
    const os = uaResult.os.name || null;

    const firstEvent = events[0];
    const lastEvent = events[events.length - 1];
    const referrer = firstEvent.referrer || null;
    const referrerCategory = classifyReferrer(referrer);
    const landingPage = firstEvent.page_path || null;
    const exitPage = lastEvent.page_path || null;

    const pageViewCount = events.filter(e => e.event_name === 'page_view').length;
    const eventCount = events.length;

    // Check if this anonymous_id has any prior sessions (returning visitor)
    const [[priorRow]] = await db.query(
      'SELECT COUNT(*) AS cnt FROM sessions WHERE anonymous_id = ? AND id != ?',
      [anonymous_id, session_id]
    );
    const isReturning = (priorRow?.cnt || 0) > 0 ? 1 : 0;

    const now = new Date();
    const startedAt = firstEvent.ts ? new Date(firstEvent.ts) : now;

    // Geolocation: prefer GPS (sent by browser), fall back to IP lookup
    const clientGeo = req.body?.geo;
    let geoCity = null, geoCountry = null;
    if (clientGeo?.source === 'gps' && (clientGeo.city || clientGeo.country)) {
      geoCity = clientGeo.city || null;
      geoCountry = clientGeo.country || null;
    } else {
      const ipGeo = await geolocateIP(ip);
      geoCity = ipGeo.city || null;
      geoCountry = ipGeo.country || null;
    }

    await db.query(`
      INSERT INTO sessions
        (id, anonymous_id, user_id, ip, user_agent, device_type, browser, os,
         referrer, referrer_category, utm_source, utm_medium, utm_campaign, utm_term, utm_content,
         landing_page, exit_page, country, city, started_at, last_activity_at, page_view_count, event_count, is_returning)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        last_activity_at = VALUES(last_activity_at),
        exit_page = VALUES(exit_page),
        page_view_count = page_view_count + VALUES(page_view_count),
        event_count = event_count + VALUES(event_count),
        user_id = COALESCE(user_id, VALUES(user_id)),
        city = COALESCE(city, VALUES(city)),
        country = COALESCE(country, VALUES(country))
    `, [
      session_id,
      anonymous_id,
      events.find(e => e.user_id)?.user_id || null,
      ip,
      ua.substring(0, 500),
      deviceType,
      browser,
      os,
      referrer,
      referrerCategory,
      utm?.source || null,
      utm?.medium || null,
      utm?.campaign || null,
      utm?.term || null,
      utm?.content || null,
      landingPage,
      exitPage,
      geoCountry,
      geoCity,
      startedAt,
      now,
      pageViewCount,
      eventCount,
      isReturning,
    ]);

    if (events.length > 0) {
      const placeholders = events.map(() => '(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').join(',');
      const values = events.flatMap(e => [
        session_id,
        anonymous_id,
        e.user_id || null,
        e.event_type || 'custom',
        e.event_name || 'custom',
        (e.page_path || '').substring(0, 255),
        (e.page_title || '').substring(0, 255),
        (e.target_selector || '').substring(0, 255) || null,
        (e.target_text || '').substring(0, 255) || null,
        e.metadata ? JSON.stringify(e.metadata) : null,
        (e.referrer || '').substring(0, 2000) || null,
        ip,
        deviceType,
        e.duration_ms != null ? parseInt(e.duration_ms) : null,
        e.scroll_depth != null ? parseInt(e.scroll_depth) : null,
        e.ts ? new Date(e.ts) : now,
      ]);
      await db.query(
        `INSERT INTO events (session_id, anonymous_id, user_id, event_type, event_name,
           page_path, page_title, target_selector, target_text, metadata,
           referrer, ip, device_type, duration_ms, scroll_depth, created_at)
         VALUES ${placeholders}`,
        values
      );
    }
  } catch (err) {
    console.error('[ingest] error:', err.message);
  }
});

module.exports = router;
