const robotsParser = require('robots-parser');
const config = require('../config');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchText(url, { timeout = 30000, retries = 2, accept = 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8' } = {}) {
  for (let attempt = 0; ; attempt += 1) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeout);
    const started = Date.now();
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': config.userAgent, Accept: accept, 'Accept-Language': 'en-AE,en;q=0.9,ar;q=0.8' },
        redirect: 'follow',
        signal: ctrl.signal,
      });
      const body = await res.text();
      return { url, finalUrl: res.url, status: res.status, body, headers: res.headers, ms: Date.now() - started };
    } catch (err) {
      if (attempt >= retries) return { url, finalUrl: url, status: 0, body: '', error: err.message, ms: Date.now() - started };
      await sleep(1500 * (attempt + 1));
    } finally {
      clearTimeout(timer);
    }
  }
}

const robotsCache = new Map();
async function robotsFor(origin) {
  if (!robotsCache.has(origin)) {
    const r = await fetchText(`${origin}/robots.txt`, { accept: 'text/plain', retries: 1 });
    robotsCache.set(origin, robotsParser(`${origin}/robots.txt`, r.status === 200 ? r.body : ''));
  }
  return robotsCache.get(origin);
}
async function allowedByRobots(url) {
  const robots = await robotsFor(new URL(url).origin);
  return robots.isAllowed(url, config.userAgent) !== false;
}

// Reads a sitemap or sitemap index (recursively, capped) and returns page URLs.
async function readSitemap(url, { maxSitemaps = 40, maxUrls = 25000 } = {}, seen = new Set()) {
  if (seen.has(url) || seen.size >= maxSitemaps) return [];
  seen.add(url);
  const res = await fetchText(url, { accept: 'application/xml,text/xml,*/*' });
  if (res.status !== 200) return [];
  const locs = [...res.body.matchAll(/<loc>\s*(?:<!\[CDATA\[)?([^<\]]+?)(?:\]\]>)?\s*<\/loc>/g)].map((m) => m[1].trim().replace(/&amp;/g, '&'));
  if (/<sitemapindex/i.test(res.body)) {
    const out = [];
    for (const sm of locs) {
      if (out.length >= maxUrls) break;
      out.push(...await readSitemap(sm, { maxSitemaps, maxUrls }, seen));
    }
    return out.slice(0, maxUrls);
  }
  return locs.slice(0, maxUrls);
}

async function pool(items, worker, concurrency = 4, delayMs = 0) {
  const results = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (next < items.length) {
      const i = next;
      next += 1;
      results[i] = await worker(items[i], i);
      if (delayMs) await sleep(delayMs);
    }
  }));
  return results;
}

module.exports = { fetchText, readSitemap, allowedByRobots, pool, sleep };
