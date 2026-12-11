const fs = require('fs');
const crypto = require('crypto');
const config = require('../config');
const { tokens } = require('./parse');

const b64url = (b) => Buffer.from(b).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');

async function gscToken(sa) {
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = b64url(JSON.stringify({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/webmasters.readonly', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }));
  const sig = crypto.createSign('RSA-SHA256').update(`${header}.${claim}`).sign(sa.private_key);
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${header}.${claim}.${b64url(sig)}` }),
  });
  const j = await res.json();
  if (!j.access_token) throw new Error(`GSC auth failed: ${j.error_description || j.error || res.status}`);
  return j.access_token;
}

const ymd = (d) => d.toISOString().slice(0, 10);

async function gscQuery(token, site, body) {
  const res = await fetch(`https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(site)}/searchAnalytics/query`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const j = await res.json();
  if (j.error) throw new Error(`GSC query failed: ${j.error.message}`);
  return j.rows || [];
}

async function fromGsc(log) {
  const file = process.env.GSC_SERVICE_ACCOUNT_JSON;
  const site = process.env.GSC_SITE_URL || 'sc-domain:orbittraining.ae';
  if (!file || !fs.existsSync(file)) return null;
  const sa = JSON.parse(fs.readFileSync(file, 'utf8'));
  const token = await gscToken(sa);
  const end = new Date(Date.now() - 2 * 864e5);
  const start = new Date(end.getTime() - 27 * 864e5);
  const prevEnd = new Date(start.getTime() - 864e5);
  const prevStart = new Date(prevEnd.getTime() - 27 * 864e5);
  const base = { dimensions: ['query', 'page'], rowLimit: 25000 };
  log(`  GSC ${ymd(start)} → ${ymd(end)}`);
  const [rows, prevRows, pageRows] = await Promise.all([
    gscQuery(token, site, { ...base, startDate: ymd(start), endDate: ymd(end) }),
    gscQuery(token, site, { ...base, startDate: ymd(prevStart), endDate: ymd(prevEnd) }),
    gscQuery(token, site, { dimensions: ['page'], rowLimit: 25000, startDate: ymd(start), endDate: ymd(end) }),
  ]);
  const prevMap = new Map(prevRows.map((r) => [r.keys.join('|'), r.position]));
  const queries = rows.map((r) => ({
    query: r.keys[0], page: r.keys[1], clicks: r.clicks, impressions: r.impressions, ctr: r.ctr, position: r.position,
    prevPosition: prevMap.get(r.keys.join('|')) || null,
  }));
  const pages = new Map(pageRows.map((r) => [r.keys[0].replace(/\/$/, ''), { clicks: r.clicks, impressions: r.impressions, ctr: r.ctr, position: r.position }]));
  return { source: `Google Search Console (${ymd(start)} → ${ymd(end)}, all countries)`, queries, pages };
}

async function serpapi(q, hl) {
  const params = new URLSearchParams({ engine: 'google', q, google_domain: config.serp.googleDomain, gl: config.serp.gl, hl, num: String(config.serp.depth), api_key: process.env.SERPAPI_KEY });
  const res = await fetch(`https://serpapi.com/search.json?${params}`);
  return res.json();
}

async function fromSerpApi(log) {
  if (!process.env.SERPAPI_KEY) return null;
  const max = Number(process.env.SERP_MAX_QUERIES || 60);
  const queries = [];
  for (const c of config.priorityCourses) {
    queries.push({ slug: c.slug, q: c.keyword, hl: 'en', lang: 'EN' });
    if (c.keywordAr) queries.push({ slug: c.slug, q: c.keywordAr, hl: 'ar', lang: 'AR' });
  }
  const domains = [{ name: 'Orbit (us)', domain: new URL(config.site.origin).hostname }, ...config.competitors.filter((c) => c.domain).map((c) => ({ name: c.name, domain: c.domain }))];
  const out = [];
  for (const item of queries.slice(0, max)) {
    try {
      const j = await serpapi(item.q, item.hl);
      const organic = j.organic_results || [];
      const pos = {};
      for (const d of domains) {
        const host = d.domain.replace(/^www\./, '');
        const hit = organic.find((r) => (r.link || '').includes(host));
        pos[d.name] = hit ? { position: hit.position, url: hit.link } : null;
      }
      out.push({ ...item, positions: pos, aiOverview: !!j.ai_overview, aiOverviewCitesUs: JSON.stringify(j.ai_overview || {}).includes('orbittraining.ae'), localPack: !!j.local_results, top3: organic.slice(0, 3).map((r) => r.link) });
    } catch (e) {
      out.push({ ...item, error: e.message });
    }
  }
  log(`  SerpAPI: ${out.length} keywords checked on ${config.serp.googleDomain}`);
  return { source: `SerpAPI live ${config.serp.googleDomain} (gl=${config.serp.gl})`, serp: out, domains: domains.map((d) => d.name) };
}

// Optional manually captured snapshot (clearly labelled as indicative)
function fromSnapshot() {
  const file = process.env.SEO_RANK_SNAPSHOT;
  if (!file || !fs.existsSync(file)) return null;
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

async function getRanks(log = console.log) {
  const out = { gsc: null, serp: null, snapshot: null, errors: [] };
  try { out.gsc = await fromGsc(log); } catch (e) { out.errors.push(e.message); log(`  ${e.message}`); }
  try { out.serp = await fromSerpApi(log); } catch (e) { out.errors.push(e.message); log(`  ${e.message}`); }
  try { out.snapshot = fromSnapshot(); } catch (e) { out.errors.push(`snapshot: ${e.message}`); }

  // Map GSC queries to priority keywords (best matching query row for the target page)
  if (out.gsc) {
    out.gscByCourse = config.priorityCourses.map((c) => {
      const core = tokens(c.keyword).filter((t) => !['in', 'course', 'courses', 'training', 'dubai'].includes(t));
      const rows = out.gsc.queries.filter((r) => core.every((t) => r.query.toLowerCase().includes(t)));
      const imp = rows.reduce((s, r) => s + r.impressions, 0);
      const clicks = rows.reduce((s, r) => s + r.clicks, 0);
      const best = rows.sort((a, b) => b.impressions - a.impressions)[0];
      const exact = out.gsc.queries.filter((r) => r.query.toLowerCase() === c.keyword).sort((a, b) => b.impressions - a.impressions)[0];
      return { slug: c.slug, keyword: c.keyword, relatedQueries: rows.length, impressions: imp, clicks, topQuery: best ? best.query : '', topQueryPosition: best ? best.position : null, topQueryPage: best ? best.page : '', exactPosition: exact ? exact.position : null, exactPrev: exact ? exact.prevPosition : null };
    });
  }
  return out;
}

module.exports = { getRanks };
