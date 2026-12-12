/**
 * One-off SEO content fixes from the SEO agent report (Dec 2026).
 *
 *   node scripts/seo-content-fixes.js --dry-run --out=/path/changes.json   # plan only
 *   node scripts/seo-content-fixes.js --out=/path/changes.json             # apply
 *
 * 1. Removes "H3 1:" style placeholder prefixes left in course descriptions.
 * 2. Fixes a news post whose meta title/description belonged to a different (CCTV) post.
 * 3. Gives the two "Sales Representative" job posts distinct titles.
 * 4. English course titles/H1s that were missing the term people search.
 * 5. Arabic titles/H1s that were missing the Arabic search phrase.
 * 6. STATIC contextual course links: in blog/news bodies and course descriptions, the first
 *    mention of a course's name becomes a plain <a href="/courses/<slug>"> written into the
 *    stored HTML — each course linked once per page, never inside headings or existing links,
 *    max 5 per post / 4 per course page, existing course links counted and never duplicated.
 * Every change is logged (before → after) to --out for the change report.
 */
require('dotenv').config();
const fs = require('fs');
const { prisma } = require('@orbit/db');
const { revalidateTag } = require('../src/lib/revalidate');

const DRY = process.argv.includes('--dry-run');
const OUT = (process.argv.find((a) => a.startsWith('--out=')) || '').slice(6) || 'seo-content-changes.json';
const changes = [];
const log = (kind, record, field, before, after, note = '') => changes.push({ kind, record, field, before, after, note });

// ---------------------------------------------------------------- 4/5. titles
const EN_COURSES = {
  'advance-excel-course-in-dubai': { name: 'Advanced Excel', metaTitle: 'Advanced Excel Course in Dubai | Orbit Training Center' },
  'search-engine-optimization-training': { name: 'SEO (Search Engine Optimization)', metaTitle: 'SEO Course in Dubai | Search Engine Optimization Training – Orbit' },
  'ccnp-encor-350-401-preparation-course-dubai': { name: 'CCNP ENCOR 350-401' },
  'enscape-render-course': { name: 'Enscape Rendering', metaTitle: 'Enscape Rendering Course in Dubai | Real-Time Render Training' },
  'html-web-development-course': { metaTitle: 'HTML, CSS & Frontend Web Development Course in Dubai | Orbit' },
  'planswift-course': { metaTitle: 'PlanSwift Course in Dubai | Quantity Takeoff Training – Orbit' },
  'vray-training-course-in-dubai': { name: 'V-Ray (Vray)', metaTitle: 'V-Ray (Vray) Course in Dubai | Professional Rendering Training' },
};
const AR_BRAND = ' – مركز أوربت للتدريب';
const AR_NAMES = {
  '3ds-max-training-course-in-dubai': 'دورة ثري دي ماكس 3ds Max في دبي',
  'bim-manager-training-program': 'دورة مدير نمذجة معلومات البناء (بيم BIM) في دبي',
  'ccna-course-in-dubai': 'دورة سيسكو CCNA في دبي',
  'graphic-design-training-in-dubai': 'دورة جرافيك ديزاين (التصميم الجرافيكي) في دبي',
  'power-bi-course': 'دورة باور بي اي Power BI في دبي',
  'primavera-course-in-dubai-2': 'دورة بريمافيرا Primavera P6 في دبي',
  'python-course-in-dubai': 'دورة بايثون Python في دبي',
  'revit-architecture-training-course-dubai': 'دورة ريفيت معماري (Revit Architecture) في دبي',
  'revit-mep-training-course-in-dubai': 'دورة ريفيت ام اي بي Revit MEP في دبي',
  'autocad-electrical-course': 'دورة أوتوكاد إلكتريكال AutoCAD Electrical في دبي',
  'fortinet-fortigate-firewall-course-in-dubai': 'دورة جدار الحماية فورتينت FortiGate في دبي',
  'microsoft-office-advance-course': 'دورة مايكروسوفت أوفيس Microsoft Office في دبي',
  'revit-infrastructure-course-in-dubai-2': 'دورة نمذجة معلومات البنية التحتية Infrastructure BIM في دبي',
  'tekla-structure-training-in-dubai': 'دورة تكلا ستركتشرز Tekla Structures في دبي',
};

// ---------------------------------------------------------------- 6. static links
// [course slug, anchor phrases]. Longer/more specific phrases are tried first. Phrases with a
// capital letter match case-sensitively ("Excel" never matches "excel at").
const ANCHORS = [
  ['autocad-civil-3d-training-course-in-dubai', ['AutoCAD Civil 3D', 'Civil 3D']],
  ['autocad-mep-course-in-dubai', ['AutoCAD MEP']],
  ['autocad-electrical-course', ['AutoCAD Electrical']],
  ['autocad-training-course-in-dubai-4', ['AutoCAD']],
  ['revit-mep-training-course-in-dubai', ['Revit MEP']],
  ['revit-structure-training-in-dubai', ['Revit Structure']],
  ['revit-architecture-training-course-dubai', ['Revit Architecture']],
  ['revit-bim-training-course', ['Revit']],
  ['bim-manager-training-program', ['BIM Manager', 'BIM management']],
  ['navisworks-course', ['Navisworks']],
  ['3ds-max-training-course-in-dubai', ['3ds Max', '3DS Max']],
  ['sketchup-training-course-in-dubai', ['SketchUp']],
  ['staad-pro-course', ['STAAD Pro', 'STAAD.Pro']],
  ['etabs-structure-course-training-in-dubai', ['ETABS']],
  ['robot-structural-analysis-course-in-dubai', ['Robot Structural Analysis']],
  ['tekla-structure-training-in-dubai', ['Tekla Structures', 'Tekla']],
  ['primavera-course-in-dubai-2', ['Primavera P6', 'Primavera']],
  ['microsoft-project-course', ['Microsoft Project', 'MS Project']],
  ['solidworks-course-dubai', ['SolidWorks', 'SOLIDWORKS']],
  ['fusion-360-training-course-in-dubai', ['Fusion 360']],
  ['autodesk-inventor-course', ['Autodesk Inventor']],
  ['catia-course-in-dubai', ['CATIA']],
  ['quantity-surveying-course', ['quantity surveying']],
  ['interior-design-training-course-in-dubai', ['interior design']],
  ['lumion-training-course-in-dubai', ['Lumion']],
  ['vray-training-course-in-dubai', ['V-Ray']],
  ['enscape-render-course', ['Enscape']],
  ['rhino-course-in-dubai', ['Rhino 3D', 'Rhinoceros']],
  ['dialux-course-in-dubai', ['DIALux']],
  ['esri-arcgis-course', ['ArcGIS']],
  ['qgis-course-in-dubai', ['QGIS']],
  ['pvsyst-course-in-dubai', ['PVsyst']],
  ['python-course-in-dubai', ['Python']],
  ['power-bi-course', ['Power BI']],
  ['advance-excel-course-in-dubai', ['Advanced Excel', 'Microsoft Excel', 'MS Excel']],
  ['data-analytics-training-course', ['data analytics']],
  ['digital-marketing-course', ['digital marketing']],
  ['social-media-marketing-course', ['social media marketing']],
  ['search-engine-optimization-training', ['search engine optimization', 'SEO']],
  ['graphic-design-training-in-dubai', ['graphic design']],
  ['photoshop-course-in-dubai', ['Photoshop']],
  ['figma-ui-ux-course-in-dubai', ['Figma', 'UI/UX design']],
  ['ccna-course-in-dubai', ['CCNA']],
  ['fortinet-fortigate-firewall-course-in-dubai', ['FortiGate', 'Fortinet']],
  ['aws-server-course-in-dubai', ['AWS']],
  ['cctv-training-in-dubai', ['CCTV']],
  ['blender-3d-animation-course-training-in-dubai', ['Blender']],
  ['website-development-course', ['web development']],
  ['react-js-course-in-dubai', ['React JS', 'React.js']],
  ['mern-stack-course-in-dubai', ['MERN stack', 'MERN Stack']],
  ['wordpress-development-training', ['WordPress']],
  ['ai-prompt-engineering-course', ['prompt engineering']],
];

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function buildMatchers(validSlugs) {
  const list = [];
  for (const [slug, phrases] of ANCHORS) {
    if (!validSlugs.has(slug)) continue;
    for (const p of phrases) list.push({ slug, phrase: p, re: new RegExp(`(?<![\\w/-])${esc(p)}(?![\\w-])`, /[A-Z]/.test(p) ? '' : 'i') });
  }
  return list.sort((a, b) => b.phrase.length - a.phrase.length);
}

/**
 * Adds first-mention course links to an HTML string without re-serialising it: the HTML is
 * split into tags and text, and only text that sits inside <p>/<li> and outside <a>,
 * headings, <code>/<pre>, scripts and styles is touched.
 */
function addStaticLinks(html, matchers, { selfSlug = null, cap = 5 } = {}) {
  if (!html) return { html, added: [] };
  const already = new Set([...html.matchAll(/href=["'](?:https?:\/\/(?:www\.)?orbittraining\.ae)?\/courses\/([a-z0-9-]+)/gi)].map((m) => m[1]));
  let budget = cap - already.size;
  if (budget <= 0) return { html, added: [] };
  const linked = new Set([...already, ...(selfSlug ? [selfSlug] : [])]);
  const added = [];
  const parts = html.split(/(<[^>]+>)/);
  const depth = { a: 0, h: 0, code: 0, block: 0 };
  for (let i = 0; i < parts.length; i += 1) {
    const part = parts[i];
    if (!part) continue;
    if (part.startsWith('<')) {
      const m = part.match(/^<\s*(\/)?\s*([a-z0-9]+)/i);
      if (!m) continue;
      const close = !!m[1];
      const tag = m[2].toLowerCase();
      const d = close ? -1 : (/\/>$/.test(part) ? 0 : 1);
      if (tag === 'a') depth.a = Math.max(0, depth.a + d);
      else if (/^h[1-6]$/.test(tag)) depth.h = Math.max(0, depth.h + d);
      else if (['code', 'pre', 'script', 'style', 'button', 'figcaption'].includes(tag)) depth.code = Math.max(0, depth.code + d);
      else if (['p', 'li', 'td', 'dd'].includes(tag)) depth.block = Math.max(0, depth.block + d);
      continue;
    }
    if (depth.a || depth.h || depth.code || !depth.block || budget <= 0) continue;
    let text = part;
    // Within one text node, link at most one phrase per pass and re-scan the remainder.
    let out = '';
    while (text && budget > 0) {
      let best = null;
      for (const mt of matchers) {
        const r = mt.re.exec(text);
        if (r && (!best || r.index < best.index || (r.index === best.index && mt.phrase.length > best.len))) best = { index: r.index, len: r[0].length, word: r[0], slug: mt.slug };
      }
      if (!best) break;
      if (linked.has(best.slug)) {
        // Already linked (or the page itself): keep this mention as plain text and move on,
        // so a shorter phrase inside it ("Revit" in "Revit MEP") is never linked elsewhere.
        out += text.slice(0, best.index + best.len);
        text = text.slice(best.index + best.len);
        continue;
      }
      out += `${text.slice(0, best.index)}<a href="/courses/${best.slug}">${best.word}</a>`;
      text = text.slice(best.index + best.len);
      linked.add(best.slug);
      added.push({ slug: best.slug, anchor: best.word });
      budget -= 1;
    }
    parts[i] = out + text;
  }
  return { html: parts.join(''), added };
}

const stripPlaceholders = (html) => (html || '').replace(/(<h[1-6][^>]*>)(\s*(?:<[^>]+>\s*)*)H[1-6]\s*\d*\s*[:.\-–]\s*/gi, '$1$2');

async function main() {
  const courses = await prisma.course.findMany({ select: { id: true, slug: true, name: true, metaTitle: true, fullDescription1: true, fullDescription2: true, isPublished: true } });
  const validSlugs = new Set(courses.filter((c) => c.isPublished).map((c) => c.slug));
  const matchers = buildMatchers(validSlugs);
  const updates = [];

  // 1 + 4 + 6 (courses)
  for (const c of courses) {
    const data = {};
    for (const f of ['fullDescription1', 'fullDescription2']) {
      const cleaned = stripPlaceholders(c[f]);
      if (cleaned !== (c[f] || '')) { log('Placeholder headings removed', `/courses/${c.slug}`, f, (c[f].match(/<h[1-6][^>]*>\s*H[1-6][^<]{0,70}/gi) || []).join(' | '), '(prefix removed)'); data[f] = cleaned; }
    }
    // Static links: the two description fields share one budget of 4.
    let remaining = 4;
    const seen = new Set();
    for (const f of ['fullDescription1', 'fullDescription2']) {
      const src = data[f] ?? c[f];
      if (!src || remaining <= 0) continue;
      const { html, added } = addStaticLinks(src, matchers.filter((m) => !seen.has(m.slug)), { selfSlug: c.slug, cap: remaining });
      if (added.length) {
        data[f] = html;
        added.forEach((a) => { seen.add(a.slug); log('Static course link added', `/courses/${c.slug}`, f, a.anchor, `/courses/${a.slug}`); });
        remaining -= added.length;
      }
    }
    const t = EN_COURSES[c.slug];
    if (t) {
      if (t.name && t.name !== c.name) { log('Course title/H1', `/courses/${c.slug}`, 'name', c.name, t.name); data.name = t.name; }
      if (t.metaTitle && t.metaTitle !== c.metaTitle) { log('Course title/H1', `/courses/${c.slug}`, 'metaTitle', c.metaTitle, t.metaTitle); data.metaTitle = t.metaTitle; }
    }
    if (Object.keys(data).length) updates.push(() => prisma.course.update({ where: { id: c.id }, data }));
  }

  // 5. Arabic titles
  const trs = await prisma.courseTranslation.findMany({ where: { locale: 'ar' }, select: { id: true, name: true, metaTitle: true, course: { select: { slug: true } } } });
  for (const tr of trs) {
    const name = AR_NAMES[tr.course.slug];
    if (!name) continue;
    const metaTitle = `${name}${AR_BRAND}`;
    if (name !== tr.name) log('Arabic title/H1', `/ar/courses/${tr.course.slug}`, 'name', tr.name, name);
    if (metaTitle !== tr.metaTitle) log('Arabic title/H1', `/ar/courses/${tr.course.slug}`, 'metaTitle', tr.metaTitle, metaTitle);
    updates.push(() => prisma.courseTranslation.update({ where: { id: tr.id }, data: { name, metaTitle } }));
  }

  // 2 + 6 (posts)
  const posts = await prisma.blogPost.findMany({ where: { isPublished: true }, select: { id: true, slug: true, section: true, title: true, metaTitle: true, metaDescription: true, bodyHtml: true } });
  for (const p of posts) {
    const path = p.section ? `/${p.section}/${p.slug}` : `/blog/${p.slug}`;
    const data = {};
    if (p.slug === 'unraveling-the-hype-how-popular-is-javascript-today' && /cctv/i.test(p.metaTitle || '')) {
      log('Wrong meta fixed', path, 'metaTitle', p.metaTitle, 'How Popular Is JavaScript Today? Trends & Uses | Orbit');
      log('Wrong meta fixed', path, 'metaDescription', p.metaDescription, '(cleared — page now uses its own excerpt)');
      data.metaTitle = 'How Popular Is JavaScript Today? Trends & Uses | Orbit';
      data.metaDescription = null;
    }
    const { html, added } = addStaticLinks(p.bodyHtml, matchers, { cap: 5 });
    if (added.length) {
      data.bodyHtml = html;
      added.forEach((a) => log('Static course link added', path, 'bodyHtml', a.anchor, `/courses/${a.slug}`));
    }
    if (Object.keys(data).length) updates.push(() => prisma.blogPost.update({ where: { id: p.id }, data }));
  }

  // 3. jobs
  const job = await prisma.job.findUnique({ where: { slug: 'tele-caller-sales-executive' } });
  if (job && job.jobTitle !== 'Tele Caller Sales Executive') {
    log('Duplicate title fixed', '/career/tele-caller-sales-executive', 'jobTitle', job.jobTitle, 'Tele Caller Sales Executive');
    updates.push(() => prisma.job.update({ where: { id: job.id }, data: { jobTitle: 'Tele Caller Sales Executive' } }));
  }

  const summary = changes.reduce((m, c) => ({ ...m, [c.kind]: (m[c.kind] || 0) + 1 }), {});
  fs.writeFileSync(OUT, JSON.stringify({ generatedAt: new Date().toISOString(), dryRun: DRY, summary, changes }, null, 1));
  console.log(DRY ? 'DRY RUN — nothing written' : `Applying ${updates.length} record updates…`);
  console.log(summary);
  if (!DRY) {
    for (let i = 0; i < updates.length; i += 25) await prisma.$transaction(updates.slice(i, i + 25).map((f) => f()));
    await Promise.all(['courses', 'blog-posts', 'jobs', 'mega-menu'].map((t) => revalidateTag(t)));
    console.log('Done; cache tags revalidated.');
  }
}

module.exports = { addStaticLinks, buildMatchers, stripPlaceholders, ANCHORS };
if (require.main === module) {
  main().catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => prisma.$disconnect());
}
