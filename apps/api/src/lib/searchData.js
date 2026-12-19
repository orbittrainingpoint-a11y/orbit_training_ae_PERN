/**
 * Search analytics: pulls Google Search Console and Bing Webmaster Tools data into
 * search_daily / search_rows, and builds the daily "search-insights" report.
 *
 * Credentials (apps/api/.env), shared with apps/seo-agent:
 *   GSC_SERVICE_ACCOUNT_JSON=/root/orbit-gsc.json   service-account key file; the account's
 *                                                   email must be a user on the GSC property
 *   GSC_SITE_URL=sc-domain:orbittraining.ae         property id (default shown)
 *   BING_WEBMASTER_API_KEY=...                      Bing Webmaster Tools > Settings > API access
 *   BING_SITE_URL=https://orbittraining.ae/         as registered in Bing (default shown)
 */
const fs = require('fs');
const crypto = require('crypto');
const { prisma } = require('@orbit/db');

const DAY = 864e5;
const ymd = (d) => new Date(d).toISOString().slice(0, 10);
const addDays = (d, n) => new Date(new Date(d).getTime() + n * DAY);
const b64url = (b) => Buffer.from(b).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');

// ---------------------------------------------------------------- Google Search Console
const gscFile = () => process.env.GSC_SERVICE_ACCOUNT_JSON;
const gscSite = () => process.env.GSC_SITE_URL || 'sc-domain:orbittraining.ae';
const gscConfigured = () => Boolean(gscFile() && fs.existsSync(gscFile()));

async function gscToken() {
  const sa = JSON.parse(fs.readFileSync(gscFile(), 'utf8'));
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = b64url(JSON.stringify({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/webmasters.readonly', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }));
  const sig = crypto.createSign('RSA-SHA256').update(`${head}.${claim}`).sign(sa.private_key);
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${head}.${claim}.${b64url(sig)}` }),
  });
  const j = await res.json();
  if (!j.access_token) throw new Error(`GSC sign-in failed: ${j.error_description || j.error || res.status}`);
  return j.access_token;
}

async function gscQuery(token, body) {
  const res = await fetch(`https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(gscSite())}/searchAnalytics/query`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const j = await res.json();
  if (j.error) throw new Error(`GSC query failed: ${j.error.message}`);
  return j.rows || [];
}

async function fetchGsc(start, end, log) {
  const token = await gscToken();
  const daily = (await gscQuery(token, { startDate: start, endDate: end, dimensions: ['date'], rowLimit: 25000 }))
    .map((r) => ({ date: r.keys[0], clicks: r.clicks, impressions: r.impressions, ctr: r.ctr, position: r.position }));
  const rows = [];
  // Day by day keeps each request well under the 25k-row page and the API's time limit.
  for (let d = start; d <= end; d = ymd(addDays(d, 1))) {
    for (let startRow = 0; ; startRow += 25000) {
      const batch = await gscQuery(token, { startDate: d, endDate: d, dimensions: ['query', 'page'], rowLimit: 25000, startRow });
      for (const r of batch) rows.push({ date: d, query: r.keys[0], page: r.keys[1], clicks: r.clicks, impressions: r.impressions, position: r.position });
      if (batch.length < 25000) break;
    }
  }
  log(`  gsc ${start} → ${end}: ${daily.length} days, ${rows.length} query/page rows`);
  return { daily, rows };
}

// ---------------------------------------------------------------- Bing Webmaster Tools
const bingKey = () => process.env.BING_WEBMASTER_API_KEY;
const bingSite = () => process.env.BING_SITE_URL || 'https://orbittraining.ae/';
const bingConfigured = () => Boolean(bingKey());
// Bing dates arrive as "/Date(1734566400000-0800)/".
const bingDate = (s) => ymd(Number(String(s).match(/-?\d+/)[0]));

async function bingCall(method) {
  const res = await fetch(`https://ssl.bing.com/webmaster/api.svc/json/${method}?siteUrl=${encodeURIComponent(bingSite())}&apikey=${encodeURIComponent(bingKey())}`);
  const text = await res.text();
  let j;
  try { j = JSON.parse(text); } catch { throw new Error(`Bing ${method} failed (${res.status}): ${text.slice(0, 200)}`); }
  if (!res.ok || j.ErrorCode) throw new Error(`Bing ${method} failed: ${j.Message || res.status}`);
  return j.d || [];
}

async function fetchBing(log) {
  const [traffic, queries, pages] = [await bingCall('GetRankAndTrafficStats'), await bingCall('GetQueryStats'), await bingCall('GetPageStats')];
  const pos = (r) => Number(r.AvgImpressionPosition) > 0 ? Number(r.AvgImpressionPosition) : 0;
  const daily = traffic.map((r) => ({
    date: bingDate(r.Date), clicks: r.Clicks || 0, impressions: r.Impressions || 0,
    ctr: r.Impressions ? (r.Clicks || 0) / r.Impressions : 0, position: 0, // Bing gives no daily position
  }));
  const rows = [
    ...queries.map((r) => ({ date: bingDate(r.Date), query: r.Query, page: '', clicks: r.Clicks || 0, impressions: r.Impressions || 0, position: pos(r) })),
    ...pages.map((r) => ({ date: bingDate(r.Date), query: '', page: r.Query, clicks: r.Clicks || 0, impressions: r.Impressions || 0, position: pos(r) })),
  ];
  log(`  bing: ${daily.length} days, ${queries.length} query rows, ${pages.length} page rows`);
  return { daily, rows };
}

// ---------------------------------------------------------------- Store
async function store(source, { daily, rows }) {
  const dates = [...new Set([...daily.map((d) => d.date), ...rows.map((r) => r.date)])];
  if (!dates.length) return 0;
  const asDates = dates.map((d) => new Date(`${d}T00:00:00Z`));
  await prisma.$transaction(async (tx) => {
    await tx.searchDaily.deleteMany({ where: { source, date: { in: asDates } } });
    await tx.searchRow.deleteMany({ where: { source, date: { in: asDates } } });
    await tx.searchDaily.createMany({ data: daily.map((d) => ({ ...d, source, date: new Date(`${d.date}T00:00:00Z`) })) });
    for (let i = 0; i < rows.length; i += 5000) {
      await tx.searchRow.createMany({ data: rows.slice(i, i + 5000).map((r) => ({ ...r, source, date: new Date(`${r.date}T00:00:00Z`) })) });
    }
  }, { timeout: 600000 });
  return rows.length;
}

async function setStatus(source, patch) {
  const key = `search_sync_${source}`;
  const old = await prisma.setting.findUnique({ where: { key } });
  const value = JSON.stringify({ ...(old ? JSON.parse(old.value) : {}), ...patch });
  await prisma.setting.upsert({ where: { key }, create: { key, value }, update: { value } });
}

async function getStatus() {
  const out = {};
  for (const source of ['gsc', 'bing']) {
    const s = await prisma.setting.findUnique({ where: { key: `search_sync_${source}` } });
    const range = await prisma.searchDaily.aggregate({ where: { source }, _min: { date: true }, _max: { date: true }, _count: true });
    out[source] = {
      configured: source === 'gsc' ? gscConfigured() : bingConfigured(),
      ...(s ? JSON.parse(s.value) : {}),
      firstDate: range._min.date ? ymd(range._min.date) : null,
      lastDate: range._max.date ? ymd(range._max.date) : null,
      days: range._count,
    };
  }
  return out;
}

/** Pulls new data. GSC: the first run backfills 16 months; later runs refetch the last 5 days
 * (Google revises recent days). Bing: its API always returns its own recent window. */
async function syncSearchData({ log = console.log, backfillDays = 480 } = {}) {
  const result = {};
  if (gscConfigured()) {
    try {
      const last = await prisma.searchDaily.findFirst({ where: { source: 'gsc' }, orderBy: { date: 'desc' } });
      const end = ymd(addDays(Date.now(), -1));
      const start = last ? ymd(addDays(last.date, -4)) : ymd(addDays(Date.now(), -backfillDays));
      const n = await store('gsc', await fetchGsc(start, end, log));
      await setStatus('gsc', { lastSync: new Date().toISOString(), lastError: null });
      result.gsc = n;
    } catch (e) {
      await setStatus('gsc', { lastAttempt: new Date().toISOString(), lastError: e.message });
      log(`  gsc error: ${e.message}`);
      result.gsc = e.message;
    }
  }
  if (bingConfigured()) {
    try {
      result.bing = await store('bing', await fetchBing(log));
      await setStatus('bing', { lastSync: new Date().toISOString(), lastError: null });
    } catch (e) {
      await setStatus('bing', { lastAttempt: new Date().toISOString(), lastError: e.message });
      log(`  bing error: ${e.message}`);
      result.bing = e.message;
    }
  }
  return result;
}

// ---------------------------------------------------------------- Queries for the dashboard
/** The period ends on the latest day with data (Google lags 2-3 days), not today. */
async function periodFor(source, days) {
  const last = await prisma.searchDaily.findFirst({ where: { source }, orderBy: { date: 'desc' } });
  const lastRow = last ? null : await prisma.searchRow.findFirst({ where: { source }, orderBy: { date: 'desc' } });
  const endDate = last?.date || lastRow?.date;
  if (!endDate) return null;
  const end = ymd(endDate);
  const start = ymd(addDays(end, -(days - 1)));
  return { start, end, prevStart: ymd(addDays(start, -days)), prevEnd: ymd(addDays(start, -1)) };
}

const num = (v) => (v === null || v === undefined ? null : Number(v));

/** Aggregated rows grouped by `dim` ('query' | 'page') with the previous period alongside. */
async function topRows(source, dim, p, { search = '', limit = 1000 } = {}) {
  const other = dim === 'query' ? 'page' : 'query';
  const like = `%${search.toLowerCase()}%`;
  const agg = (start, end) => prisma.$queryRawUnsafe(
    `SELECT "${dim}" AS key, SUM(clicks)::int AS clicks, SUM(impressions)::int AS impressions,
            SUM(position * impressions) / NULLIF(SUM(impressions), 0) AS position,
            COUNT(DISTINCT NULLIF("${other}", ''))::int AS others
       FROM search_rows
      WHERE source = $1 AND date BETWEEN $2::date AND $3::date AND "${dim}" <> '' AND LOWER("${dim}") LIKE $4
      GROUP BY "${dim}"`,
    source, start, end, like,
  );
  const [cur, prev] = await Promise.all([agg(p.start, p.end), agg(p.prevStart, p.prevEnd)]);
  const prevMap = new Map(prev.map((r) => [r.key, r]));
  return cur
    .map((r) => {
      const b = prevMap.get(r.key);
      return {
        key: r.key, clicks: r.clicks, impressions: r.impressions, ctr: r.impressions ? r.clicks / r.impressions : 0,
        position: num(r.position), others: r.others,
        prevClicks: b ? b.clicks : 0, prevImpressions: b ? b.impressions : 0, prevPosition: b ? num(b.position) : null,
      };
    })
    .sort((a, b) => b.clicks - a.clicks || b.impressions - a.impressions)
    .slice(0, limit);
}

/** Per-day page-1 visibility: queries whose average position that day was 10 or better. */
async function visibility(source, start, end) {
  const rows = await prisma.$queryRawUnsafe(
    `WITH q AS (
       SELECT date, query, SUM(impressions) AS imp, SUM(position * impressions) / NULLIF(SUM(impressions), 0) AS pos
         FROM search_rows WHERE source = $1 AND date BETWEEN $2::date AND $3::date AND query <> ''
        GROUP BY date, query)
     SELECT date,
            COUNT(*) FILTER (WHERE pos <= 3)::int AS top3,
            COUNT(*) FILTER (WHERE pos > 3 AND pos <= 10)::int AS p4to10,
            COUNT(*) FILTER (WHERE pos > 10 AND pos <= 20)::int AS page2,
            COUNT(*) FILTER (WHERE pos > 20)::int AS beyond,
            COUNT(*)::int AS total,
            (SUM(imp) FILTER (WHERE pos <= 10))::float / NULLIF(SUM(imp), 0) AS page1share
       FROM q GROUP BY date ORDER BY date`,
    source, start, end,
  );
  return rows.map((r) => ({ ...r, date: ymd(r.date), page1: r.top3 + r.p4to10, page1share: num(r.page1share) }));
}

async function trend(source, start, end, { query, page }) {
  const where = query !== undefined ? 'query = $4' : 'page = $4';
  const rows = await prisma.$queryRawUnsafe(
    `SELECT date, SUM(clicks)::int AS clicks, SUM(impressions)::int AS impressions,
            SUM(position * impressions) / NULLIF(SUM(impressions), 0) AS position
       FROM search_rows WHERE source = $1 AND date BETWEEN $2::date AND $3::date AND ${where}
      GROUP BY date ORDER BY date`,
    source, start, end, query !== undefined ? query : page,
  );
  return rows.map((r) => ({ date: ymd(r.date), clicks: r.clicks, impressions: r.impressions, ctr: r.impressions ? r.clicks / r.impressions : 0, position: num(r.position) }));
}

// ---------------------------------------------------------------- Built-in insights agent
// Rough organic CTR by position (industry averages): a benchmark, not a promise.
const EXPECTED_CTR = [0, 0.28, 0.15, 0.1, 0.07, 0.05, 0.04, 0.03, 0.025, 0.02, 0.018];
const expectedCtr = (pos) => EXPECTED_CTR[Math.min(10, Math.max(1, Math.round(pos)))];
const short = (url) => String(url).replace(/^https?:\/\/(www\.)?orbittraining\.ae/, '') || '/';

async function buildInsights(source = 'gsc', days = 28) {
  const p = await periodFor(source, days);
  if (!p) return null;
  const [queries, pages, pairs, prevQueries] = await Promise.all([
    topRows(source, 'query', p, { limit: 100000 }),
    topRows(source, 'page', p, { limit: 100000 }),
    prisma.$queryRawUnsafe(
      `SELECT query, page, SUM(impressions)::int AS impressions, SUM(clicks)::int AS clicks,
              SUM(position * impressions) / NULLIF(SUM(impressions), 0) AS position
         FROM search_rows WHERE source = $1 AND date BETWEEN $2::date AND $3::date AND query <> '' AND page <> ''
        GROUP BY query, page`, source, p.start, p.end),
    // Every search term of the previous period, including ones that no longer appear: comparing only
    // the terms still present understated the previous period (badly for Bing, whose terms churn weekly).
    prisma.$queryRawUnsafe(
      `SELECT query, SUM(clicks)::int AS clicks, SUM(impressions)::int AS impressions,
              SUM(position * impressions) / NULLIF(SUM(impressions), 0) AS position
         FROM search_rows WHERE source = $1 AND date BETWEEN $2::date AND $3::date AND query <> ''
        GROUP BY query`, source, p.prevStart, p.prevEnd),
  ]);
  const engine = source === 'bing' ? 'Bing' : 'Google';
  const prevList = prevQueries.map((r) => ({ ...r, position: num(r.position) }));
  const current = new Map(queries.map((q) => [q.key, q]));
  const bestPage = new Map();
  const pagesFor = new Map();
  for (const r of pairs) {
    const b = bestPage.get(r.query);
    if (!b || r.impressions > b.impressions) bestPage.set(r.query, r);
    if (!pagesFor.has(r.query)) pagesFor.set(r.query, []);
    pagesFor.get(r.query).push({ ...r, position: num(r.position) });
  }
  const landing = (q) => short(bestPage.get(q)?.page || '');

  const onPage1 = queries.filter((q) => q.position <= 10);
  const prevOnPage1 = prevList.filter((q) => q.position !== null && q.position <= 10);
  const newPage1 = onPage1.filter((q) => q.prevPosition === null || q.prevPosition > 10)
    .sort((a, b) => b.impressions - a.impressions).slice(0, 25)
    .map((q) => ({ query: q.key, position: q.position, prevPosition: q.prevPosition, impressions: q.impressions, page: landing(q.key) }));
  // Dropped off: on page 1 before, now below it or not shown at all (position empty).
  const lostPage1 = prevOnPage1.filter((b) => { const c = current.get(b.query); return !c || c.position === null || c.position > 10; })
    .sort((a, b) => b.impressions - a.impressions).slice(0, 25)
    .map((b) => { const c = current.get(b.query); return { query: b.query, position: c ? c.position : null, prevPosition: b.position, impressions: c ? c.impressions : 0, page: c ? landing(b.query) : '' }; })
    .map((q) => ({ ...q,
      action: 'Check what now ranks above you for this search, then add the missing detail (fees factors, duration, syllabus, FAQs) to the page.' }));
  const striking = queries.filter((q) => q.position > 8 && q.position <= 20 && q.impressions >= 20)
    .sort((a, b) => b.impressions - a.impressions).slice(0, 30)
    .map((q) => ({ query: q.key, position: q.position, impressions: q.impressions, clicks: q.clicks, page: landing(q.key),
      action: q.position <= 10
        ? 'Bottom of page 1: use this exact wording in an H2 or FAQ on the page and link to it from 2-3 related blog posts.'
        : 'Top of page 2: add a section or FAQ that answers this search directly, and link to the page from its hub page and related posts.' }));
  const lowCtr = queries.filter((q) => q.position <= 6 && q.impressions >= 100 && q.ctr < expectedCtr(q.position) * 0.5)
    .sort((a, b) => b.impressions - a.impressions).slice(0, 20)
    .map((q) => ({ query: q.key, position: q.position, impressions: q.impressions, ctr: q.ctr, expectedCtr: expectedCtr(q.position), page: landing(q.key),
      action: 'Ranks well but few people click: rewrite the meta description to answer this search (page titles stay frozen until February 2027).' }));
  const falling = pages.filter((r) => r.prevClicks >= 10 && r.clicks < r.prevClicks * 0.7)
    .sort((a, b) => (b.prevClicks - b.clicks) - (a.prevClicks - a.clicks)).slice(0, 20)
    .map((r) => ({ page: short(r.key), clicks: r.clicks, prevClicks: r.prevClicks, position: r.position, prevPosition: r.prevPosition }));
  const cannibal = [...pagesFor.entries()]
    .map(([query, list]) => {
      const total = list.reduce((a, r) => a + r.impressions, 0);
      const comp = list.filter((r) => r.impressions >= total * 0.15).sort((a, b) => b.impressions - a.impressions);
      return { query, total, comp };
    })
    .filter((c) => c.total >= 50 && c.comp.length >= 2)
    .sort((a, b) => b.total - a.total).slice(0, 15)
    .map((c) => ({ query: c.query, impressions: c.total, pages: c.comp.map((r) => ({ page: short(r.page), impressions: r.impressions, position: r.position })),
      action: 'Several of your pages compete for this search. Make one the clear answer and link the others to it with this wording.' }));

  const sum = (list, k) => list.reduce((a, r) => a + (r[k] || 0), 0);
  const clicks = sum(queries, 'clicks');
  const prevClicks = sum(prevList, 'clicks');
  const fmtPct = (a, b) => (b ? `${a >= b ? '+' : ''}${Math.round(((a - b) / b) * 100)}%` : 'new');
  const summary = [
    `${onPage1.length} search terms on ${engine} page 1 (previous ${days} days: ${prevOnPage1.length}).`,
    `${newPage1.length} reached page 1, ${lostPage1.length} dropped off.`,
    `Clicks from tracked searches: ${clicks} (${fmtPct(clicks, prevClicks)}).`,
    `${striking.length} terms are close to page 1 or its top half, ${lowCtr.length} rank well but get few clicks.`,
  ].join(' ');
  return {
    agent: 'search-insights',
    title: `Search insights ${p.start} → ${p.end}`,
    summary,
    data: {
      source, period: p,
      kpis: { page1: onPage1.length, prevPage1: prevOnPage1.length, top3: queries.filter((q) => q.position <= 3).length, queries: queries.length, clicks, prevClicks },
      sections: [
        { key: 'striking', title: 'Close to page 1 (positions 8-20)', rows: striking },
        { key: 'lowCtr', title: 'Ranks well, few clicks', rows: lowCtr },
        { key: 'newPage1', title: 'New on page 1', rows: newPage1 },
        { key: 'lostPage1', title: 'Dropped off page 1', rows: lostPage1 },
        { key: 'falling', title: 'Pages losing clicks', rows: falling },
        { key: 'cannibal', title: 'Your pages competing with each other', rows: cannibal },
      ],
    },
  };
}

module.exports = {
  gscConfigured, bingConfigured, syncSearchData, getStatus, periodFor, topRows, visibility, trend, buildInsights, ymd,
};
