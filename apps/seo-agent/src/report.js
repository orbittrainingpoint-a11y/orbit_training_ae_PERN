const fs = require('fs');
const path = require('path');
const ExcelJS = require('exceljs');
const config = require('../config');
const { GEMINI_GUIDE, AUTOMATION, ARABIC_WHY } = require('./guides');

const SEV_W = { Critical: 4, High: 3, Medium: 2, Low: 1 };
const SEV_FILL = { Critical: 'FFF8D7DA', High: 'FFFFE5CC', Medium: 'FFFFF6CC', Low: 'FFE8F4FD' };
const yes = (b) => (b ? '✓' : '✗');
const avg = (a) => (a.length ? Math.round(a.reduce((s, x) => s + x, 0) / a.length) : 0);
const scoreFill = (n) => (n >= 75 ? 'FFD4EDDA' : n >= 50 ? 'FFFFF3CD' : 'FFF8D7DA');

function addTable(ws, columns, rows, { scoreCols = [], sevCol = null, freeze = 1 } = {}) {
  ws.columns = columns.map((c) => ({ header: c.h, key: c.k, width: c.w || 14, style: c.wrap ? { alignment: { wrapText: true, vertical: 'top' } } : { alignment: { vertical: 'top' } } }));
  const head = ws.getRow(1);
  head.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  head.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F2937' } };
  head.alignment = { vertical: 'middle', wrapText: true };
  head.height = 30;
  rows.forEach((r) => {
    const row = ws.addRow(r);
    for (const k of scoreCols) {
      const v = r[k];
      if (typeof v === 'number') row.getCell(k).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: scoreFill(v) } };
    }
    if (sevCol && SEV_FILL[r[sevCol]]) row.getCell(sevCol).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: SEV_FILL[r[sevCol]] } };
  });
  ws.views = [{ state: 'frozen', ySplit: freeze }];
  if (rows.length) ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: columns.length } };
}

function textSheet(ws, rows, widths = [36, 120]) {
  ws.columns = widths.map((w) => ({ width: w }));
  rows.forEach((r, i) => {
    const row = ws.addRow(Array.isArray(r) ? r : [r]);
    row.alignment = { wrapText: true, vertical: 'top' };
    if (i === 0 || (Array.isArray(r) && r[1] === '')) row.font = { bold: true, size: 13 };
    else row.getCell(1).font = { bold: true };
  });
}

const genericMsg = (m) => m.replace(/\d+[\d,.]*/g, 'N').replace(/"[^"]*"/g, '"…"').replace(/\(×N\)/g, '').slice(0, 140);

function loadHistory(dir) {
  const f = path.join(dir, 'history.json');
  try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return []; }
}

async function buildReport({ pages, dups, comp, ranks, startedAt }) {
  fs.mkdirSync(config.report.outDir, { recursive: true });
  const history = loadHistory(config.report.outDir);
  const last = history[history.length - 1];
  const ok = pages.filter((p) => p.status === 200 && p.scores);
  const allIssues = pages.flatMap((p) => (p.issues || []).map((i) => ({ ...i, url: p.url, type: p.type, priority: p.priority })));
  const sevCount = Object.fromEntries(Object.keys(SEV_W).map((s) => [s, allIssues.filter((i) => i.severity === s).length]));
  const gscPage = (p) => (ranks.gsc ? ranks.gsc.pages.get(p.url.replace(/\/$/, '')) : null);

  const wb = new ExcelJS.Workbook();
  wb.creator = 'Orbit SEO Agent';
  wb.created = new Date();

  // ---------------- 1. Summary
  const types = ['Course', 'Arabic course', 'Blog', 'News', 'Page'];
  const ws1 = wb.addWorksheet('Summary', { properties: { tabColor: { argb: 'FF54CA84' } } });
  ws1.columns = [{ width: 44 }, { width: 18 }, { width: 18 }, { width: 18 }, { width: 18 }, { width: 18 }, { width: 18 }];
  const title = ws1.addRow([`SEO & Content Audit — ${config.site.origin}`]);
  title.font = { bold: true, size: 16 };
  ws1.addRow([`Generated ${new Date().toISOString().replace('T', ' ').slice(0, 16)} UTC · run time ${Math.round((Date.now() - startedAt) / 60000)} min`]);
  ws1.addRow([]);
  const avgOverall = avg(ok.map((p) => p.scores.overall));
  const kpi = [
    ['Pages crawled', pages.length, last ? `last week ${last.pages}` : ''],
    ['Pages with errors (non-200)', pages.length - ok.length, ''],
    ['Average SEO score (0–100)', avgOverall, last ? `last week ${last.avgOverall} (${avgOverall - last.avgOverall >= 0 ? '+' : ''}${avgOverall - last.avgOverall})` : ''],
    ['Critical issues', sevCount.Critical, last ? `last week ${last.sev.Critical}` : ''],
    ['High issues', sevCount.High, last ? `last week ${last.sev.High}` : ''],
    ['Medium issues', sevCount.Medium, last ? `last week ${last.sev.Medium}` : ''],
    ['Low issues', sevCount.Low, last ? `last week ${last.sev.Low}` : ''],
    ['Duplicate titles (groups)', dups.dupTitles.length, ''],
    ['Duplicate H1 (groups)', dups.dupH1s.length, ''],
    ['Near-duplicate page pairs (≥70%)', dups.nearDup.filter((d) => d.similarity >= 70).length, ''],
    ['Keyword cannibalisation groups', dups.cannibal.length, ''],
    ['Orphan pages', ok.filter((p) => p.inlinks === 0 && p.path !== '/').length, ''],
    ['Rank data source', ranks.gsc ? ranks.gsc.source : ranks.serp ? ranks.serp.source : ranks.snapshot ? `${ranks.snapshot.source} (indicative)` : 'Not configured — see Weekly Automation sheet', ''],
  ];
  kpi.forEach((r) => { const row = ws1.addRow(r); row.getCell(1).font = { bold: true }; });
  ws1.addRow([]);
  const h = ws1.addRow(['Scores by page type', 'Pages', 'Overall', 'Content', 'On-page', 'E-E-A-T', 'AI/Gemini']);
  h.font = { bold: true };
  for (const t of types) {
    const ps = ok.filter((p) => p.type === t);
    if (!ps.length) continue;
    const row = ws1.addRow([t, ps.length, avg(ps.map((p) => p.scores.overall)), avg(ps.map((p) => p.scores.content)), avg(ps.map((p) => p.scores.onpage)), avg(ps.map((p) => p.scores.eeat)), avg(ps.map((p) => p.scores.ai))]);
    for (let c = 3; c <= 7; c += 1) row.getCell(c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: scoreFill(row.getCell(c).value) } };
  }
  ws1.addRow([]);
  const compPages = comp.results.filter((r) => r.page);
  const ourPrio = ok.filter((p) => p.type === 'Course' && p.priority);
  const h2 = ws1.addRow(['Priority course pages vs competitors', 'Avg words', 'Avg overall', 'Avg content', 'Avg E-E-A-T', 'Avg AI', 'Pages']);
  h2.font = { bold: true };
  ws1.addRow(['Orbit (us)', avg(ourPrio.map((p) => p.wordCount)), avg(ourPrio.map((p) => p.scores.overall)), avg(ourPrio.map((p) => p.scores.content)), avg(ourPrio.map((p) => p.scores.eeat)), avg(ourPrio.map((p) => p.scores.ai)), ourPrio.length]);
  for (const o of comp.overview) {
    const ps = compPages.filter((r) => r.comp === o.name).map((r) => r.page);
    ws1.addRow([o.name, ps.length ? avg(ps.map((p) => p.wordCount)) : '—', ps.length ? avg(ps.map((p) => p.scores.overall)) : '—', ps.length ? avg(ps.map((p) => p.scores.content)) : '—', ps.length ? avg(ps.map((p) => p.scores.eeat)) : '—', ps.length ? avg(ps.map((p) => p.scores.ai)) : '—', ps.length || (o.note ? 'n/a' : 0)]);
  }
  ws1.addRow([]);
  const h3 = ws1.addRow(['Top reasons pages are held back (by pages affected)', 'Pages', 'Severity']);
  h3.font = { bold: true };
  const reasonMap = new Map();
  for (const i of allIssues) {
    const k = `${i.area}: ${genericMsg(i.msg)}`;
    if (!reasonMap.has(k)) reasonMap.set(k, { k, n: 0, sev: i.severity });
    reasonMap.get(k).n += 1;
  }
  [...reasonMap.values()].sort((a, b) => SEV_W[b.sev] * b.n - SEV_W[a.sev] * a.n).slice(0, 15).forEach((r) => {
    const row = ws1.addRow([r.k, r.n, r.sev]);
    row.getCell(1).alignment = { wrapText: true };
    row.getCell(3).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: SEV_FILL[r.sev] } };
  });

  // ---------------- 2. Action Plan
  const plan = [...reasonMap.values()].map((r) => {
    const sample = allIssues.filter((i) => `${i.area}: ${genericMsg(i.msg)}` === r.k);
    const prioHits = sample.filter((i) => i.priority).length;
    return { r, sample, prioHits, impact: SEV_W[r.sev] * r.n + prioHits * 3 };
  }).sort((a, b) => SEV_W[b.r.sev] - SEV_W[a.r.sev] || b.impact - a.impact);
  addTable(wb.addWorksheet('Action Plan'), [
    { h: '#', k: 'n', w: 5 }, { h: 'Severity', k: 'sev', w: 10 }, { h: 'When', k: 'when', w: 12 }, { h: 'Issue', k: 'issue', w: 60, wrap: true },
    { h: 'How to fix', k: 'fix', w: 70, wrap: true }, { h: 'Pages affected', k: 'pages', w: 10 }, { h: 'Priority-course pages', k: 'prio', w: 11 }, { h: 'Example URLs', k: 'ex', w: 70, wrap: true },
  ], plan.map((x, i) => ({
    n: i + 1, sev: x.r.sev, when: { Critical: 'This week', High: 'Within 2 weeks', Medium: 'This month', Low: 'Backlog' }[x.r.sev], issue: x.r.k, fix: x.sample[0].fix, pages: x.r.n, prio: x.prioHits, ex: x.sample.slice(0, 4).map((s) => s.url.replace(config.site.origin, '')).join('\n'),
  })), { sevCol: 'sev' });

  // ---------------- 3. All Pages
  addTable(wb.addWorksheet('All Pages'), [
    { h: 'URL', k: 'url', w: 55 }, { h: 'Type', k: 'type', w: 13 }, { h: 'Priority', k: 'prio', w: 8 }, { h: 'Status', k: 'status', w: 7 },
    { h: 'Overall', k: 'overall', w: 8 }, { h: 'Content', k: 'content', w: 8 }, { h: 'On-page', k: 'onpage', w: 8 }, { h: 'E-E-A-T', k: 'eeat', w: 8 }, { h: 'AI', k: 'ai', w: 7 },
    { h: 'Title', k: 'title', w: 50 }, { h: 'Title len', k: 'tl', w: 7 }, { h: 'Meta len', k: 'ml', w: 7 }, { h: 'H1', k: 'h1', w: 45 }, { h: '#H1', k: 'h1n', w: 5 }, { h: '#H2', k: 'h2', w: 5 }, { h: '#H3', k: 'h3', w: 5 },
    { h: 'Words', k: 'words', w: 7 }, { h: 'Unique content %', k: 'uniq', w: 8 }, { h: 'Lists', k: 'lists', w: 6 }, { h: 'Tables', k: 'tables', w: 6 }, { h: 'FAQ (schema)', k: 'faq', w: 7 },
    { h: 'Images / no alt', k: 'img', w: 9 }, { h: 'In-content int. links', k: 'il', w: 8 }, { h: 'Inlinks (all)', k: 'in', w: 8 }, { h: 'Schema types', k: 'schema', w: 35 },
    { h: 'Target keyword', k: 'kw', w: 32 }, { h: 'KW in title/H1/1st para', k: 'kwp', w: 12 },
    { h: 'GSC clicks', k: 'gc', w: 8 }, { h: 'GSC impr.', k: 'gi', w: 8 }, { h: 'GSC pos.', k: 'gp', w: 7 },
    { h: 'Crit/High/Med/Low', k: 'iss', w: 12 }, { h: 'Top reasons for low rank', k: 'why', w: 90, wrap: true },
  ], pages.map((p) => {
    const g = gscPage(p);
    const is = p.issues || [];
    return {
      url: p.url, type: p.type, prio: p.priority ? 'Yes' : '', status: p.status, ...(p.scores || {}),
      title: p.title, tl: p.titleLen, ml: p.metaLen, h1: (p.h1s || [])[0], h1n: (p.h1s || []).length, h2: p.h2Count, h3: p.h3Count,
      words: p.wordCount, uniq: p.uniqueRatio, lists: p.lists, tables: p.tables, faq: p.faqSchemaCount, img: p.images != null ? `${p.images}/${p.missingAlt}` : '', il: p.internalLinks, in: p.inlinks,
      schema: (p.schemaTypes || []).join(', '), kw: p.kw ? p.kw.keyword : '', kwp: p.kw ? `${yes(p.kw.inTitle)} ${yes(p.kw.inH1)} ${yes(p.kw.inFirstPara)}` : '',
      gc: g ? g.clicks : '', gi: g ? g.impressions : '', gp: g ? Math.round(g.position * 10) / 10 : '',
      iss: ['Critical', 'High', 'Medium', 'Low'].map((s) => is.filter((i) => i.severity === s).length).join('/'),
      why: [...is].sort((a, b) => SEV_W[b.severity] - SEV_W[a.severity]).slice(0, 4).map((i) => `• [${i.severity}] ${i.msg}`).join('\n'),
    };
  }), { scoreCols: ['overall', 'content', 'onpage', 'eeat', 'ai'] });

  // ---------------- 4. Issues
  addTable(wb.addWorksheet('Issues'), [
    { h: 'Severity', k: 'severity', w: 10 }, { h: 'Area', k: 'area', w: 12 }, { h: 'Type', k: 'type', w: 13 }, { h: 'URL', k: 'url', w: 60 }, { h: 'Issue', k: 'msg', w: 70, wrap: true }, { h: 'Fix', k: 'fix', w: 80, wrap: true },
  ], allIssues.sort((a, b) => SEV_W[b.severity] - SEV_W[a.severity] || (b.priority ? 1 : 0) - (a.priority ? 1 : 0)), { sevCol: 'severity' });

  // ---------------- 5. Headings Outline
  const outlineRows = [];
  for (const p of ok.filter((x) => x.type !== 'News')) {
    const counts = {};
    (p.outline || []).forEach((x) => { counts[x.text.toLowerCase()] = (counts[x.text.toLowerCase()] || 0) + 1; });
    let prev = 0;
    (p.outline || []).forEach((x, i) => {
      const flags = [];
      if (i === 0 && x.level !== 1) flags.push('first heading not H1');
      if (prev && x.level > prev + 1) flags.push(`skip H${prev}→H${x.level}`);
      if (x.level === 1 && p.h1s.length > 1) flags.push('multiple H1');
      if (counts[x.text.toLowerCase()] > 1) flags.push('duplicate on page');
      if (x.text.length > 90) flags.push('very long');
      prev = x.level;
      outlineRows.push({ url: p.path, n: i + 1, level: `H${x.level}`, heading: `${'    '.repeat(x.level - 1)}${x.text}`, flags: flags.join(', ') });
    });
  }
  addTable(wb.addWorksheet('Headings Outline'), [
    { h: 'Page', k: 'url', w: 50 }, { h: '#', k: 'n', w: 5 }, { h: 'Level', k: 'level', w: 7 }, { h: 'Heading (indented by level)', k: 'heading', w: 100 }, { h: 'Flags', k: 'flags', w: 35 },
  ], outlineRows);

  // ---------------- 6. Duplicate Headings (site-wide)
  addTable(wb.addWorksheet('Duplicate Headings'), [
    { h: 'Level', k: 'level', w: 7 }, { h: 'Heading text', k: 'heading', w: 60, wrap: true }, { h: 'Used on N pages', k: 'count', w: 10 }, { h: 'Verdict', k: 'verdict', w: 40, wrap: true }, { h: 'Pages (first 15)', k: 'urls', w: 90, wrap: true },
  ], dups.repeatedHeadings.map((r) => ({
    ...r,
    verdict: r.count >= 20 ? 'Template heading — make it topic-specific (e.g. include the course name)' : 'Repeated — consider unique wording per page',
    urls: r.urls.slice(0, 15).map((u) => u.replace(config.site.origin, '')).join('\n'),
  })));

  // ---------------- 7. Duplicates (titles/meta/H1/near-dup/cannibalisation)
  const ws7 = wb.addWorksheet('Duplicates');
  const dupRows = [
    ...dups.dupTitles.map((g) => ({ kind: 'Duplicate title', value: g.value, n: g.urls.length, urls: g.urls.map((u) => u.replace(config.site.origin, '')).join('\n') })),
    ...dups.dupH1s.map((g) => ({ kind: 'Duplicate H1', value: g.value, n: g.urls.length, urls: g.urls.map((u) => u.replace(config.site.origin, '')).join('\n') })),
    ...dups.dupMetas.map((g) => ({ kind: 'Duplicate meta description', value: g.value, n: g.urls.length, urls: g.urls.map((u) => u.replace(config.site.origin, '')).join('\n') })),
    ...dups.cannibal.map((c) => ({ kind: 'Keyword cannibalisation', value: `"${c.keyword}" → target ${c.target}`, n: c.count, urls: c.competing.join('\n') })),
    ...dups.nearDup.slice(0, 400).map((d) => ({ kind: `Near-duplicate content (${d.similarity}%)`, value: `${d.typeA} ↔ ${d.typeB}`, n: 2, urls: `${d.a.replace(config.site.origin, '')}\n${d.b.replace(config.site.origin, '')}` })),
  ];
  addTable(ws7, [{ h: 'Kind', k: 'kind', w: 28 }, { h: 'Value', k: 'value', w: 70, wrap: true }, { h: 'Pages', k: 'n', w: 7 }, { h: 'URLs', k: 'urls', w: 90, wrap: true }], dupRows);

  // ---------------- 8. Content Strength
  const missingFor = (p) => {
    const m = [];
    if (p.wordCount < 1200 && /Course/.test(p.type)) m.push(`+${1500 - p.wordCount} words`);
    if (!p.tables) m.push('at-a-glance table');
    if (!p.lists) m.push('bullet lists');
    if (!p.faqSchemaCount) m.push('FAQ');
    if (p.questionHeadings < 2) m.push('question headings');
    for (const [k, v] of Object.entries(p.eeat)) if (!v) m.push(k);
    if (p.internalLinks < 3) m.push('internal links');
    if (!p.images) m.push('images');
    return m.join(', ');
  };
  addTable(wb.addWorksheet('Content Strength'), [
    { h: 'URL', k: 'url', w: 55 }, { h: 'Type', k: 'type', w: 13 }, { h: 'Content score', k: 'content', w: 9 }, { h: 'Words', k: 'words', w: 7 }, { h: 'Unique words', k: 'uw', w: 8 }, { h: 'Unique content %', k: 'uniq', w: 9 },
    { h: 'Avg sentence (words)', k: 'sent', w: 9 }, { h: 'Paragraphs', k: 'paras', w: 8 }, { h: 'H2', k: 'h2', w: 5 }, { h: 'H3', k: 'h3', w: 5 }, { h: 'Lists', k: 'lists', w: 6 }, { h: 'Tables', k: 'tables', w: 6 }, { h: 'FAQ', k: 'faq', w: 5 },
    { h: 'Trainer', k: 'trainer', w: 7 }, { h: 'Experience', k: 'experience', w: 8 }, { h: 'Certificate', k: 'certification', w: 8 }, { h: 'Reviews', k: 'reviews', w: 7 }, { h: 'Stats', k: 'stats', w: 6 }, { h: 'Price', k: 'price', w: 6 }, { h: 'Duration', k: 'duration', w: 7 }, { h: 'Schedule', k: 'schedule', w: 7 }, { h: 'Careers', k: 'jobs', w: 7 }, { h: 'Contact', k: 'contact', w: 7 },
    { h: 'Dubai mentions', k: 'dubai', w: 8 }, { h: 'What is missing', k: 'missing', w: 80, wrap: true },
  ], ok.filter((p) => p.type !== 'News').sort((a, b) => a.scores.content - b.scores.content).map((p) => ({
    url: p.url, type: p.type, content: p.scores.content, words: p.wordCount, uw: p.uniqueWords, uniq: p.uniqueRatio, sent: p.avgSentence, paras: p.paragraphs, h2: p.h2Count, h3: p.h3Count, lists: p.lists, tables: p.tables, faq: p.faqSchemaCount,
    ...Object.fromEntries(Object.entries(p.eeat).map(([k, v]) => [k, yes(v)])), dubai: p.dubaiMentions, missing: missingFor(p),
  })), { scoreCols: ['content'] });

  // ---------------- 9. Competitor Overview
  addTable(wb.addWorksheet('Competitor Overview'), [
    { h: 'Competitor', k: 'name', w: 18 }, { h: 'Domain', k: 'domain', w: 22 }, { h: 'Sitemap URLs', k: 'sitemapUrls', w: 9 }, { h: 'Course-like URLs', k: 'courseUrls', w: 9 }, { h: 'Blog URLs', k: 'blogUrls', w: 8 }, { h: 'Arabic URLs', k: 'arabicUrls', w: 8 },
    { h: 'Priority courses matched', k: 'matched', w: 9 }, { h: 'Pages analysed', k: 'crawled', w: 8 }, { h: 'Blocked by robots', k: 'blocked', w: 8 }, { h: 'Avg words', k: 'avgWords', w: 8 }, { h: 'Avg score', k: 'avgScore', w: 8 },
    { h: 'Pages w/ price', k: 'priceShown', w: 8 }, { h: 'Pages w/ reviews', k: 'reviewsShown', w: 8 }, { h: 'Pages w/ FAQ schema', k: 'faqSchema', w: 8 }, { h: 'Pages w/ tables', k: 'tables', w: 8 }, { h: 'Schema types used', k: 'schema', w: 50, wrap: true }, { h: 'Notes', k: 'note', w: 60, wrap: true },
  ], [
    { name: 'Orbit (us)', domain: new URL(config.site.origin).hostname, sitemapUrls: pages.length, courseUrls: ok.filter((p) => p.type === 'Course').length, blogUrls: ok.filter((p) => ['Blog', 'News'].includes(p.type)).length, arabicUrls: ok.filter((p) => p.type === 'Arabic course').length, matched: ourPrio.length, crawled: ourPrio.length, blocked: 0, avgWords: avg(ourPrio.map((p) => p.wordCount)), avgScore: avg(ourPrio.map((p) => p.scores.overall)), priceShown: ourPrio.filter((p) => p.eeat.price).length, reviewsShown: ourPrio.filter((p) => p.eeat.reviews).length, faqSchema: ourPrio.filter((p) => p.faqSchemaCount).length, tables: ourPrio.filter((p) => p.tables).length, schema: [...new Set(ourPrio.flatMap((p) => p.schemaTypes))].join(', '), note: '' },
    ...comp.overview,
  ], { scoreCols: ['avgScore'] });

  // ---------------- 10. Course vs Competitors
  const cmpRows = [];
  for (const { course, ours, comps } of comp.comparisons) {
    const all = [ours ? { who: 'Orbit (us)', url: ours.url, p: ours } : { who: 'Orbit (us)', url: `/courses/${course.slug} (not found)`, p: null }, ...comps.map((r) => ({ who: r.comp, url: r.url, p: r.page }))];
    const best = Math.max(0, ...comps.map((r) => r.page.wordCount));
    for (const x of all) {
      const p = x.p;
      cmpRows.push({
        course: course.keyword, who: x.who, url: x.url,
        overall: p ? p.scores.overall : '', content: p ? p.scores.content : '', ai: p ? p.scores.ai : '',
        words: p ? p.wordCount : '', h2: p ? p.h2Count : '', h3: p ? p.h3Count : '', faq: p ? p.faqSchemaCount : '', tables: p ? p.tables : '', lists: p ? p.lists : '', qh: p ? p.questionHeadings : '',
        price: p ? yes(p.eeat.price) : '', reviews: p ? yes(p.eeat.reviews) : '', trainer: p ? yes(p.eeat.trainer) : '', cert: p ? yes(p.eeat.certification) : '', rating: p ? yes(p.hasRating) : '',
        kwt: p && p.kw ? yes(p.kw.inTitle) : '', kwh: p && p.kw ? yes(p.kw.inH1) : '', title: p ? p.title : '', schema: p ? p.schemaTypes.join(', ') : '',
        verdict: x.who === 'Orbit (us)' && p && best ? (p.wordCount < best * 0.7 ? `${best - p.wordCount} words shorter than the longest competitor page` : 'Length competitive') : '',
      });
    }
  }
  addTable(wb.addWorksheet('Course vs Competitors'), [
    { h: 'Course keyword', k: 'course', w: 30 }, { h: 'Site', k: 'who', w: 16 }, { h: 'URL', k: 'url', w: 55 }, { h: 'Overall', k: 'overall', w: 8 }, { h: 'Content', k: 'content', w: 8 }, { h: 'AI', k: 'ai', w: 6 },
    { h: 'Words', k: 'words', w: 7 }, { h: 'H2', k: 'h2', w: 5 }, { h: 'H3', k: 'h3', w: 5 }, { h: 'FAQ', k: 'faq', w: 5 }, { h: 'Tables', k: 'tables', w: 6 }, { h: 'Lists', k: 'lists', w: 6 }, { h: 'Question H', k: 'qh', w: 8 },
    { h: 'Price', k: 'price', w: 6 }, { h: 'Reviews', k: 'reviews', w: 7 }, { h: 'Trainer', k: 'trainer', w: 7 }, { h: 'Cert.', k: 'cert', w: 6 }, { h: 'Rating schema', k: 'rating', w: 7 },
    { h: 'KW in title', k: 'kwt', w: 7 }, { h: 'KW in H1', k: 'kwh', w: 7 }, { h: 'Title', k: 'title', w: 55 }, { h: 'Schema', k: 'schema', w: 40 }, { h: 'Verdict (us)', k: 'verdict', w: 40, wrap: true },
  ], cmpRows, { scoreCols: ['overall', 'content', 'ai'] });

  // ---------------- 11. Keyword Gaps
  addTable(wb.addWorksheet('Keyword Gaps'), [
    { h: 'Our course', k: 'course', w: 45 }, { h: 'Target keyword', k: 'keyword', w: 32 }, { h: 'Missing topic / term (used by competitors, absent on our page)', k: 'term', w: 40 },
    { h: 'Used by', k: 'usedBy', w: 40 }, { h: '# competitors', k: 'competitorCount', w: 10 }, { h: 'Total uses', k: 'totalUses', w: 9 },
  ], comp.gaps);

  // ---------------- 12. Arabic Pages
  const ws12 = wb.addWorksheet('Arabic Pages', { properties: { tabColor: { argb: 'FFDC3545' } } });
  const arPages = ok.filter((x) => x.type === 'Arabic course');
  const enTwins = arPages.map((a) => ok.find((e) => e.path === a.path.replace('/ar/courses/', '/courses/'))).filter(Boolean);
  const ratios = arPages.map((a) => { const e = enTwins.find((x) => x.path === a.path.replace('/ar/courses/', '/courses/')); return e ? a.wordCount / e.wordCount : null; }).filter((r) => r != null);
  const arDepth = arPages.length && ratios.length
    ? `Arabic pages average ${avg(arPages.map((a) => a.wordCount))} words vs ${avg(enTwins.map((e) => e.wordCount))} on their English twins (${Math.round(Math.min(...ratios) * 100)}–${Math.round(Math.max(...ratios) * 100)}% of the English length); ${arPages.filter((a) => a.arRatio < 0.85).length} pages still have >15% English text.`
    : 'No Arabic pages found.';
  ARABIC_WHY.map((t) => t.replace('{AR_DEPTH}', arDepth)).forEach((t, i) => { const r = ws12.addRow([t]); r.font = i === 0 ? { bold: true, size: 13 } : {}; ws12.mergeCells(r.number, 1, r.number, 12); r.alignment = { wrapText: true, vertical: 'top' }; r.height = i === 0 ? 20 : 32; });
  ws12.addRow([]);
  const enBySlug = new Map(ok.filter((p) => p.type === 'Course').map((p) => [p.path.split('/').pop(), p]));
  const arCols = [
    { h: 'Arabic URL', k: 'url', w: 55 }, { h: 'Overall', k: 'overall', w: 8 }, { h: 'Arabic text %', k: 'ar', w: 8 }, { h: 'Title (Arabic?)', k: 'title', w: 50 }, { h: 'H1', k: 'h1', w: 45 }, { h: 'Words AR', k: 'w', w: 8 }, { h: 'Words EN twin', k: 'we', w: 8 },
    { h: 'AR/EN length %', k: 'ratio', w: 8 }, { h: 'hreflang', k: 'hl', w: 8 }, { h: 'Inlinks', k: 'in', w: 7 }, { h: 'Contextual inlinks', k: 'cin', w: 9 }, { h: 'FAQ', k: 'faq', w: 5 }, { h: 'Arabic keyword', k: 'kw', w: 28 }, { h: 'KW title/H1', k: 'kwp', w: 9 }, { h: 'GSC impr.', k: 'gi', w: 8 }, { h: 'Why it is not ranking', k: 'why', w: 90 },
  ];
  const hr = ws12.addRow(arCols.map((c) => c.h));
  hr.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  hr.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F2937' } };
  arCols.forEach((c, i) => { ws12.getColumn(i + 1).width = c.w; });
  for (const p of ok.filter((x) => x.type === 'Arabic course').sort((a, b) => a.scores.overall - b.scores.overall)) {
    const en = enBySlug.get(p.path.split('/').pop());
    const g = gscPage(p);
    const reasons = [...p.issues].sort((a, b) => SEV_W[b.severity] - SEV_W[a.severity]).slice(0, 5).map((i) => `• ${i.msg}`);
    if (en && p.wordCount < en.wordCount * 0.7) reasons.unshift(`• Arabic version is ${Math.round((1 - p.wordCount / en.wordCount) * 100)}% shorter than English`);
    const row = ws12.addRow([p.url, p.scores.overall, Math.round(p.arRatio * 100), p.title, p.h1s[0] || '', p.wordCount, en ? en.wordCount : '', en ? Math.round((p.wordCount / en.wordCount) * 100) : '', p.hreflangs.length, p.inlinks, p.contentInlinks, p.faqSchemaCount, p.kw ? p.kw.keyword : '(no Arabic keyword set)', p.kw ? `${yes(p.kw.inTitle)} ${yes(p.kw.inH1)}` : '', g ? g.impressions : '', reasons.join('\n')]);
    row.alignment = { wrapText: true, vertical: 'top' };
    row.getCell(2).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: scoreFill(p.scores.overall) } };
  }
  ws12.views = [{ state: 'frozen', ySplit: hr.number }];

  // ---------------- 13. AI & Gemini Readiness
  addTable(wb.addWorksheet('AI & Gemini Readiness'), [
    { h: 'URL', k: 'url', w: 55 }, { h: 'Type', k: 'type', w: 13 }, { h: 'AI score', k: 'ai', w: 8 }, { h: 'Answer-first intro', k: 'af', w: 8 }, { h: 'Question headings', k: 'qh', w: 8 }, { h: 'FAQ schema Qs', k: 'faq', w: 8 },
    { h: 'Lists', k: 'lists', w: 6 }, { h: 'Tables', k: 'tables', w: 6 }, { h: 'Stats/numbers', k: 'stats', w: 7 }, { h: 'Definition sentences', k: 'def', w: 8 }, { h: 'Schema types', k: 'schema', w: 40 }, { h: 'First paragraph (what AI reads first)', k: 'fp', w: 70, wrap: true }, { h: 'Recommendation', k: 'rec', w: 70, wrap: true },
  ], ok.filter((p) => p.type !== 'News').sort((a, b) => a.scores.ai - b.scores.ai).map((p) => {
    const rec = [];
    if (!p.answerFirst) rec.push('Open with a 40–60 word direct answer (what, who, duration, where).');
    if (p.questionHeadings < 3) rec.push('Add 3–5 question H2/H3s matching real queries.');
    if (!p.tables) rec.push('Add a "course at a glance" table.');
    if (!p.eeat.stats) rec.push('Add concrete numbers (hours, fee, students, salary).');
    if (!p.faqSchemaCount) rec.push('Add a visible FAQ section.');
    return { url: p.url, type: p.type, ai: p.scores.ai, af: yes(p.answerFirst), qh: p.questionHeadings, faq: p.faqSchemaCount, lists: p.lists, tables: p.tables, stats: yes(p.eeat.stats), def: p.definitionLike, schema: p.schemaTypes.join(', '), fp: p.firstPara, rec: rec.join(' ') };
  }), { scoreCols: ['ai'] });

  // ---------------- 14. Rankings
  const ws14 = wb.addWorksheet('Rankings', { properties: { tabColor: { argb: 'FF0D6EFD' } } });
  if (ranks.gscByCourse) {
    addTable(ws14, [
      { h: 'Course', k: 'slug', w: 45 }, { h: 'Target keyword', k: 'keyword', w: 32 }, { h: 'Exact keyword position', k: 'exactPosition', w: 10 }, { h: 'Prev 28d position', k: 'exactPrev', w: 10 },
      { h: 'Related queries', k: 'relatedQueries', w: 9 }, { h: 'Impressions (28d)', k: 'impressions', w: 10 }, { h: 'Clicks (28d)', k: 'clicks', w: 8 }, { h: 'Top query', k: 'topQuery', w: 35 }, { h: 'Top query pos.', k: 'topQueryPosition', w: 8 }, { h: 'Ranking page', k: 'topQueryPage', w: 55 },
    ], ranks.gscByCourse.map((r) => ({ ...r, exactPosition: r.exactPosition ? Math.round(r.exactPosition * 10) / 10 : 'not in data', exactPrev: r.exactPrev ? Math.round(r.exactPrev * 10) / 10 : '', topQueryPosition: r.topQueryPosition ? Math.round(r.topQueryPosition * 10) / 10 : '' })));
    const wsq = wb.addWorksheet('GSC Queries');
    addTable(wsq, [
      { h: 'Query', k: 'query', w: 45 }, { h: 'Page', k: 'page', w: 60 }, { h: 'Clicks', k: 'clicks', w: 8 }, { h: 'Impressions', k: 'impressions', w: 10 }, { h: 'CTR %', k: 'ctr', w: 7 }, { h: 'Position', k: 'position', w: 8 }, { h: 'Prev position', k: 'prevPosition', w: 9 }, { h: 'Opportunity', k: 'opp', w: 40 },
    ], ranks.gsc.queries.sort((a, b) => b.impressions - a.impressions).slice(0, 5000).map((r) => ({
      ...r, ctr: Math.round(r.ctr * 1000) / 10, position: Math.round(r.position * 10) / 10, prevPosition: r.prevPosition ? Math.round(r.prevPosition * 10) / 10 : '',
      opp: r.position > 4 && r.position <= 20 && r.impressions > 50 ? 'Striking distance (pos 5–20) — improve page' : r.position <= 5 && r.ctr < 0.03 ? 'Low CTR — rewrite title/meta' : '',
    })));
  }
  if (ranks.serp) {
    const start = ws14.rowCount ? ws14.rowCount + 3 : 1;
    const hdr = ['Keyword', 'Lang', ...ranks.serp.domains, 'AI Overview?', 'AI Overview cites us?', 'Local pack?', 'Top 3 results'];
    const r0 = ws14.getRow(start);
    r0.values = [`Live ${ranks.serp.source}`];
    r0.font = { bold: true, size: 13 };
    const rh = ws14.getRow(start + 1);
    rh.values = hdr;
    rh.font = { bold: true };
    ranks.serp.serp.forEach((s, i) => {
      ws14.getRow(start + 2 + i).values = [s.q, s.lang, ...ranks.serp.domains.map((d) => (s.positions && s.positions[d] ? s.positions[d].position : s.error ? 'error' : '>100')), yes(s.aiOverview), yes(s.aiOverviewCitesUs), yes(s.localPack), (s.top3 || []).join('\n')];
    });
  }
  if (!ranks.gsc && !ranks.serp && ranks.snapshot) {
    textSheet(ws14, [[`${ranks.snapshot.source}`, ''], ['Note', ranks.snapshot.note || 'Indicative only — not live Google UAE data.']], [40, 120]);
    ws14.addRow([]);
    const hh = ws14.addRow(['Keyword', 'Lang', 'Orbit found?', 'Who ranks (in order)', 'Notes']);
    hh.font = { bold: true };
    (ranks.snapshot.rows || []).forEach((r) => { const row = ws14.addRow([r.keyword, r.lang, r.orbit, r.ranking, r.notes || '']); row.alignment = { wrapText: true, vertical: 'top' }; });
    ws14.getColumn(4).width = 90;
    ws14.getColumn(5).width = 50;
  }
  if (!ranks.gsc && !ranks.serp) {
    ws14.addRow([]);
    textSheet(ws14, [
      ['Live Google rankings are not connected yet', ''],
      ['Why', 'Scraping Google directly breaks Google\'s terms and gets blocked. Real positions come from Google Search Console (free, your own data) or a SERP API (paid, includes competitors).'],
      ['Option A — Search Console (recommended, free)', AUTOMATION.find((a) => a[0].startsWith('Enable live'))[1]],
      ['Option B — SerpAPI (competitor positions + AI Overview presence)', AUTOMATION.find((a) => a[0].startsWith('Enable competitor'))[1]],
      ...(ranks.errors.length ? [['Errors', ranks.errors.join('; ')]] : []),
    ], [40, 120]);
  }

  // ---------------- 15. Internal Links
  addTable(wb.addWorksheet('Internal Links'), [
    { h: 'URL', k: 'url', w: 55 }, { h: 'Type', k: 'type', w: 13 }, { h: 'Inlinks (all, incl. menus)', k: 'in', w: 10 }, { h: 'Contextual inlinks (in-body)', k: 'cin', w: 10 }, { h: 'Outgoing in-content links', k: 'out', w: 10 }, { h: 'External domains linked', k: 'ext', w: 9 }, { h: 'Anchors pointing here', k: 'anchors', w: 70, wrap: true }, { h: 'Status', k: 'st', w: 30 },
  ], ok.sort((a, b) => a.inlinks - b.inlinks).map((p) => ({
    url: p.url, type: p.type, in: p.inlinks, cin: p.contentInlinks, out: p.internalLinks, ext: p.externalLinks, anchors: p.anchorsIn.join(' | '),
    st: p.path === '/' ? '' : p.inlinks === 0 ? 'ORPHAN' : p.contentInlinks === 0 && /Course/.test(p.type) ? 'No contextual links' : '',
  })));

  // ---------------- 16 & 17. Guides
  textSheet(wb.addWorksheet('Gemini Ranking Guide'), GEMINI_GUIDE);
  textSheet(wb.addWorksheet('Weekly Automation'), [['How the weekly SEO agent works', ''], ...AUTOMATION]);

  const stamp = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dubai' }); // YYYY-MM-DD, Dubai date
  const file = path.join(config.report.outDir, `orbit-seo-report-${stamp}.xlsx`);
  await wb.xlsx.writeFile(file);

  history.push({ date: stamp, pages: pages.length, avgOverall, sev: sevCount, perPage: Object.fromEntries(ok.map((p) => [p.path, p.scores.overall])) });
  fs.writeFileSync(path.join(config.report.outDir, 'history.json'), JSON.stringify(history.slice(-26)));
  return { file, summary: { pages: pages.length, avgOverall, sevCount, last } };
}

module.exports = { buildReport };
