const express = require('express');
const router = express.Router();
const nodemailer = require('nodemailer');
const db = require('../db');

const ADMIN_EMAIL = 'admin@crawlup.in';

function createTransporter() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

router.post('/', async (req, res) => {
  const { name, email, message } = req.body;
  if (!name?.trim() || !email?.trim() || !message?.trim()) {
    return res.status(400).json({ error: 'Name, email, and message are required' });
  }

  try {
    // Fetch business email from settings
    let settingsEmail = '';
    try {
      const [rows] = await db.query("SELECT `value` FROM settings WHERE `key` = 'email'");
      if (rows.length > 0) settingsEmail = rows[0].value;
    } catch (_) {
      // settings table may not exist yet
    }

    const recipients = [ADMIN_EMAIL];
    if (settingsEmail && settingsEmail.toLowerCase() !== ADMIN_EMAIL.toLowerCase()) {
      recipients.push(settingsEmail);
    }

    const transporter = createTransporter();
    await transporter.sendMail({
      from: `"Vijaya Godavari Foods" <${process.env.SMTP_USER}>`,
      to: recipients.join(', '),
      replyTo: `"${name}" <${email}>`,
      subject: `New Message from ${name} — Vijaya Godavari Foods`,
      text: `Name: ${name}\nEmail: ${email}\n\nMessage:\n${message}`,
      html: `
        <div style="font-family: sans-serif; max-width: 600px; color: #1c1917;">
          <h2 style="color: #92400e; margin-bottom: 4px;">New Contact Form Message</h2>
          <p style="color: #78716c; font-size: 14px; margin-top: 0;">Vijaya Godavari Foods website</p>
          <table style="width:100%; border-collapse:collapse; margin: 16px 0;">
            <tr><td style="padding:6px 0; font-weight:600; width:80px;">Name</td><td>${name}</td></tr>
            <tr><td style="padding:6px 0; font-weight:600;">Email</td><td><a href="mailto:${email}" style="color:#92400e;">${email}</a></td></tr>
          </table>
          <hr style="border:none; border-top:1px solid #e7e5e4; margin:16px 0;"/>
          <p style="font-weight:600; margin-bottom:8px;">Message</p>
          <p style="white-space:pre-wrap; background:#fef9f0; border-left:3px solid #f59e0b; padding:12px; border-radius:4px;">${message}</p>
          <p style="color:#a8a29e; font-size:12px; margin-top:24px;">Reply to this email to respond directly to ${name}.</p>
        </div>
      `,
    });

    res.json({ success: true });
  } catch (error) {
    console.error('Contact form email error:', error.message);
    res.status(500).json({ error: 'Failed to send message. Please try WhatsApp or call us directly.' });
  }
});

module.exports = router;
