const express = require('express');
const { prisma } = require('@orbit/db');
const { requireAuth } = require('../middleware/auth');
const { pingIndexNow } = require('../lib/indexnow');
const { revalidatePath, revalidateTag } = require('../lib/revalidate');

// Admin review of the marketing agents' page change proposals. Approving is the only way an
// agent's change reaches the live site; every approval records what it changed so it can be undone.
const router = express.Router();
const wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next);

const pathFor = (p) => (p.targetType === 'course' ? `/courses/${p.targetSlug}` : `/blog/${p.targetSlug}`);
const who = (req) => req.user?.email || req.user?.name || req.user?.id || 'admin';

async function refresh(p) {
  const path = pathFor(p);
  revalidatePath(path);
  if (p.targetType === 'course') revalidateTag('courses');
  pingIndexNow(path);
}

/** What the page has right now, for the before/after view (it may have changed since the agent looked). */
async function liveValue(p) {
  if (p.targetType === 'course') {
    const c = await prisma.course.findUnique({ where: { id: p.targetId }, select: { name: true, metaDescription: true, fullDescription2: true, _count: { select: { faqs: true } } } });
    return c && { name: c.name, metaDescription: c.metaDescription || '', faqCount: c._count.faqs, sectionTail: (c.fullDescription2 || '').slice(-600) };
  }
  const b = await prisma.blogPost.findUnique({ where: { id: p.targetId }, select: { title: true, metaDescription: true, bodyHtml: true } });
  return b && { name: b.title, metaDescription: b.metaDescription || '', sectionTail: (b.bodyHtml || '').slice(-600) };
}

router.get('/', requireAuth, wrap(async (req, res) => {
  const status = ['pending', 'approved', 'rejected', 'superseded', 'failed'].includes(req.query.status) ? req.query.status : 'pending';
  const where = { status };
  const pageSize = [10, 25, 50].includes(Number(req.query.pageSize)) ? Number(req.query.pageSize) : 25;
  const total = await prisma.pageProposal.count({ where });
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(pages, Math.max(1, Number(req.query.page) || 1));
  const list = await prisma.pageProposal.findMany({
    where, orderBy: { createdAt: status === 'pending' ? 'asc' : 'desc' }, skip: (page - 1) * pageSize, take: pageSize,
    select: { id: true, agent: true, targetType: true, targetSlug: true, kind: true, summary: true, status: true, createdAt: true, decidedAt: true, evidence: true },
  });
  const counts = await prisma.pageProposal.groupBy({ by: ['status'], _count: true });
  res.json({ proposals: list, total, page, pageSize, pages, counts: Object.fromEntries(counts.map((c) => [c.status, c._count])) });
}));

router.get('/:id', requireAuth, wrap(async (req, res) => {
  const p = await prisma.pageProposal.findUnique({ where: { id: req.params.id } });
  if (!p) return res.status(404).json({ error: 'Not found' });
  res.json({ ...p, path: pathFor(p), live: await liveValue(p) });
}));

router.post('/:id/approve', requireAuth, wrap(async (req, res) => {
  const p = await prisma.pageProposal.findUnique({ where: { id: req.params.id } });
  if (!p) return res.status(404).json({ error: 'Not found' });
  if (p.status !== 'pending') return res.status(409).json({ error: `Already ${p.status}` });
  const v = p.proposed || {};
  let applied;
  try {
    applied = await prisma.$transaction(async (tx) => {
      if (p.kind === 'meta_description') {
        const model = p.targetType === 'course' ? tx.course : tx.blogPost;
        const before = await model.findUnique({ where: { id: p.targetId }, select: { metaDescription: true } });
        await model.update({ where: { id: p.targetId }, data: { metaDescription: v.text } });
        return { field: 'metaDescription', before: before?.metaDescription ?? null, after: v.text };
      }
      if (p.kind === 'add_faqs') {
        const top = await tx.courseFaq.aggregate({ where: { courseId: p.targetId }, _max: { position: true } });
        let pos = (top._max.position ?? -1) + 1;
        const ids = [];
        for (const f of v.faqs || []) {
          const row = await tx.courseFaq.create({ data: { courseId: p.targetId, question: f.question, answer: f.answer, position: pos++ } });
          ids.push(row.id);
        }
        await tx.course.update({ where: { id: p.targetId }, data: { updatedAt: new Date() } });
        return { field: 'faqs', addedIds: ids };
      }
      if (p.kind === 'add_section') {
        const field = p.targetType === 'course' ? 'fullDescription2' : 'bodyHtml';
        const model = p.targetType === 'course' ? tx.course : tx.blogPost;
        const row = await model.findUnique({ where: { id: p.targetId }, select: { [field]: true } });
        const block = `\n${v.html}`;
        await model.update({ where: { id: p.targetId }, data: { [field]: `${row?.[field] || ''}${block}` } });
        return { field, appended: block };
      }
      throw new Error(`Unknown change type ${p.kind}`);
    });
  } catch (e) {
    await prisma.pageProposal.update({ where: { id: p.id }, data: { status: 'failed', note: e.message.slice(0, 500), decidedAt: new Date(), decidedBy: who(req) } });
    return res.status(500).json({ error: `Could not apply: ${e.message}` });
  }
  await prisma.pageProposal.update({ where: { id: p.id }, data: { status: 'approved', decidedAt: new Date(), decidedBy: who(req), applied, note: req.body?.note ? String(req.body.note).slice(0, 500) : null } });
  refresh(p);
  res.json({ ok: true, path: pathFor(p) });
}));

router.post('/:id/reject', requireAuth, wrap(async (req, res) => {
  const p = await prisma.pageProposal.findUnique({ where: { id: req.params.id } });
  if (!p) return res.status(404).json({ error: 'Not found' });
  if (p.status !== 'pending') return res.status(409).json({ error: `Already ${p.status}` });
  await prisma.pageProposal.update({ where: { id: p.id }, data: { status: 'rejected', decidedAt: new Date(), decidedBy: who(req), note: req.body?.note ? String(req.body.note).slice(0, 500) : null } });
  res.json({ ok: true });
}));

/** Takes an approved change back off the page, if the page has not been edited over it since. */
router.post('/:id/undo', requireAuth, wrap(async (req, res) => {
  const p = await prisma.pageProposal.findUnique({ where: { id: req.params.id } });
  if (!p || p.status !== 'approved' || !p.applied) return res.status(409).json({ error: 'Only an approved change can be undone' });
  const a = p.applied;
  const model = p.targetType === 'course' ? prisma.course : prisma.blogPost;
  if (a.field === 'metaDescription') {
    const now = await model.findUnique({ where: { id: p.targetId }, select: { metaDescription: true } });
    if (now?.metaDescription !== a.after) return res.status(409).json({ error: 'The meta description was edited after approval; change it in the page editor instead.' });
    await model.update({ where: { id: p.targetId }, data: { metaDescription: a.before } });
  } else if (a.field === 'faqs') {
    await prisma.courseFaq.deleteMany({ where: { id: { in: a.addedIds || [] }, courseId: p.targetId } });
    await prisma.course.update({ where: { id: p.targetId }, data: { updatedAt: new Date() } });
  } else {
    const row = await model.findUnique({ where: { id: p.targetId }, select: { [a.field]: true } });
    const text = row?.[a.field] || '';
    if (!text.includes(a.appended)) return res.status(409).json({ error: 'The added section was edited after approval; change it in the page editor instead.' });
    await model.update({ where: { id: p.targetId }, data: { [a.field]: text.replace(a.appended, '') } });
  }
  await prisma.pageProposal.update({ where: { id: p.id }, data: { status: 'rejected', note: `Undone by ${who(req)} after approval`, decidedAt: new Date() } });
  refresh(p);
  res.json({ ok: true });
}));

module.exports = router;
