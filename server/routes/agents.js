const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const db = require('../db');
const { requireAuth, requireAdmin } = require('../middleware/auth');

// Admin: Get all staff members (Admins + Call Agents)
router.get('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const [staff] = await db.query(`
      SELECT ur.user_id, u.email, u.name, ur.role, ur.granted_at 
      FROM user_roles ur
      JOIN users u ON ur.user_id = u.id
      WHERE ur.role IN ('admin', 'call_agent')
      ORDER BY ur.role ASC, ur.granted_at DESC
    `);
    res.json(staff);
  } catch (error) {
    console.error('Fetch staff error:', error);
    res.status(500).json({ error: 'Failed to fetch staff list' });
  }
});

// Admin: Grant role by email
router.post('/grant', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { email, role } = req.body;
    if (!email) return res.status(400).json({ error: 'Email is required' });

    const [users] = await db.query('SELECT id FROM users WHERE email = ?', [email.toLowerCase()]);
    if (users.length === 0) {
      return res.status(404).json({ error: 'User must sign up first at /auth before being granted agent access.' });
    }
    const userId = users[0].id;
    const targetRole = role || 'call_agent';

    // Delete existing non-admin roles or replace
    await db.query('DELETE FROM user_roles WHERE user_id = ? AND role != "admin"', [userId]);
    await db.query(
      'INSERT INTO user_roles (id, user_id, role) VALUES (?, ?, ?)',
      [crypto.randomUUID(), userId, targetRole]
    );

    res.status(201).json({ message: `${targetRole} access granted successfully` });
  } catch (error) {
    console.error('Grant agent error:', error);
    res.status(500).json({ error: 'Failed to grant role' });
  }
});

// Admin: Revoke role
router.delete('/:userId', requireAuth, requireAdmin, async (req, res) => {
  try {
    await db.query('DELETE FROM user_roles WHERE user_id = ? AND role IN ("admin", "call_agent")', [req.params.userId]);
    res.json({ message: 'Role revoked successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to revoke role' });
  }
});

module.exports = router;
