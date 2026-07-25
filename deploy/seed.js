// Seed script for Vijaya Godavari Foods production database.
// Run once after importing schema.sql: node seed.js
// Safe to run multiple times (uses INSERT IGNORE).

require('dotenv').config();
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 5,
});

const accounts = [
  { email: 'admin@vijayagodavarifoods.com',   password: 'Admin@1234', role: 'admin' },
  { email: 'manager@vijayagodavarifoods.com', password: 'Admin@1234', role: 'admin' },
  { email: 'user1@vijayagodavarifoods.com',   password: 'Test@1234',  role: 'customer' },
  { email: 'user2@vijayagodavarifoods.com',   password: 'Test@1234',  role: 'customer' },
];

async function seed() {
  const conn = await pool.getConnection();
  try {
    for (const account of accounts) {
      const id = crypto.randomUUID();
      const hash = await bcrypt.hash(account.password, 12);

      await conn.query(
        `INSERT IGNORE INTO users (id, email, password_hash, name, role)
         VALUES (?, ?, ?, ?, ?)`,
        [id, account.email, hash, account.email.split('@')[0], account.role]
      );

      // Fetch the actual ID (in case INSERT IGNORE skipped due to duplicate)
      const [[user]] = await conn.query('SELECT id FROM users WHERE email = ?', [account.email]);

      if (account.role === 'admin') {
        await conn.query(
          `INSERT IGNORE INTO user_roles (id, user_id, role)
           VALUES (?, ?, 'admin')`,
          [crypto.randomUUID(), user.id]
        );
      }

      console.log('Seeded: ' + account.email + ' (' + account.role + ')');
    }
    console.log('Seed complete.');
  } finally {
    conn.release();
    await pool.end();
  }
}

seed().catch(err => {
  console.error('Seed error:', err.message);
  process.exit(1);
});
