const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const nodemailer = require('nodemailer');
const db = require('../db');
const { requireAuth, JWT_SECRET } = require('../middleware/auth');

// ── DB migration: add OTP and mobile columns on startup ──────────────────────
;(async () => {
  try {
    await db.query(`
      ALTER TABLE users
        ADD COLUMN IF NOT EXISTS mobile VARCHAR(20) DEFAULT NULL,
        ADD COLUMN IF NOT EXISTS otp VARCHAR(4) DEFAULT NULL,
        ADD COLUMN IF NOT EXISTS otp_expires_at DATETIME DEFAULT NULL,
        ADD COLUMN IF NOT EXISTS is_verified TINYINT(1) NOT NULL DEFAULT 0
    `)
    // Mark all existing seeded/admin users as verified
    await db.query(`
      UPDATE users SET is_verified = 1
      WHERE password_hash IS NOT NULL AND password_hash != '' AND is_verified = 0
    `)
  } catch (_) { /* columns likely already exist */ }
})()

// ── Mailer setup ─────────────────────────────────────────────────────────────
// cPanel mail server: emphasis.herosite.pro:465 (SSL/TLS, auth required)
// Set SMTP_USER + SMTP_PASS env vars in cPanel Node.js App settings
function createTransporter() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'emphasis.herosite.pro',
    port: parseInt(process.env.SMTP_PORT || '465'),
    secure: process.env.SMTP_SECURE !== 'false', // default true for port 465
    auth: {
      user: process.env.SMTP_USER || 'admin@vijayagodavarifoods.com',
      pass: process.env.SMTP_PASS || '',
    },
    tls: { rejectUnauthorized: false },
  });
}

function buildOtpEmail(name, otp) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1"/>
</head>
<body style="margin:0;padding:0;background-color:#fef3c7;font-family:Georgia,serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#fef3c7;padding:40px 16px;">
    <tr><td align="center">
      <table width="520" cellpadding="0" cellspacing="0" style="max-width:520px;width:100%;background:#ffffff;border-radius:20px;overflow:hidden;box-shadow:0 8px 40px rgba(146,64,14,0.15);">
        <!-- Header -->
        <tr>
          <td style="background:linear-gradient(135deg,#92400e 0%,#b45309 50%,#d97706 100%);padding:44px 36px 36px;text-align:center;">
            <div style="font-size:48px;line-height:1;margin-bottom:14px;">&#128032;</div>
            <h1 style="margin:0;color:#fef3c7;font-size:22px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;">Vijaya Godavari Foods</h1>
            <p style="margin:8px 0 0;color:#fde68a;font-size:11px;letter-spacing:0.25em;text-transform:uppercase;">Authentic Andhra Seafood &middot; Ubalanka, Konaseema</p>
          </td>
        </tr>
        <!-- Body -->
        <tr>
          <td style="padding:48px 40px 40px;text-align:center;">
            <p style="margin:0 0 6px;color:#78350f;font-size:16px;font-weight:600;">Hello, ${name}!</p>
            <p style="margin:0 0 32px;color:#57534e;font-size:14px;line-height:1.75;">Thank you for joining us. Enter the code below to verify your email address and complete your registration.</p>
            <!-- OTP display box -->
            <table cellpadding="0" cellspacing="0" align="center" style="margin-bottom:28px;">
              <tr>
                <td style="background:#fffbeb;border:2px solid #d97706;border-radius:20px;padding:28px 52px;box-shadow:0 2px 16px rgba(217,119,6,0.12);">
                  <p style="margin:0 0 10px;color:#92400e;font-size:10px;letter-spacing:0.22em;text-transform:uppercase;font-family:Arial,sans-serif;font-weight:700;">Verification Code</p>
                  <p style="margin:0;letter-spacing:16px;font-size:54px;font-weight:700;color:#78350f;font-family:'Courier New',Courier,monospace;padding-left:16px;">${otp}</p>
                </td>
              </tr>
            </table>
            <p style="margin:0 0 6px;color:#57534e;font-size:13px;">Enter this code on the website to activate your account.</p>
            <p style="margin:0 0 36px;">
              <span style="display:inline-block;background:#fef9f0;border:1px solid #fde68a;border-radius:8px;padding:6px 16px;color:#b45309;font-size:12px;font-weight:600;font-family:Arial,sans-serif;">
                &#8987; This code expires in 10 minutes
              </span>
            </p>
            <div style="height:1px;background:#e7e5e4;margin:0 0 28px;"></div>
            <p style="margin:0;color:#a8a29e;font-size:11px;line-height:1.9;font-family:Arial,sans-serif;">If you did not create an account with Vijaya Godavari Foods,<br/>please ignore this email. No action is required.</p>
          </td>
        </tr>
        <!-- Footer -->
        <tr>
          <td style="background:#fafaf9;border-top:1px solid #f5f5f4;padding:20px 40px;text-align:center;">
            <p style="margin:0;color:#a8a29e;font-size:11px;line-height:1.8;font-family:Arial,sans-serif;">
              &copy; 2026 Vijaya Godavari Foods. All rights reserved.<br/>
              Ubalanka, Konaseema District, Andhra Pradesh, India.
            </p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`
}

// ── POST /auth/send-otp ───────────────────────────────────────────────────────
// Step 1 of signup: validate fields, hash password, store pending user, email OTP
router.post('/send-otp', async (req, res) => {
  try {
    const { name, email, mobile, password } = req.body
    if (!name?.trim() || !email?.trim() || !mobile?.trim() || !password) {
      return res.status(400).json({ error: 'Name, email, mobile, and password are all required.' })
    }
    const mobileDigits = mobile.replace(/\D/g, '')
    if (mobileDigits.length < 10) {
      return res.status(400).json({ error: 'Mobile number must be at least 10 digits.' })
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' })
    }

    const emailLower = email.toLowerCase().trim()

    const [existing] = await db.query(
      'SELECT id, is_verified FROM users WHERE email = ?', [emailLower]
    )
    if (existing.length > 0 && existing[0].is_verified === 1) {
      return res.status(409).json({ error: 'This email is already registered. Please sign in.' })
    }

    const otp = String(Math.floor(1000 + Math.random() * 9000))
    const otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000)
    const passwordHash = await bcrypt.hash(password, 10)

    if (existing.length > 0) {
      await db.query(
        'UPDATE users SET name=?, mobile=?, password_hash=?, otp=?, otp_expires_at=?, is_verified=0 WHERE email=?',
        [name.trim(), mobileDigits, passwordHash, otp, otpExpiresAt, emailLower]
      )
    } else {
      const id = crypto.randomUUID()
      await db.query(
        'INSERT INTO users (id, email, name, mobile, password_hash, otp, otp_expires_at, is_verified) VALUES (?,?,?,?,?,?,?,0)',
        [id, emailLower, name.trim(), mobileDigits, passwordHash, otp, otpExpiresAt]
      )
    }

    try {
      const transporter = createTransporter()
      await transporter.sendMail({
        from: `"Vijaya Godavari Foods" <${process.env.SMTP_FROM || process.env.SMTP_USER || 'admin@vijayagodavarifoods.com'}>`,
        to: emailLower,
        subject: `${otp} is your Vijaya Godavari Foods verification code`,
        html: buildOtpEmail(name.trim(), otp),
      })
    } catch (mailErr) {
      console.error('send-otp mail error:', mailErr)
      return res.status(503).json({
        error: 'Could not send the verification email. Please check your email address and try again, or contact support.',
      })
    }

    res.json({ success: true })
  } catch (error) {
    console.error('send-otp db error:', error)
    res.status(500).json({ error: 'Server error. Please try again.' })
  }
})

// ── POST /auth/verify-otp ─────────────────────────────────────────────────────
// Step 2 of signup: validate OTP, activate user, return JWT
router.post('/verify-otp', async (req, res) => {
  try {
    const { email, otp } = req.body
    if (!email || !otp) {
      return res.status(400).json({ error: 'Email and code are required.' })
    }

    const emailLower = email.toLowerCase().trim()
    const [users] = await db.query(
      'SELECT * FROM users WHERE email = ? AND is_verified = 0', [emailLower]
    )
    if (users.length === 0) {
      return res.status(400).json({ error: 'No pending registration found. Please start again.' })
    }

    const user = users[0]

    if (user.otp !== String(otp).trim()) {
      return res.status(400).json({ error: 'Incorrect code. Please check and try again.' })
    }
    if (new Date(user.otp_expires_at) < new Date()) {
      return res.status(400).json({ error: 'Code has expired. Please request a new one.' })
    }

    await db.query(
      'UPDATE users SET is_verified=1, otp=NULL, otp_expires_at=NULL WHERE id=?', [user.id]
    )

    const [roleCheck] = await db.query('SELECT id FROM user_roles WHERE user_id=?', [user.id])
    if (roleCheck.length === 0) {
      await db.query(
        'INSERT INTO user_roles (id, user_id, role) VALUES (?,?,?)',
        [crypto.randomUUID(), user.id, 'customer']
      )
    }

    const [rolesRows] = await db.query('SELECT role FROM user_roles WHERE user_id=?', [user.id])
    const roles = rolesRows.map(r => r.role)

    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' })

    res.json({
      token,
      user: { id: user.id, email: user.email, name: user.name, phone: user.mobile, roles },
    })
  } catch (error) {
    console.error('verify-otp error:', error)
    res.status(500).json({ error: 'Server error during verification.' })
  }
})

// ── POST /auth/register (legacy — OTP flow now preferred) ────────────────────
router.post('/register', async (req, res) => {
  try {
    const { email, password, name, phone } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const [existing] = await db.query('SELECT id FROM users WHERE email = ?', [email.toLowerCase()]);
    if (existing.length > 0) {
      return res.status(409).json({ error: 'User with this email already exists' });
    }

    const id = crypto.randomUUID();
    const passwordHash = await bcrypt.hash(password, 10);

    await db.query(
      'INSERT INTO users (id, email, password_hash, name, phone, is_verified) VALUES (?, ?, ?, ?, ?, 1)',
      [id, email.toLowerCase(), passwordHash, name || null, phone || null]
    );

    const role = (email.toLowerCase() === 'vgpulasa@gmail.com' || email.toLowerCase() === 'admin@vijayagoda.com') ? 'admin' : 'customer';
    await db.query(
      'INSERT INTO user_roles (id, user_id, role) VALUES (?, ?, ?)',
      [crypto.randomUUID(), id, role]
    );

    const token = jwt.sign({ id, email: email.toLowerCase() }, JWT_SECRET, { expiresIn: '7d' });

    res.status(201).json({
      token,
      user: { id, email: email.toLowerCase(), name, phone, roles: [role] }
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ error: 'Server error during registration' });
  }
});

// ── POST /auth/login ──────────────────────────────────────────────────────────
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }

    const [users] = await db.query('SELECT * FROM users WHERE email = ?', [email.toLowerCase()]);
    if (users.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    const user = users[0];

    if (!user.is_verified) {
      return res.status(401).json({ error: 'Please verify your email first. Check your inbox for the 4-digit code.' });
    }

    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const [rolesRows] = await db.query('SELECT role FROM user_roles WHERE user_id = ?', [user.id]);
    const roles = rolesRows.map(r => r.role);

    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });

    res.json({
      token,
      user: { id: user.id, email: user.email, name: user.name, phone: user.phone, roles }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Server error during login' });
  }
});

// ── GET /auth/me ──────────────────────────────────────────────────────────────
router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

// ── PATCH /auth/profile ───────────────────────────────────────────────────────
router.patch('/profile', requireAuth, async (req, res) => {
  try {
    const { name, phone } = req.body;
    await db.query('UPDATE users SET name = COALESCE(?, name), phone = COALESCE(?, phone) WHERE id = ?', [name, phone, req.user.id]);
    res.json({ message: 'Profile updated successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Error updating profile' });
  }
});

// ── GET /auth/addresses ───────────────────────────────────────────────────────
router.get('/addresses', requireAuth, async (req, res) => {
  try {
    const [addresses] = await db.query('SELECT * FROM addresses WHERE user_id = ? ORDER BY is_primary DESC, created_at DESC', [req.user.id]);
    res.json(addresses);
  } catch (error) {
    res.status(500).json({ error: 'Error fetching addresses' });
  }
});

// ── POST /auth/addresses ──────────────────────────────────────────────────────
router.post('/addresses', requireAuth, async (req, res) => {
  try {
    const { full_name, phone, address_line, pin_code, city, state, is_primary } = req.body;
    const id = crypto.randomUUID();
    if (is_primary) {
      await db.query('UPDATE addresses SET is_primary = 0 WHERE user_id = ?', [req.user.id]);
    }
    await db.query(
      'INSERT INTO addresses (id, user_id, full_name, phone, address_line, pin_code, city, state, is_primary) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [id, req.user.id, full_name, phone, address_line, pin_code, city, state || 'Andhra Pradesh', is_primary ? 1 : 0]
    );
    const [created] = await db.query('SELECT * FROM addresses WHERE id = ?', [id]);
    res.status(201).json(created[0]);
  } catch (error) {
    res.status(500).json({ error: 'Error creating address' });
  }
});

// ── PATCH /auth/addresses/:id ─────────────────────────────────────────────────
router.patch('/addresses/:id', requireAuth, async (req, res) => {
  try {
    const { is_primary, full_name, phone, address_line, pin_code, city, state } = req.body;
    if (is_primary) {
      await db.query('UPDATE addresses SET is_primary = 0 WHERE user_id = ?', [req.user.id]);
    }
    await db.query(
      'UPDATE addresses SET full_name=COALESCE(?,full_name), phone=COALESCE(?,phone), address_line=COALESCE(?,address_line), pin_code=COALESCE(?,pin_code), city=COALESCE(?,city), state=COALESCE(?,state), is_primary=COALESCE(?,is_primary) WHERE id=? AND user_id=?',
      [full_name, phone, address_line, pin_code, city, state, is_primary ? 1 : 0, req.params.id, req.user.id]
    );
    res.json({ message: 'Address updated' });
  } catch (error) {
    res.status(500).json({ error: 'Error updating address' });
  }
});

// ── DELETE /auth/addresses/:id ────────────────────────────────────────────────
router.delete('/addresses/:id', requireAuth, async (req, res) => {
  try {
    await db.query('DELETE FROM addresses WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    res.json({ message: 'Address deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Error deleting address' });
  }
});

// ── POST /auth/reset-password ─────────────────────────────────────────────────
router.post('/reset-password', async (req, res) => {
  try {
    const { token, newPassword } = req.body;
    if (!token || !newPassword || newPassword.length < 8) {
      return res.status(400).json({ error: 'Valid token and password (min 8 chars) required' });
    }
    let payload;
    try { payload = jwt.verify(token, JWT_SECRET); } catch {
      return res.status(400).json({ error: 'Reset link has expired or is invalid' });
    }
    if (payload.type !== 'password_reset') {
      return res.status(400).json({ error: 'Invalid reset token' });
    }
    const [users] = await db.query('SELECT id FROM users WHERE id = ?', [payload.userId]);
    if (users.length === 0) return res.status(404).json({ error: 'User not found' });

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await db.query('UPDATE users SET password_hash = ? WHERE id = ?', [passwordHash, payload.userId]);
    res.json({ success: true });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ error: 'Server error during password reset' });
  }
});

module.exports = router;
