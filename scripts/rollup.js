'use strict';
const db = require('./db');
const https = require('https');

// Yesterday in UTC
const yesterday = (() => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
})();

function geolocate(ip) {
  return new Promise(resolve => {
    if (!ip || /^(10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.|127\.|::1|localhost)/i.test(ip)) {
      return resolve(null);
    }
    const req = https.get(`https://ipapi.co/${ip}/json/`, { timeout: 5000 }, res => {
      let body = '';
      res.on('data', d => { body += d; });
      res.on('end', () => {
        try {
          const j = JSON.parse(body);
          if (j.error) return resolve(null);
          resolve({ country: j.country_name || null, city: j.city || null });
        } catch { resolve(null); }
      });
    });
    req.on('error', () => resolve(null));
    req.on('timeout', () => { req.destroy(); resolve(null); });
  });
}

async function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

async function run() {
  try {
    console.log(`[rollup] Rolling up ${yesterday} (UTC)...`);

    // 1. Close stale sessions first
    await db.query(`
      UPDATE sessions
      SET ended_at = UTC_TIMESTAMP(3),
          is_bounce = IF(page_view_count <= 1, 1, 0),
          exit_page = (
            SELECT page_path FROM events
            WHERE session_id = sessions.id AND page_path IS NOT NULL
            ORDER BY created_at DESC LIMIT 1
          )
      WHERE ended_at IS NULL
        AND last_activity_at < DATE_SUB(UTC_TIMESTAMP(3), INTERVAL 30 MINUTE)
    `);

    // 2. daily_page_views
    await db.query(`
      INSERT INTO daily_page_views (date, page_path, views, unique_visitors, avg_duration_ms)
      SELECT
        DATE(created_at) AS date,
        page_path,
        COUNT(*) AS views,
        COUNT(DISTINCT anonymous_id) AS unique_visitors,
        AVG(COALESCE(duration_ms, 0)) AS avg_duration_ms
      FROM events
      WHERE event_name = 'page_view'
        AND DATE(created_at) = ?
        AND page_path IS NOT NULL
      GROUP BY DATE(created_at), page_path
      ON DUPLICATE KEY UPDATE
        views = VALUES(views),
        unique_visitors = VALUES(unique_visitors),
        avg_duration_ms = VALUES(avg_duration_ms)
    `, [yesterday]);

    // 3. daily_events
    await db.query(`
      INSERT INTO daily_events (date, event_type, event_name, target_selector, count, unique_visitors)
      SELECT
        DATE(created_at) AS date,
        event_type,
        event_name,
        COALESCE(target_selector, '') AS target_selector,
        COUNT(*) AS count,
        COUNT(DISTINCT anonymous_id) AS unique_visitors
      FROM events
      WHERE DATE(created_at) = ?
      GROUP BY DATE(created_at), event_type, event_name, COALESCE(target_selector, '')
      ON DUPLICATE KEY UPDATE
        count = VALUES(count),
        unique_visitors = VALUES(unique_visitors)
    `, [yesterday]);

    // 4. daily_active_users
    await db.query(`
      INSERT INTO daily_active_users (date, dau, new_visitors, returning_visitors, sessions, avg_session_ms, bounce_rate_bps)
      SELECT
        ? AS date,
        COUNT(DISTINCT anonymous_id) AS dau,
        SUM(IF(is_returning = 0, 1, 0)) AS new_visitors,
        SUM(IF(is_returning = 1, 1, 0)) AS returning_visitors,
        COUNT(*) AS sessions,
        AVG(CASE WHEN ended_at IS NOT NULL
          THEN TIMESTAMPDIFF(SECOND, started_at, ended_at) * 1000
          ELSE NULL END) AS avg_session_ms,
        ROUND(AVG(is_bounce) * 10000) AS bounce_rate_bps
      FROM sessions
      WHERE DATE(started_at) = ?
      ON DUPLICATE KEY UPDATE
        dau = VALUES(dau),
        new_visitors = VALUES(new_visitors),
        returning_visitors = VALUES(returning_visitors),
        sessions = VALUES(sessions),
        avg_session_ms = VALUES(avg_session_ms),
        bounce_rate_bps = VALUES(bounce_rate_bps)
    `, [yesterday, yesterday]);

    // 5. daily_entry_sources
    await db.query(`
      INSERT INTO daily_entry_sources (date, landing_page, referrer_category, sessions)
      SELECT
        ? AS date,
        COALESCE(landing_page, '/') AS landing_page,
        COALESCE(referrer_category, 'direct') AS referrer_category,
        COUNT(*) AS sessions
      FROM sessions
      WHERE DATE(started_at) = ?
      GROUP BY COALESCE(landing_page, '/'), COALESCE(referrer_category, 'direct')
      ON DUPLICATE KEY UPDATE sessions = VALUES(sessions)
    `, [yesterday, yesterday]);

    // 6. daily_device_breakdown
    await db.query(`
      INSERT INTO daily_device_breakdown (date, device_type, browser, os, sessions)
      SELECT
        ? AS date,
        COALESCE(device_type, '') AS device_type,
        COALESCE(browser, '') AS browser,
        COALESCE(os, '') AS os,
        COUNT(*) AS sessions
      FROM sessions
      WHERE DATE(started_at) = ?
      GROUP BY COALESCE(device_type, ''), COALESCE(browser, ''), COALESCE(os, '')
      ON DUPLICATE KEY UPDATE sessions = VALUES(sessions)
    `, [yesterday, yesterday]);

    // 7. daily_funnel
    const funnelSteps = [
      ['product_view', `SELECT COUNT(*) AS cnt FROM events WHERE event_name = 'page_view' AND page_path LIKE '/products%' AND DATE(created_at) = ?`],
      ['order_click',  `SELECT COUNT(*) AS cnt FROM events WHERE event_name IN ('order_click','order-click') AND DATE(created_at) = ?`],
      ['place_order',  `SELECT COUNT(*) AS cnt FROM orders WHERE DATE(created_at) = ?`],
    ];
    for (const [step, sql] of funnelSteps) {
      const [[row]] = await db.query(sql, [yesterday]);
      await db.query(
        `INSERT INTO daily_funnel (date, step, count) VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE count = VALUES(count)`,
        [yesterday, step, row?.cnt || 0]
      );
    }

    // 8. Geo backfill: fill country/city for sessions missing geo, in batches of 15
    const [missing] = await db.query(
      `SELECT id, ip FROM sessions WHERE country IS NULL AND ip IS NOT NULL AND ip != '' LIMIT 60`
    );
    console.log(`[rollup] Geo backfill: ${missing.length} sessions need geo.`);
    for (let i = 0; i < missing.length; i++) {
      const { id, ip } = missing[i];
      const geo = await geolocate(ip);
      if (geo) {
        await db.query(
          `UPDATE sessions SET country = ?, city = ? WHERE id = ?`,
          [geo.country, geo.city, id]
        );
      }
      // 150ms delay to stay under ipapi.co free rate limit (30k/month)
      await sleep(150);
    }

    console.log(`[rollup] Done for ${yesterday}.`);
  } catch (err) {
    console.error('[rollup] Fatal:', err.message);
    process.exit(1);
  } finally {
    await db.end();
  }
}

run();
