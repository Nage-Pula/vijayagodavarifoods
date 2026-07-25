'use strict';
const db = require('./db');

const RETENTION_DAYS = parseInt(process.env.RETENTION_DAYS || '90');

async function purge() {
  try {
    const [evtResult] = await db.query(
      `DELETE FROM events WHERE created_at < DATE_SUB(UTC_TIMESTAMP(3), INTERVAL ? DAY)`,
      [RETENTION_DAYS]
    );
    console.log(`[purge] Deleted ${evtResult.affectedRows} old event rows (>${RETENTION_DAYS} days).`);

    const [sessResult] = await db.query(
      `DELETE FROM sessions
       WHERE ended_at < DATE_SUB(UTC_TIMESTAMP(3), INTERVAL ? DAY)
         AND id NOT IN (SELECT DISTINCT session_id FROM events)`,
      [RETENTION_DAYS]
    );
    console.log(`[purge] Deleted ${sessResult.affectedRows} orphan session rows.`);
  } catch (err) {
    console.error('[purge] Error:', err.message);
    process.exit(1);
  } finally {
    await db.end();
  }
}

purge();
