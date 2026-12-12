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

// Non-priority courses: the product name is the first 1–2 meaningful slug words
// ("python-django-web-development" → "python django"); longer slug tails are descriptors,
// not what people search, so they are not required in the title.
function keywordFromSlug(slug) {
  const words = slug
    .replace(/-\d+$/, '')
    .split('-')
    .filter((w) => !/^(training|course|courses|program|programme|certification|certified|in|dubai|uae|classes|institute|center|centre|advance|advanced|professional|preparation|exam|development|developer|diploma|and|for|the|with)$/.test(w))
    .slice(0, 2);
  return words.length ? `${words.join(' ')} course in dubai` : null;
}

function targetKeyword(pathname) {
  const slug = pathname.split('/').filter(Boolean).pop() || '';
  const type = pageType(pathname);
  const prio = prioBySlug.get(slug);
  if (type === 'Course') return { keyword: prio ? prio.keyword : (config.keywordOverrides || {})[slug] || keywordFromSlug(slug), priority: !!prio };
  if (type === 'Arabic course') return { keyword: prio && prio.keywordAr ? prio.keywordAr : null, priority: !!prio };
  return { keyword: null, priority: false };
}

// SEO_SITE_ORIGIN=http://localhost:3010 audits a local build: sitemaps are read from that
// origin and every <loc> is rewritten to it, so the report reflects unpushed changes.
const ORIGIN = (process.env.SEO_SITE_ORIGIN || config.site.origin).replace(/\/$/, '');
const toOrigin = (u) => u.replace(/^https?:\/\/[^/]+/, ORIGIN);

async function crawlSite(log = console.log) {
  const urls = new Set([`${ORIGIN}/`]);
  for (const sm of config.site.sitemaps) {
    const list = await readSitemap(toOrigin(sm));
    log(`  sitemap ${sm.split('/').pop()}: ${list.length} URLs`);
    list.forEach((u) => urls.add(toOrigin(u)));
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
