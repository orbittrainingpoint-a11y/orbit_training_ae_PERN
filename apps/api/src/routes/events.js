const express = require('express');
const { prisma } = require('@orbit/db');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Keeps the table from filling up with arbitrary strings from a tampered
// client — every real tracking call site in the frontend uses one of these.
const ALLOWED_TYPES = ['whatsapp', 'call', 'cta_click', 'job_apply'];

// Public — fired from the live site on every tracked click. Always responds
// fast and never 500s on a logging failure: a broken tracker must never be
// able to break the WhatsApp/call link it's attached to.
router.post('/', async (req, res) => {
  const {
    type, label, path, courseId, utmSource, utmMedium, utmCampaign, referrer,
  } = req.body || {};

  if (!ALLOWED_TYPES.includes(type)) return res.status(204).end();

  try {
    let validCourseId;
    if (courseId) {
      const course = await prisma.course.findUnique({ where: { id: courseId }, select: { id: true } });
      validCourseId = course?.id;
    }
    await prisma.clickEvent.create({
      data: {
        type, label, path, courseId: validCourseId, utmSource, utmMedium, utmCampaign, referrer,
      },
    });
  } catch (err) {
    console.error('Click event log failed:', err.message);
  }
  res.status(204).end();
});

// Admin — aggregated counts for the Analytics dashboard.
router.get('/summary', requireAuth, requireAdmin, async (req, res) => {
  const days = Math.min(Number(req.query.days) || 30, 365);
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const events = await prisma.clickEvent.findMany({
    where: { createdAt: { gte: since } },
    include: { course: { select: { name: true, slug: true } } },
  });

  const byType = {};
  const byCourse = {};
  const byDay = {};
  for (const e of events) {
    byType[e.type] = (byType[e.type] || 0) + 1;

    const day = e.createdAt.toISOString().slice(0, 10);
    byDay[day] = (byDay[day] || 0) + 1;

    if (e.course) {
      const key = e.course.slug;
      byCourse[key] = byCourse[key] || { name: e.course.name, slug: key, count: 0 };
      byCourse[key].count += 1;
    }
  }

  res.json({
    total: events.length,
    days,
    byType,
    byDay,
    topCourses: Object.values(byCourse).sort((a, b) => b.count - a.count).slice(0, 15),
  });
});

module.exports = router;
