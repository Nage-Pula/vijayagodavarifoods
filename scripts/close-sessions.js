'use strict';
const db = require('./db');

async function closeSessions() {
  try {
    const [result] = await db.query(`
      UPDATE sessions
      SET
        ended_at = UTC_TIMESTAMP(3),
        is_bounce = IF(page_view_count <= 1, 1, 0),
        exit_page = (
          SELECT page_path FROM events
          WHERE session_id = sessions.id AND page_path IS NOT NULL
          ORDER BY created_at DESC LIMIT 1
        )
      WHERE ended_at IS NULL
        AND last_activity_at < DATE_SUB(UTC_TIMESTAMP(3), INTERVAL 30 MINUTE)
    `);
    console.log(`[close-sessions] Closed ${result.affectedRows} stale sessions.`);
  } catch (err) {
    console.error('[close-sessions] Error:', err.message);
    process.exit(1);
  } finally {
    await db.end();
  }
}

closeSessions();
