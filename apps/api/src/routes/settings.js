const express = require('express');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { getSetting, setSetting, sendLeadWebhook } = require('../lib/webhook');
const { revalidateTag } = require('../lib/revalidate');

const router = express.Router();

const PRIVATE_KEYS = ['crm_webhook_url', 'crm_webhook_secret'];

// Business/contact details that feed the header, footer, CTAs and the
// Organization/LocalBusiness JSON-LD. Defaults match the values that used to be
// hardcoded, so an empty settings table renders exactly as before.
const BUSINESS_DEFAULTS = {
  biz_phone: '+971582274991',
  biz_phone_display: '+971 58 227 4991',
  biz_whatsapp: '971582274991',
  biz_landline: '+97148857590',
  biz_landline_display: '+971 4 885 7590',
  biz_email: 'training@orbittraining.ae',
  biz_street: '211, Pinnacle Building, Sheikh Zayed Road',
  biz_locality: 'Al Barsha 1',
  biz_region: 'Dubai',
  biz_postal_code: '450011',
  biz_country: 'AE',
  biz_latitude: '25.0995',
  biz_longitude: '55.178',
  biz_opens: '09:30',
  biz_closes: '21:00',
  social_facebook: 'https://www.facebook.com/maxorbittraining',
  social_instagram: 'https://www.instagram.com/maxorbittraining',
  social_linkedin: 'https://ae.linkedin.com/company/orbit-training-institute',
  social_youtube: '',
  social_tiktok: '',
  social_x: '',
};
const PUBLIC_KEYS = Object.keys(BUSINESS_DEFAULTS);

async function readPublic() {
  const out = {};
  for (const key of PUBLIC_KEYS) {
    const value = await getSetting(key);
    out[key] = value === null ? BUSINESS_DEFAULTS[key] : value;
  }
  return out;
}

// Public: safe-to-expose business info only, never the webhook keys.
router.get('/public', async (_req, res) => {
  res.json(await readPublic());
});

router.get('/', requireAuth, requireAdmin, async (_req, res) => {
  const out = await readPublic();
  for (const key of PRIVATE_KEYS) out[key] = (await getSetting(key)) || '';
  res.json(out);
});

router.put('/', requireAuth, requireAdmin, async (req, res) => {
  const body = req.body || {};
  for (const key of [...PRIVATE_KEYS, ...PUBLIC_KEYS]) {
    if (typeof body[key] === 'string') await setSetting(key, body[key].trim());
  }
  revalidateTag('settings');
  res.json({ ok: true });
});

// Sends a fake lead through the configured webhook so the URL/secret can be
// verified from the admin UI without waiting for a real form submission.
router.post('/test-webhook', requireAuth, requireAdmin, async (_req, res) => {
  const url = await getSetting('crm_webhook_url');
  if (!url) return res.status(400).json({ error: 'No webhook URL configured yet.' });
  try {
    await sendLeadWebhook({
      id: 'test-' + Date.now(),
      name: 'TEST - Website webhook',
      email: 'test@example.com',
      phone: '+971500000000',
      courseName: 'AutoCAD',
      preferredDate: new Date().toISOString(),
      source: 'admin-test',
      pageUrl: 'https://orbittraining.ae/courses/autocad-course',
      message: 'This is a test webhook delivery from the orbittraining.ae admin. Safe to delete.',
      createdAt: new Date().toISOString(),
    });
    res.json({ ok: true });
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

module.exports = router;
