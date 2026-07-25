require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const helmet = require('helmet');
const db = require('./db');

const app = express();
app.set('trust proxy', 1);
const PORT = process.env.PORT || 3000;

// Analytics DB migration (auto-runs on startup)
require('./migrations/analytics-tables');

// Security headers
app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false,
}));

// CORS: restrict to production domain in production, open in development
const corsOrigins =
  process.env.NODE_ENV === 'production'
    ? ['https://vijayagodavarifoods.com', 'https://www.vijayagodavarifoods.com']
    : true;

app.use(cors({ origin: corsOrigins }));

// Force HTTPS in production (LiteSpeed/Passenger sets X-Forwarded-Proto)
if (process.env.NODE_ENV === 'production') {
  app.use((req, res, next) => {
    if (req.headers['x-forwarded-proto'] && req.headers['x-forwarded-proto'] !== 'https') {
      return res.redirect(301, 'https://' + req.headers.host + req.url);
    }
    next();
  });
}

app.use(express.json());

// Serve uploaded product images
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Serve built frontend (React SPA)
app.use(express.static(path.join(__dirname, 'public')));

// API Routes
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

// Health check
app.get('/api/health', async (req, res) => {
  try {
    await db.query('SELECT 1 + 1 AS result');
    res.json({ status: 'OK', database: 'connected', timestamp: new Date().toISOString() });
  } catch (error) {
    res.status(500).json({ status: 'ERROR', database: 'disconnected', error: error.message });
  }
});

// Prerendered pages: serve static HTML for SEO-critical routes before the SPA catch-all
app.get('/pulasa', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'pulasa.html'));
});

// SPA fallback: serve index.html for all non-API routes so React Router works
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, async () => {
  console.log('Vijaya Godavari Foods API running on port ' + PORT);
  try {
    const [rows] = await db.query('SELECT DATABASE() as dbName');
    console.log('Connected to MySQL database: ' + rows[0].dbName);
  } catch (err) {
    console.error('Failed to connect to MySQL database:', err.message);
  }
});
