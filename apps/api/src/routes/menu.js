const express = require('express');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { getSetting, setSetting } = require('../lib/webhook');
const { revalidateTag } = require('../lib/revalidate');

const router = express.Router();

const KEY = 'mega_menu_columns';

// GET is public — the live site's header reads this on every render.
router.get('/mega-menu', async (_req, res) => {
  const raw = await getSetting(KEY);
  res.json({ columns: raw ? JSON.parse(raw) : null });
});

router.put('/mega-menu', requireAuth, requireAdmin, async (req, res) => {
  const { columns } = req.body || {};
  if (!Array.isArray(columns)) {
    return res.status(400).json({ error: 'columns must be an array' });
  }
  for (const col of columns) {
    if (typeof col.label !== 'string' || !Array.isArray(col.slugs)) {
      return res.status(400).json({ error: 'Each column needs a label and a slugs array' });
    }
  }
  await setSetting(KEY, JSON.stringify(columns));
  revalidateTag('mega-menu');
  res.json({ ok: true, columns });
});

module.exports = router;
