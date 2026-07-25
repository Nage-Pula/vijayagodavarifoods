require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./db');

const app = express();
app.set('trust proxy', 1);
const PORT = process.env.PORT || 5001;

// Analytics DB migration (auto-runs on startup)
require('./migrations/analytics-tables');

// Middleware
app.use(cors());
app.use(express.json());

// Serve uploaded product images
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/products', require('./routes/products'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/delivery', require('./routes/delivery'));
app.use('/api/pins', require('./routes/pins'));
app.use('/api/customers', require('./routes/customers'));
app.use('/api/agents', require('./routes/agents'));
app.use('/api/admin/users', require('./routes/admin-users'));
app.use('/api/settings', require('./routes/settings'));
app.use('/api/contact', require('./routes/contact'));
app.use('/api/upload', require('./routes/upload'));
app.use('/api/whatsapp', require('./routes/whatsapp'));
app.use('/api/track', require('./routes/track'));
app.use('/api/ingest', require('./routes/ingest'));
app.use('/api/analytics', require('./routes/analytics'));

// Health check endpoint
app.get('/api/health', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT 1 + 1 AS result');
    res.json({ status: 'OK', database: 'connected', timestamp: new Date().toISOString() });
  } catch (error) {
    res.status(500).json({ status: 'ERROR', database: 'disconnected', error: error.message });
  }
});

// Start server
app.listen(PORT, async () => {
  console.log(`🚀 Vijaya Godavari Foods Backend API running on port ${PORT}`);
  try {
    const [rows] = await db.query('SELECT DATABASE() as dbName');
    console.log(`📦 Connected to MySQL Database: ${rows[0].dbName}`);
  } catch (err) {
    console.error('❌ Failed to connect to MySQL database:', err.message);
  }
});
