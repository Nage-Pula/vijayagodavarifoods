const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const { requireAuth, requireAdmin, JWT_SECRET } = require('../middleware/auth');

router.get('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT u.id, u.email, u.name, u.phone, u.created_at,
             GROUP_CONCAT(r.role ORDER BY r.role SEPARATOR ',') AS roles
      FROM users u
      LEFT JOIN user_roles r ON r.user_id = u.id
      GROUP BY u.id
      ORDER BY u.created_at DESC
    `);
    const users = rows.map(u => ({ ...u, roles: u.roles ? u.roles.split(',') : [] }));
    res.json(users);
  } catch (error) {
    console.error('List users error:', error);
    res.status(500).json({ error: 'Failed to list users' });
  }
});

router.patch('/:id/password', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { newPassword } = req.body;
    if (!newPassword || newPassword.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters' });
    }
    const [existing] = await db.query('SELECT id FROM users WHERE id = ?', [req.params.id]);
    if (existing.length === 0) return res.status(404).json({ error: 'User not found' });

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await db.query('UPDATE users SET password_hash = ? WHERE id = ?', [passwordHash, req.params.id]);
    res.json({ success: true });
  } catch (error) {
    console.error('Set password error:', error);
    res.status(500).json({ error: 'Failed to set password' });
  }
});

router.post('/:id/reset-link', requireAuth, requireAdmin, async (req, res) => {
  try {
    const [users] = await db.query('SELECT id, email FROM users WHERE id = ?', [req.params.id]);
    if (users.length === 0) return res.status(404).json({ error: 'User not found' });

    const user = users[0];
    const token = jwt.sign(
      { userId: user.id, email: user.email, type: 'password_reset' },
      JWT_SECRET,
      { expiresIn: '24h' }
    );
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    res.json({ link: `${frontendUrl}/auth/reset-password?token=${token}` });
  } catch (error) {
    console.error('Reset link error:', error);
    res.status(500).json({ error: 'Failed to generate reset link' });
  }
});

router.post('/:id/impersonate', requireAuth, requireAdmin, async (req, res) => {
  try {
    const [users] = await db.query('SELECT id, email, name, phone FROM users WHERE id = ?', [req.params.id]);
    if (users.length === 0) return res.status(404).json({ error: 'User not found' });

    const user = users[0];
    const [rolesRows] = await db.query('SELECT role FROM user_roles WHERE user_id = ?', [user.id]);
    const roles = rolesRows.map(r => r.role);
    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { ...user, roles } });
  } catch (error) {
    console.error('Impersonate error:', error);
    res.status(500).json({ error: 'Failed to generate impersonation token' });
  }
});

module.exports = router;
