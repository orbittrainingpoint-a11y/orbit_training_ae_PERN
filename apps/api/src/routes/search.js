const express = require('express');
const { prisma } = require('@orbit/db');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { hasAgentToken } = require('../middleware/agentAuth');
const sd = require('../lib/searchData');

// Search analytics for the admin (Google Search Console / Bing data synced by
// scripts/sync-search-data.js) and marketing agent reports.
const router = express.Router();

const source = (req) => (req.query.source === 'bing' ? 'bing' : 'gsc');
const days = (req) => Math.min(480, Math.max(7, Number(req.query.days) || 28));
const emptyPeriod = (res) => res.json({ period: null });

router.get('/status', requireAuth, async (_req, res) => res.json(await sd.getStatus()));

let syncing = null;
router.post('/sync', requireAuth, requireAdmin, (_req, res) => {
  if (!syncing) {
    syncing = sd.syncSearchData({ log: () => {} }).finally(() => { syncing = null; });
  }
  res.status(202).json({ started: true });
});

// Daily totals for the period and the one before it, plus period totals.
router.get('/overview', requireAuth, async (req, res) => {
  const src = source(req);
  const p = await sd.periodFor(src, days(req));
  if (!p) return emptyPeriod(res);
  const load = (start, end) => prisma.searchDaily.findMany({
    where: { source: src, date: { gte: new Date(`${start}T00:00:00Z`), lte: new Date(`${end}T00:00:00Z`) } },
    orderBy: { date: 'asc' },
  });
  const [cur, prev] = await Promise.all([load(p.start, p.end), load(p.prevStart, p.prevEnd)]);
  const shape = (r) => ({ date: sd.ymd(r.date), clicks: r.clicks, impressions: r.impressions, ctr: r.ctr, position: r.position || null });
  const totals = (list) => {
    const clicks = list.reduce((a, r) => a + r.clicks, 0);
    const impressions = list.reduce((a, r) => a + r.impressions, 0);
    const posW = list.reduce((a, r) => a + (r.position || 0) * r.impressions, 0);
    return { clicks, impressions, ctr: impressions ? clicks / impressions : 0, position: posW && impressions ? posW / impressions : null };
  };
  res.json({ period: p, current: cur.map(shape), previous: prev.map(shape), totals: { current: totals(cur), previous: totals(prev) } });
});

router.get('/rows', requireAuth, async (req, res) => {
  const src = source(req);
  const p = await sd.periodFor(src, days(req));
  if (!p) return emptyPeriod(res);
  const dim = req.query.dim === 'page' ? 'page' : 'query';
  // Filtered, sorted and paged here so every row is reachable without loading thousands into the browser.
  const BUCKETS = { top3: (x) => x <= 3, p1: (x) => x <= 10, p2: (x) => x > 10 && x <= 20, deep: (x) => x > 20 };
  const inBucket = BUCKETS[req.query.bucket] || (() => true);
  const SORTS = ['key', 'clicks', 'dClicks', 'impressions', 'ctr', 'position', 'dPos'];
  const sortKey = SORTS.includes(req.query.sort) ? req.query.sort : 'clicks';
  const dir = req.query.dir === 'asc' ? 1 : -1;
  const all = (await sd.topRows(src, dim, p, { search: String(req.query.search || ''), limit: 1000000 }))
    .filter((r) => r.position !== null && inBucket(r.position))
    .map((r) => ({ ...r, dClicks: r.clicks - r.prevClicks, dPos: r.prevPosition === null ? null : r.prevPosition - r.position }))
    .sort((a, b) => {
      const x = a[sortKey] ?? -Infinity; const y = b[sortKey] ?? -Infinity;
      return (x > y ? 1 : x < y ? -1 : 0) * dir || b.clicks - a.clicks;
    });
  if (req.query.export === '1') return res.json({ period: p, total: all.length, rows: all });
  const pageSize = [10, 25, 50, 100].includes(Number(req.query.pageSize)) ? Number(req.query.pageSize) : 25;
  const pages = Math.max(1, Math.ceil(all.length / pageSize));
  const page = Math.min(pages, Math.max(1, Number(req.query.page) || 1));
  res.json({ period: p, total: all.length, page, pageSize, pages, rows: all.slice((page - 1) * pageSize, page * pageSize) });
});

router.get('/visibility', requireAuth, async (req, res) => {
  const src = source(req);
  const p = await sd.periodFor(src, days(req));
  if (!p) return emptyPeriod(res);
  const [current, previous] = await Promise.all([sd.visibility(src, p.start, p.end), sd.visibility(src, p.prevStart, p.prevEnd)]);
  res.json({ period: p, current, previous });
});

router.get('/trend', requireAuth, async (req, res) => {
  const src = source(req);
  const p = await sd.periodFor(src, days(req));
  if (!p) return emptyPeriod(res);
  const target = req.query.query !== undefined ? { query: String(req.query.query) } : { page: String(req.query.page || '') };
  const [current, previous] = await Promise.all([sd.trend(src, p.start, p.end, target), sd.trend(src, p.prevStart, p.prevEnd, target)]);
  res.json({ period: p, current, previous });
});

// ---------------------------------------------------------------- Marketing agent reports
const reports = express.Router();

// Agents post with X-Agent-Token: <MARKETING_AGENT_TOKEN>; an admin login works too.
function agentOrAdmin(req, res, next) {
  if (hasAgentToken(req)) return next();
  return requireAuth(req, res, next);
}

reports.get('/', requireAuth, async (req, res) => {
  const where = req.query.agent ? { agent: String(req.query.agent) } : {};
  const pageSize = [10, 25, 50, 100].includes(Number(req.query.pageSize)) ? Number(req.query.pageSize) : 25;
  const total = await prisma.marketingReport.count({ where });
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(pages, Math.max(1, Number(req.query.page) || 1));
  const list = await prisma.marketingReport.findMany({
    where, orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize,
    select: { id: true, agent: true, title: true, summary: true, createdAt: true },
  });
  const agents = await prisma.marketingReport.groupBy({ by: ['agent'], _count: true, _max: { createdAt: true } });
  res.json({ reports: list, total, page, pageSize, pages, agents: agents.map((a) => ({ agent: a.agent, count: a._count, last: a._max.createdAt })) });
});

reports.get('/:id', requireAuth, async (req, res) => {
  const r = await prisma.marketingReport.findUnique({ where: { id: req.params.id } });
  if (!r) return res.status(404).json({ error: 'Report not found' });
  res.json(r);
});

reports.post('/', agentOrAdmin, async (req, res) => {
  const { agent, title, summary, data } = req.body || {};
  if (!agent || !/^[a-z0-9-]{2,40}$/.test(agent) || !title) return res.status(400).json({ error: 'agent (a-z, 0-9, -) and title are required' });
  const fields = { agent, title: String(title).slice(0, 300), summary: summary ? String(summary).slice(0, 5000) : null, data: data ?? null };
  // data.key (e.g. the agent's file path) makes a re-sent report replace the earlier copy instead of duplicating it.
  const key = data && typeof data.key === 'string' ? data.key : null;
  // data.date: when the agent wrote the report (not in the future); defaults to now.
  const when = data && data.date && !Number.isNaN(Date.parse(data.date)) && Date.parse(data.date) <= Date.now() ? new Date(data.date) : new Date();
  fields.createdAt = when;
  const prev = key ? await prisma.marketingReport.findFirst({ where: { agent, data: { path: ['key'], equals: key } } }) : null;
  const r = prev
    ? await prisma.marketingReport.update({ where: { id: prev.id }, data: fields })
    : await prisma.marketingReport.create({ data: fields });
  res.status(prev ? 200 : 201).json({ id: r.id, updated: Boolean(prev) });
});

reports.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  await prisma.marketingReport.delete({ where: { id: req.params.id } }).catch(() => null);
  res.json({ ok: true });
});

// Express 4 does not catch rejected promises: send async errors to the error handler
// instead of crashing the process.
for (const r of [router, reports]) {
  for (const layer of r.stack) {
    for (const l of layer.route ? layer.route.stack : []) {
      const h = l.handle;
      if (h.constructor.name === 'AsyncFunction') l.handle = (req, res, next) => h(req, res, next).catch(next);
    }
  }
}

module.exports = { searchRoutes: router, marketingReportRoutes: reports };
