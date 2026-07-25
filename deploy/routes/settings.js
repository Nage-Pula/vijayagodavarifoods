const express = require('express');
const router = express.Router();
const db = require('../db');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const DEFAULTS = {
  // Contact
  whatsapp_number: '919676666354',
  phone1: '+91 96766 66354',
  phone2: '+91 99597 66354',
  email: 'vijayagodavarifoods@gmail.com',
  address: 'D.No 4-99, Main Road,\nUbalanka, Konaseema Dist,\nAndhra Pradesh 533344',
  // Social links (empty string = hidden)
  social_instagram: 'https://www.instagram.com/vijayagodavarifoods/',
  social_facebook: 'https://www.facebook.com/vijayagodavarifoods/',
  social_youtube: '',
  social_twitter: '',
  // Homepage — Hero
  hero_badge: 'PULASA SEASON • JULY – SEPTEMBER',
  hero_title: 'The taste of the Godavari on your plate.',
  hero_subtitle: 'Authentic Andhra recipes, monsoon-caught Pulasa, and family traditions from Ubalanka — delivered fresh to your home.',
  // Homepage — Story
  story_quote: '"Pustelu ammina Pulasa thinali"',
  story_para1: 'An old Telugu saying — "even pawn your wedding necklace to taste Pulasa." That\'s how prized this monsoon delicacy is. Found only when the Godavari floods between July and September, the Pulasa (Hilsa) absorbs the river\'s silt and emerges richer, fattier, and unmatched in flavour.',
  story_para2: 'Our family curry is slow-cooked overnight in a clay pot — letting the spices, tamarind, and gingelly oil seep into every flake. The next day, it tastes even better.',
  // Homepage — Origin
  origin_title: 'Where the Godavari meets the Bay of Bengal',
  origin_text: 'Our kitchen sits in Ubalanka, a small village in the Konaseema district of Andhra Pradesh — where the Godavari delta fans out into a maze of rivers, canals, and coconut groves. This is where Pulasa is caught, cleaned, and cooked by the same families who have done it for generations.',
  origin_location: 'Ubalanka, Konaseema District, Andhra Pradesh',
  // About page
  about_para1: 'Vijaya Godavari Foods was born from a simple love — the love for authentic Godavari cuisine that our family has been perfecting for generations in the small village of Ubalanka, in the Konaseema district of Andhra Pradesh.',
  about_para2: 'What started as family recipes shared during festivals and gatherings has now become a mission: to deliver the unmistakable taste of the Godavari delta to homes across India. Every dish we prepare carries the same care, the same slow-cooking methods, and the same traditional spices that our grandmothers used.',
  about_para3: 'The Godavari river isn\'t just a water body for us — it\'s our livelihood, our culture, and our identity. The fish that swim in its monsoon floods, the prawns from its estuaries, the crabs from its mudflats — each is a gift that we treat with the respect it deserves.',
  // Business hours
  hours_weekday: 'Monday – Saturday: 9:00 AM – 7:00 PM IST',
  hours_weekend: 'Sunday: 10:00 AM – 2:00 PM IST',
  // Homepage — Hero dish image (URL, empty = show gradient placeholder)
  hero_dish_image: '',
  // Pulasa landing page
  pulasa_price_per_kg: '',
  pulasa_available: 'true',
  pulasa_delivery_areas: 'Hyderabad and across the Godavari belt',
  pulasa_min_order: '500 g minimum order',
  pulasa_sourcing_town: 'Rajamahendravaram and Dowleswaram on the Godavari',
  pulasa_hero_image: '',
};

async function ensureTable() {
  await db.query(`
    CREATE TABLE IF NOT EXISTS settings (
      \`key\` VARCHAR(100) PRIMARY KEY,
      \`value\` TEXT NOT NULL,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);
  for (const [key, value] of Object.entries(DEFAULTS)) {
    await db.query(
      'INSERT IGNORE INTO settings (`key`, `value`) VALUES (?, ?)',
      [key, value]
    );
  }
}

ensureTable().catch(err => console.error('Settings table init error:', err));

// Public — returns all settings as a flat object
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT `key`, `value` FROM settings');
    const settings = { ...DEFAULTS };
    rows.forEach(r => { settings[r.key] = r.value; });
    res.json(settings);
  } catch (error) {
    console.error('Get settings error:', error);
    res.json(DEFAULTS);
  }
});

// Admin — update one or more settings
router.patch('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const allowed = Object.keys(DEFAULTS);
    const updates = Object.entries(req.body).filter(([k]) => allowed.includes(k));
    if (updates.length === 0) return res.status(400).json({ error: 'No valid keys provided' });

    for (const [key, value] of updates) {
      await db.query(
        'INSERT INTO settings (`key`, `value`) VALUES (?, ?) ON DUPLICATE KEY UPDATE `value` = ?',
        [key, value, value]
      );
    }
    res.json({ success: true });
  } catch (error) {
    console.error('Update settings error:', error);
    res.status(500).json({ error: 'Failed to update settings' });
  }
});

module.exports = router;
