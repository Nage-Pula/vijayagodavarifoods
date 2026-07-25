const https = require('https');

function getClientIP(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (fwd) return fwd.split(',')[0].trim();
  return req.headers['x-real-ip'] || req.ip || '';
}

function parseUA(ua = '') {
  const mobile = /Mobile|Android|iPhone|iPad|iPod/i.test(ua);
  const deviceType = mobile ? 'Mobile' : 'Desktop';

  let browser = 'Unknown';
  if (/Edg\//i.test(ua))             browser = 'Edge';
  else if (/OPR|Opera/i.test(ua))    browser = 'Opera';
  else if (/Chrome/i.test(ua))       browser = 'Chrome';
  else if (/Firefox/i.test(ua))      browser = 'Firefox';
  else if (/Safari/i.test(ua))       browser = 'Safari';
  else if (/MSIE|Trident/i.test(ua)) browser = 'IE';

  let os = 'Unknown';
  if (/Windows NT/i.test(ua))               os = 'Windows';
  else if (/Android/i.test(ua))             os = 'Android';
  else if (/iPhone|iPad|iPod/i.test(ua))    os = 'iOS';
  else if (/Mac OS X/i.test(ua))            os = 'macOS';
  else if (/Linux/i.test(ua))               os = 'Linux';

  return { deviceType, browser, os };
}

function geolocateIP(ip) {
  return new Promise(resolve => {
    const local = /^(127\.|::1|10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.)/;
    if (!ip || local.test(ip)) { resolve({}); return; }
    const url = `https://ipapi.co/${ip}/json/`;
    https.get(url, { headers: { 'User-Agent': 'VijayaGodavariFoods/1.0' } }, res => {
      let data = '';
      res.on('data', d => { data += d; });
      res.on('end', () => {
        try {
          const j = JSON.parse(data);
          resolve({
            country: j.country_name || '',
            city: j.city || '',
            region: j.region || '',
            latitude: j.latitude || null,
            longitude: j.longitude || null,
          });
        } catch { resolve({}); }
      });
    }).on('error', () => resolve({}));
  });
}

module.exports = { getClientIP, parseUA, geolocateIP };
