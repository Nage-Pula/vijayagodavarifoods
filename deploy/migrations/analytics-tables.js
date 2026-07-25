'use strict';
const db = require('../db');

;(async () => {
  try {
    // sessions table
    await db.query(`
      CREATE TABLE IF NOT EXISTS sessions (
        id CHAR(36) NOT NULL,
        anonymous_id CHAR(36) NOT NULL,
        user_id VARCHAR(36) NULL,
        ip VARCHAR(45) NULL,
        user_agent TEXT,
        device_type VARCHAR(20) NULL,
        browser VARCHAR(50) NULL,
        os VARCHAR(50) NULL,
        referrer TEXT NULL,
        referrer_category VARCHAR(20) NULL,
        utm_source VARCHAR(100) NULL,
        utm_medium VARCHAR(100) NULL,
        utm_campaign VARCHAR(100) NULL,
        utm_term VARCHAR(100) NULL,
        utm_content VARCHAR(100) NULL,
        landing_page VARCHAR(255) NULL,
        exit_page VARCHAR(255) NULL,
        country VARCHAR(120) NULL,
        city VARCHAR(120) NULL,
        started_at DATETIME(3) NOT NULL,
        last_activity_at DATETIME(3) NOT NULL,
        ended_at DATETIME(3) NULL,
        page_view_count INT NOT NULL DEFAULT 0,
        event_count INT NOT NULL DEFAULT 0,
        is_bounce TINYINT NOT NULL DEFAULT 0,
        is_returning TINYINT NOT NULL DEFAULT 0,
        created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        PRIMARY KEY (id),
        INDEX idx_anon (anonymous_id),
        INDEX idx_user (user_id),
        INDEX idx_last (last_activity_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // events table (raw)
    await db.query(`
      CREATE TABLE IF NOT EXISTS events (
        id BIGINT NOT NULL AUTO_INCREMENT,
        session_id CHAR(36) NOT NULL,
        anonymous_id CHAR(36) NOT NULL,
        user_id VARCHAR(36) NULL,
        event_type VARCHAR(30) NOT NULL,
        event_name VARCHAR(100) NOT NULL,
        page_path VARCHAR(255) NULL,
        page_title VARCHAR(255) NULL,
        target_selector VARCHAR(255) NULL,
        target_text VARCHAR(255) NULL,
        metadata JSON NULL,
        referrer TEXT NULL,
        ip VARCHAR(45) NULL,
        device_type VARCHAR(20) NULL,
        duration_ms INT NULL,
        scroll_depth TINYINT NULL,
        created_at DATETIME(3) NOT NULL,
        PRIMARY KEY (id),
        INDEX idx_anon_time (anonymous_id, created_at),
        INDEX idx_user_time (user_id, created_at),
        INDEX idx_session (session_id),
        INDEX idx_page_time (page_path, created_at),
        INDEX idx_type_time (event_type, created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // Rollup: daily page views
    await db.query(`
      CREATE TABLE IF NOT EXISTS daily_page_views (
        date DATE NOT NULL,
        page_path VARCHAR(255) NOT NULL,
        views INT NOT NULL DEFAULT 0,
        unique_visitors INT NOT NULL DEFAULT 0,
        avg_duration_ms INT NOT NULL DEFAULT 0,
        PRIMARY KEY (date, page_path)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // Rollup: daily events
    await db.query(`
      CREATE TABLE IF NOT EXISTS daily_events (
        date DATE NOT NULL,
        event_type VARCHAR(30) NOT NULL,
        event_name VARCHAR(100) NOT NULL,
        target_selector VARCHAR(255) NOT NULL DEFAULT '',
        count INT NOT NULL DEFAULT 0,
        unique_visitors INT NOT NULL DEFAULT 0,
        PRIMARY KEY (date, event_type, event_name, target_selector)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // Rollup: daily active users
    await db.query(`
      CREATE TABLE IF NOT EXISTS daily_active_users (
        date DATE NOT NULL,
        dau INT NOT NULL DEFAULT 0,
        new_visitors INT NOT NULL DEFAULT 0,
        returning_visitors INT NOT NULL DEFAULT 0,
        sessions INT NOT NULL DEFAULT 0,
        avg_session_ms BIGINT NOT NULL DEFAULT 0,
        bounce_rate_bps INT NOT NULL DEFAULT 0,
        PRIMARY KEY (date)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // Rollup: daily entry sources
    await db.query(`
      CREATE TABLE IF NOT EXISTS daily_entry_sources (
        date DATE NOT NULL,
        landing_page VARCHAR(255) NOT NULL DEFAULT '/',
        referrer_category VARCHAR(20) NOT NULL DEFAULT 'direct',
        sessions INT NOT NULL DEFAULT 0,
        PRIMARY KEY (date, landing_page, referrer_category)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // Rollup: daily device breakdown
    await db.query(`
      CREATE TABLE IF NOT EXISTS daily_device_breakdown (
        date DATE NOT NULL,
        device_type VARCHAR(20) NOT NULL DEFAULT '',
        browser VARCHAR(50) NOT NULL DEFAULT '',
        os VARCHAR(50) NOT NULL DEFAULT '',
        sessions INT NOT NULL DEFAULT 0,
        PRIMARY KEY (date, device_type, browser, os)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // Rollup: daily funnel
    await db.query(`
      CREATE TABLE IF NOT EXISTS daily_funnel (
        date DATE NOT NULL,
        step VARCHAR(30) NOT NULL,
        count INT NOT NULL DEFAULT 0,
        PRIMARY KEY (date, step)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    console.log('Analytics tables ready.');
  } catch (err) {
    console.error('Analytics migration error:', err.message);
  }
})();
