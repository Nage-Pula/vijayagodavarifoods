const jwt = require('jsonwebtoken');
const db = require('../db');

const JWT_SECRET = process.env.JWT_SECRET || 'vijayagoda-secret-key-super-secure-2026';

const requireAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, JWT_SECRET);
    
    // Fetch user and roles
    const [users] = await db.query('SELECT id, email, name, phone FROM users WHERE id = ?', [decoded.id]);
    if (users.length === 0) {
      return res.status(401).json({ error: 'User no longer exists' });
    }
    const user = users[0];
    
    const [roles] = await db.query('SELECT role FROM user_roles WHERE user_id = ?', [user.id]);
    user.roles = roles.map(r => r.role);
    
    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
};

const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      const decoded = jwt.verify(token, JWT_SECRET);
      const [users] = await db.query('SELECT id, email, name, phone FROM users WHERE id = ?', [decoded.id]);
      if (users.length > 0) {
        const user = users[0];
        const [roles] = await db.query('SELECT role FROM user_roles WHERE user_id = ?', [user.id]);
        user.roles = roles.map(r => r.role);
        req.user = user;
      }
    }
  } catch (err) {
    // ignore token errors on optional auth
  }
  next();
};

const requireAdmin = async (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  const isAdmin = req.user.roles.includes('admin') || 
                  req.user.email === 'vgpulasa@gmail.com' || 
                  req.user.email === 'admin@vijayagoda.com' || 
                  req.user.email === 'abhilash3533@gmail.com';
  if (!isAdmin) {
    return res.status(403).json({ error: 'Admin access forbidden' });
  }
  next();
};

module.exports = { requireAuth, optionalAuth, requireAdmin, JWT_SECRET };
