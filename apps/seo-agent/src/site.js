const config = require('../config');
const { fetchText, readSitemap, pool } = require('./fetch');
const { analyse } = require('./parse');

const prioBySlug = new Map(config.priorityCourses.map((c) => [c.slug, c]));

function pageType(pathname) {
  if (pathname.startsWith('/ar/courses/')) return 'Arabic course';
  if (pathname.startsWith('/courses/')) return 'Course';
  if (pathname.startsWith('/blog/')) return 'Blog';
  if (/^\/(news|software|technology|computer_and_ai)\//.test(pathname)) return 'News';
  return 'Page';
}

function keywordFromSlug(slug) {
  const core = slug
    .replace(/-\d+$/, '')
    .replace(/-(training|course|courses|program|programme|certification|in|dubai|uae|classes|institute|center|centre)(?=-|$)/g, '')
    .replace(/^(training|course)-/, '')
    .replace(/-/g, ' ')
    .trim();
  return core ? `${core} course in dubai` : null;
}

function targetKeyword(pathname) {
  const slug = pathname.split('/').filter(Boolean).pop() || '';
  const type = pageType(pathname);
  const prio = prioBySlug.get(slug);
  if (type === 'Course') return { keyword: prio ? prio.keyword : keywordFromSlug(slug), priority: !!prio };
  if (type === 'Arabic course') return { keyword: prio && prio.keywordAr ? prio.keywordAr : null, priority: !!prio };
  return { keyword: null, priority: false };
}

async function crawlSite(log = console.log) {
  const urls = new Set([`${config.site.origin}/`]);
  for (const sm of config.site.sitemaps) {
    const list = await readSitemap(sm);
    log(`  sitemap ${sm.split('/').pop()}: ${list.length} URLs`);
    list.forEach((u) => urls.add(u));
  }
  const all = [...urls];
  log(`  crawling ${all.length} pages…`);
  let done = 0;
  const pages = await pool(all, async (url) => {
    const res = await fetchText(url);
    done += 1;
    if (done % 100 === 0) log(`    ${done}/${all.length}`);
    const pathname = new URL(url).pathname.replace(/\/$/, '') || '/';
    const { keyword, priority } = targetKeyword(pathname);
    const base = { url, path: pathname, type: pageType(pathname), status: res.status, ms: res.ms, finalUrl: res.finalUrl, priority };
    if (res.status !== 200 || !res.body) return { ...base, error: res.error || `HTTP ${res.status}`, issues: [{ severity: 'Critical', area: 'HTTP', msg: `Returned ${res.status || res.error}`, fix: 'Fix or remove from sitemap.' }], scores: { overall: 0, content: 0, onpage: 0, eeat: 0, ai: 0 } };
    const page = analyse(res.body, { url, keyword });
    if (res.finalUrl && res.finalUrl.replace(/\/$/, '') !== url.replace(/\/$/, '')) {
      page.issues.push({ severity: 'High', area: 'Sitemap', msg: `Sitemap URL redirects to ${res.finalUrl}`, fix: 'List the final URL in the sitemap.' });
    }
    if (res.ms > 2500) page.issues.push({ severity: 'Medium', area: 'Speed', msg: `Slow HTML response (${res.ms} ms)`, fix: 'Check caching/ISR for this route.' });
    return { ...base, ...page };
  }, config.concurrency.own);
  return pages;
}

module.exports = { crawlSite, pageType, targetKeyword };
