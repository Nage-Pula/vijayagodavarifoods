require('dotenv').config();
const mysql = require('mysql2/promise');
const fs = require('fs');

const socketPath = process.env.DB_SOCKET || '/tmp/mysql.sock';
const useSocket = !process.env.DB_HOST && fs.existsSync(socketPath);

const pool = mysql.createPool({
  ...(useSocket
    ? { socketPath }
    : { host: process.env.DB_HOST || '127.0.0.1', port: Number(process.env.DB_PORT) || 3306 }),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'Root@1234',
  database: process.env.DB_NAME || 'vijayagoda_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  timezone: '+05:30',
});

module.exports = pool;
