const express = require('express');
const { prisma } = require('@orbit/db');
const { requireAuth } = require('../middleware/auth');
const { sendFacebookLeadEvent } = require('../lib/facebookCapi');
const { sendLeadWebhook } = require('../lib/webhook');
const { sendLeadEmail } = require('../lib/leadEmail');

const router = express.Router();

// Public — contact/demo form submissions land here.
router.post('/', async (req, res) => {
  const {
    name, email, phone, courseId, preferredDate, message, source, utmSource, utmMedium, utmCampaign, referrerType,
  } = req.body || {};
  // Only keep a real http(s) URL, capped in length, so the field can't carry arbitrary junk.
  let pageUrl;
  try {
    const u = new URL(String(req.body?.pageUrl || req.get('referer') || ''));
    if (u.protocol === 'http:' || u.protocol === 'https:') pageUrl = u.toString().slice(0, 2000);
  } catch { /* no usable URL */ }
  if (!name) return res.status(400).json({ error: 'name is required' });

  const lead = await prisma.lead.create({
    data: {
      name,
      email,
      phone,
      courseId,
      preferredDate: preferredDate ? new Date(preferredDate) : undefined,
      message,
      source,
      utmSource,
      utmMedium,
      utmCampaign,
      referrerType,
      pageUrl,
    },
  });

  sendFacebookLeadEvent(lead).catch((err) => console.error('FB CAPI send failed:', err.message));
  sendLeadWebhook(lead).catch((err) => console.error('CRM webhook send failed:', err.message));
  sendLeadEmail(lead).catch((err) => console.error('Lead email send failed:', err.message));

  res.status(201).json({ ok: true, id: lead.id });
});

const LEAD_STATUSES = ['NEW', 'CONTACTED', 'DEMO_BOOKED', 'ENROLLED', 'LOST'];

// Admin — view/export captured leads, optionally filtered by ?status=.
router.get('/', requireAuth, async (req, res) => {
  const { status } = req.query;
  const leads = await prisma.lead.findMany({
    where: LEAD_STATUSES.includes(status) ? { status } : {},
    include: { course: { select: { name: true, slug: true } } },
    orderBy: { createdAt: 'desc' },
    take: 1000,
  });
  res.json(leads);
});

// Admin — update a lead's pipeline status and/or internal notes.
router.patch('/:id', requireAuth, async (req, res) => {
  const { status, notes } = req.body || {};
  const data = {};
  if (status !== undefined) {
    if (!LEAD_STATUSES.includes(status)) return res.status(400).json({ error: `status must be one of ${LEAD_STATUSES.join(', ')}` });
    data.status = status;
  }
  if (notes !== undefined) data.notes = notes === null ? null : String(notes);
  try {
    const lead = await prisma.lead.update({ where: { id: req.params.id }, data });
    res.json(lead);
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'Lead not found' });
    console.error('Lead update failed:', err.message);
    res.status(500).json({ error: 'Could not update lead' });
  }
});

module.exports = router;
