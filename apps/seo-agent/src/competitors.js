const config = require('../config');
const { fetchText, readSitemap, allowedByRobots, pool } = require('./fetch');
const { analyse } = require('./parse');

// Generic words that say nothing about topical coverage.
const GENERIC = new Set(('create creating created essential techniques technique designs design features feature institute opportunities opportunity user users effectively learning learn learners learner practical editing elements element key placement develop developing quality basic basics introduction completing complete download views view skills skill professional professionals students student industry knowledge understanding understand experience hands work working best top expert experts trainers trainer join enroll register certificate certified program programs class classes session sessions online offline level levels advanced beginner beginners module modules tools tool software including include includes provide provides help helps using use based new latest well also make makes way ways various different important projects project real world career careers job jobs').split(/\s+/));
const genericTerm = (t) => t.split(' ').every((w) => GENERIC.has(w));
const BRAND_TOKENS =/(edoxi|zabeel|kaydenz|elegant|cadd|centre|orbit|learnovate|khda permit|whatsapp)/i;

function scoreUrl(path, c) {
  const p = path.toLowerCase();
  if (!c.match.every((t) => p.includes(t))) return -1;
  if (c.avoid.some((t) => p.includes(t))) return -1;
  if (/\/(blog|blogs|news|articles?|studyhub|insights?)\//.test(p)) return -1; // compare course pages only
  let s = 10;
  if (p.includes('dubai')) s += 5;
  if (/course|training|classes|certification/.test(p)) s += 3;
  if (/blog|news|article|guide|what-is|vs|salary|career|jobs?/.test(p)) s -= 8;
  s -= p.split('/').filter(Boolean).length; // shallower is better
  s -= p.length / 40;
  return s;
}

async function discover(comp, log) {
  if (!comp.sitemap) return { urls: [], note: comp.note || 'No sitemap configured' };
  let urls = await readSitemap(comp.sitemap);
  if (!urls.length) {
    const alt = await readSitemap(comp.sitemap.replace('sitemap.xml', 'sitemap_index.xml'));
    urls = alt;
  }
  const host = comp.domain.replace(/^www\./, '');
  urls = urls.filter((u) => { try { return new URL(u).hostname.replace(/^www\./, '') === host; } catch { return false; } });
  log(`  ${comp.name}: ${urls.length} URLs in sitemap`);
  return { urls };
}

async function crawlCompetitors(ourPages, log = console.log) {
  const results = [];
  const overview = [];
  for (const comp of config.competitors) {
    const ov = { name: comp.name, domain: comp.domain || '—', note: comp.note || '', sitemapUrls: 0, courseUrls: 0, blogUrls: 0, arabicUrls: 0, matched: 0, crawled: 0, blocked: 0, avgWords: 0, avgScore: 0, schema: new Set() };
    overview.push(ov);
    if (!comp.domain) continue;
    const { urls, note } = await discover(comp, log);
    if (note) ov.note = [ov.note, note].filter(Boolean).join(' ');
    ov.sitemapUrls = urls.length;
    ov.courseUrls = urls.filter((u) => /course|training|certification|classes/i.test(u)).length;
    ov.blogUrls = urls.filter((u) => /\/blog|\/news|\/article/i.test(u)).length;
    ov.arabicUrls = urls.filter((u) => /\/ar(\/|$)|\/ar-/i.test(u)).length;
    const candidates = urls.filter((u) => !config.competitorUrlExclude.test(u) && !/\/ar(\/|$)/i.test(u));

    const jobs = [];
    for (const c of config.priorityCourses) {
      let best = null;
      let bestScore = -1;
      for (const u of candidates) {
        let path;
        try { path = new URL(u).pathname; } catch { continue; }
        const s = scoreUrl(path, c);
        if (s > bestScore) { bestScore = s; best = u; }
      }
      if (best) jobs.push({ course: c, url: best });
    }
    ov.matched = jobs.length;

    const pages = await pool(jobs, async ({ course, url }) => {
      if (!(await allowedByRobots(url))) { ov.blocked += 1; return { comp: comp.name, slug: course.slug, url, status: 'robots-disallowed' }; }
      const res = await fetchText(url);
      if (res.status !== 200) return { comp: comp.name, slug: course.slug, url, status: res.status || res.error };
      const page = analyse(res.body, { url, keyword: course.keyword, isCompetitor: true });
      return { comp: comp.name, slug: course.slug, url, status: 200, page };
    }, config.concurrency.competitor, config.competitorDelayMs);

    const good = pages.filter((p) => p.page);
    ov.crawled = good.length;
    ov.avgWords = good.length ? Math.round(good.reduce((s, p) => s + p.page.wordCount, 0) / good.length) : 0;
    ov.avgScore = good.length ? Math.round(good.reduce((s, p) => s + p.page.scores.overall, 0) / good.length) : 0;
    good.forEach((p) => p.page.schemaTypes.forEach((t) => ov.schema.add(t)));
    ov.priceShown = good.filter((p) => p.page.eeat.price).length;
    ov.reviewsShown = good.filter((p) => p.page.eeat.reviews).length;
    ov.faqSchema = good.filter((p) => p.page.faqSchemaCount > 0).length;
    ov.tables = good.filter((p) => p.page.tables > 0).length;
    if (!good.length && pages.length) ov.note = [ov.note, `Pages could not be fetched (status: ${[...new Set(pages.map((p) => p.status))].join(', ')}).`].filter(Boolean).join(' ');
    results.push(...pages);
    log(`  ${comp.name}: matched ${jobs.length} courses, analysed ${good.length}`);
  }
  overview.forEach((o) => { o.schema = [...o.schema].join(', '); });

  // Per-course comparison + keyword gaps
  const ourBySlug = new Map(ourPages.filter((p) => p.type === 'Course').map((p) => [p.path.split('/').pop(), p]));
  const comparisons = [];
  const gaps = [];
  for (const c of config.priorityCourses) {
    const ours = ourBySlug.get(c.slug);
    const comps = results.filter((r) => r.slug === c.slug && r.page);
    comparisons.push({ course: c, ours, comps });

    if (!ours || !comps.length) continue;
    const ourTerms = ours.terms || {};
    const agg = new Map();
    for (const r of comps) {
      for (const [t, n] of Object.entries(r.page.terms)) {
        if (n < 2 || BRAND_TOKENS.test(t) || genericTerm(t)) continue;
        if (!agg.has(t)) agg.set(t, { term: t, competitors: new Set(), total: 0 });
        const a = agg.get(t);
        a.competitors.add(r.comp);
        a.total += n;
      }
    }
    const minComps = comps.length >= 3 ? 2 : 1;
    const missing = [...agg.values()]
      .filter((a) => a.competitors.size >= minComps && !(ourTerms[a.term] > 0))
      .sort((a, b) => b.competitors.size - a.competitors.size || b.total - a.total)
      .slice(0, 80);
    // prefer bigrams (more meaningful), keep some unigrams
    const bi = missing.filter((m) => m.term.includes(' ')).slice(0, 15);
    const uni = missing.filter((m) => !m.term.includes(' ') && m.term.length >= 4).slice(0, 8);
    for (const m of [...bi, ...uni]) gaps.push({ course: c.slug, keyword: c.keyword, term: m.term, usedBy: [...m.competitors].join(', '), competitorCount: m.competitors.size, totalUses: m.total });
  }
  return { results, overview, comparisons, gaps };
}

module.exports = { crawlCompetitors };
