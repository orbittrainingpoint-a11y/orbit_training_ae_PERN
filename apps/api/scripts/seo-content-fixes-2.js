/**
 * SEO content fixes, round 2 (from the 12 Dec 2026 SEO agent re-audit).
 *
 *   node scripts/seo-content-fixes-2.js --dry-run --out=/path/plan.json   # plan only
 *   node scripts/seo-content-fixes-2.js --out=/path/applied.json          # apply
 *
 * Courses   – second copy of a repeated heading renamed ("What Is X?" → "How Does X Work?");
 *             paragraphs over 110 words split at a sentence boundary; 17 titles shortened to
 *             ≤ 65 chars; two meta descriptions fixed.
 * Arabic    – titles kept ≤ 65 chars; the Arabic search phrase added to 8 meta descriptions.
 * Posts     – one corrupted article restored; bold one-line "headings" made real headings;
 *             bare "Introduction" headings removed; statement headings that match a clear
 *             pattern rewritten as questions (max 2, only in posts with none); long paragraphs
 *             split; missing image alt text; more static first-mention course links (same rules
 *             as round 1); meta descriptions over 170 chars trimmed; titles over 65 shortened.
 * Pages     – home/about/careers/contact/corporate titles, descriptions and opening lines.
 * Every change is logged (before → after) to --out.
 */
require('dotenv').config();
const fs = require('fs');
const { prisma } = require('@orbit/db');
const { revalidateTag } = require('../src/lib/revalidate');
const { addStaticLinks, ANCHORS } = require('./seo-content-fixes');
const L = require('./lib/html-seo');

const DRY = process.argv.includes('--dry-run');
const OUT = (process.argv.find((a) => a.startsWith('--out=')) || '').slice(6) || 'seo-content-changes-2.json';
const changes = [];
const log = (kind, record, field, before, after) => changes.push({ kind, record, field, before, after });

// ------------------------------------------------------------------ titles & metas
const COURSE_TITLES = {
  'comptia-course-in-dubai': 'CompTIA Certification Course in Dubai | Training & Exam Prep',
  'openflows-course-in-dubai': 'Bentley OpenFlows Course in Dubai | Training & Certification',
  'openroads-course-in-dubai': 'Bentley OpenRoads Course in Dubai | Training & Certification',
  'infraworks-course-in-dubai': 'Autodesk InfraWorks Course in Dubai | Training & Certification',
  'swift-banking-operations-course-in-dubai': 'SWIFT Payments & Banking Operations Course in Dubai | Orbit',
  'autodesk-vault-plm-course-in-dubai': 'Autodesk Vault / PLM Course in Dubai | Training & Certification',
  'bentley-microstation-course-in-dubai': 'Bentley MicroStation Course in Dubai | Training & Certification',
  'structural-bridge-design-course-in-dubai': 'Structural Bridge Design Course in Dubai | Orbit Training',
  'autodesk-vehicle-tracking-course-in-dubai': 'Autodesk Vehicle Tracking Course in Dubai | Orbit Training',
  'bim-standards-iso-19650-course-in-dubai': 'BIM Standards & ISO 19650 Course in Dubai | Orbit Training',
  'robot-structural-analysis-course-in-dubai': 'Robot Structural Analysis Course in Dubai | Orbit Training',
  'vps-server-course-in-dubai': 'VPS Server Administration Course in Dubai | Orbit Training',
  'autodesk-maya-course-in-dubai': 'Autodesk Maya Course in Dubai | 3D Animation Training',
  'bim-360-construction-cloud-course-in-dubai': 'BIM 360 / Construction Cloud Course in Dubai | Orbit Training',
  'twinmotion-course-in-dubai': 'Twinmotion Course in Dubai | Real-Time Rendering Training',
  // Exam-prep pages deliberately keep "Dubai" out of the title.
  'ccna-200-301-exam-preparation-course-dubai': 'CCNA 200-301 Exam Preparation Course | CCNA Exam Prep – Orbit',
  'ccnp-encor-350-401-preparation-course-dubai': 'CCNP ENCOR 350-401 Preparation Course | Exam Prep – Orbit',
};
const COURSE_METAS = {
  'vray-training-course-in-dubai': 'Learn V-Ray (Vray) rendering in Dubai: photorealistic visualization for 3ds Max, SketchUp and Revit, taught by industry experts in project-based sessions.',
  'qgis-course-in-dubai': 'Learn QGIS in Dubai with hands-on training in open-source GIS, mapping and spatial analysis, in person or online, with a certificate UAE employers recognise.',
};
const AR_BRAND = ' – مركز أوربت للتدريب';
const AR_KEYWORDS = {
  'revit-architecture-training-course-dubai': 'دورة ريفيت معماري في دبي',
  'bim-manager-training-program': 'دورة بيم في دبي',
  '3ds-max-training-course-in-dubai': 'دورة ثري دي ماكس في دبي',
  'primavera-course-in-dubai-2': 'دورة بريمافيرا في دبي',
  'python-course-in-dubai': 'دورة بايثون في دبي',
  'power-bi-course': 'دورة باور بي اي في دبي',
  'graphic-design-training-in-dubai': 'دورة جرافيك ديزاين في دبي',
  'ccna-course-in-dubai': 'دورة سيسكو CCNA في دبي',
};

// Page records edited in the admin (titles get " | Orbit Training Center" from the layout).
const PAGES = {
  home: {
    sections: (s) => ({
      ...s,
      hero: { ...s.hero, subtitle: 'Orbit Training Center is a KHDA-approved institute in Dubai offering 130+ professional certification courses across engineering, IT, design and business.' },
      stats: (s.stats || []).map((x) => (/certified courses/i.test(x.label) ? { ...x, value: '130+' } : x)),
    }),
  },
  'about-us': {
    sections: (s) => ({ ...s, hero: { ...s.hero, subtitle: 'Orbit Training Center is a KHDA-approved training institute in Dubai that bridges the gap between academic education and industry-ready skills.' } }),
  },
  career: {
    metaTitle: 'Careers and Job Openings in Dubai',
    metaDescription: 'Current job openings at Orbit Training Center, a KHDA-approved training institute in Al Barsha, Dubai. Read each role’s requirements and apply online.',
    sections: (s) => ({ ...s, hero: { ...s.hero, subtitle: 'These are the current open positions at our Dubai campus — open any role to see the details and apply.' } }),
  },
  'contact-us': {
    metaTitle: 'Contact Us in Al Barsha, Dubai',
    metaDescription: 'Contact Orbit Training Center in Al Barsha, Dubai: call, WhatsApp or email us, book a free demo class, or visit our centre on Sheikh Zayed Road.',
    sections: (s) => ({ ...s, hero: { ...s.hero, subtitle: 'Our team is here to help with courses, fees, schedules and corporate training — send a query and we reply the same day.' } }),
  },
  'for-corporate': {
    metaTitle: 'Corporate Training Programs in Dubai',
    metaDescription: 'Customised, project-based technical training for companies in Dubai’s engineering, construction, IT and design sectors — on-site, at our campus or online.',
    sections: (s) => ({ ...s, hero: { ...s.hero, subtitle: 'Orbit Training Center’s corporate programme is customised, project-based technical training for companies across Dubai’s engineering, construction, IT and design sectors — on-site, at our Dubai campus or fully online.' } }),
  },
};

// Extra first-mention phrases for courses round 1 did not cover. Same safety rules apply.
const MORE_ANCHORS = [
  ['advance-excel-course-in-dubai', ['Excel']],
  ['javascript-course', ['JavaScript']],
  ['node-js-course-in-dubai', ['Node.js']],
  ['vue-js-course-in-dubai', ['Vue.js']],
  ['html-web-development-course', ['HTML and CSS', 'HTML & CSS', 'HTML/CSS']],
  ['linux-server-course-in-dubai', ['Linux server', 'Linux servers']],
  ['windows-server-course-in-dubai', ['Windows Server']],
  ['azure-server-course-in-dubai', ['Microsoft Azure', 'Azure']],
  ['comptia-course-in-dubai', ['CompTIA']],
  ['ccnp-course-in-dubai', ['CCNP']],
  ['illustrator-course-in-dubai', ['Adobe Illustrator', 'Illustrator']],
  ['adobe-indesign-course-in-dubai', ['Adobe InDesign', 'InDesign']],
  ['premiere-pro-course-in-dubai', ['Premiere Pro']],
  ['after-effects-course', ['After Effects']],
  ['canva-course-in-dubai', ['Canva']],
  ['coreldraw-course', ['CorelDRAW']],
  ['autodesk-maya-course-in-dubai', ['Autodesk Maya']],
  ['twinmotion-course-in-dubai', ['Twinmotion']],
  ['odoo-development-course-in-dubai', ['Odoo']],
  ['sap2000-course', ['SAP2000']],
  ['grasshopper-course-in-dubai', ['Grasshopper']],
  ['dynamo-course', ['Dynamo']],
  ['archicad-course', ['ArchiCAD', 'Archicad']],
  ['vectorworks-course', ['Vectorworks']],
  ['allplan-course-in-dubai', ['Allplan']],
  ['bentley-microstation-course-in-dubai', ['MicroStation']],
  ['openroads-course-in-dubai', ['OpenRoads']],
  ['openflows-course-in-dubai', ['OpenFlows']],
  ['infraworks-course-in-dubai', ['InfraWorks']],
  ['bim-360-construction-cloud-course-in-dubai', ['BIM 360', 'Autodesk Construction Cloud']],
  ['bim-standards-iso-19650-course-in-dubai', ['ISO 19650']],
  ['autodesk-vault-plm-course-in-dubai', ['Autodesk Vault']],
  ['autodesk-vehicle-tracking-course-in-dubai', ['Vehicle Tracking']],
  ['structural-bridge-design-course-in-dubai', ['Structural Bridge Design']],
  ['autodesk-forma-course-in-dubai', ['Autodesk Forma']],
  ['creo-parametric-course', ['Creo Parametric']],
  ['planswift-course', ['PlanSwift']],
  ['cost-x-training-course-in-dubai', ['CostX']],
  ['php-laravel-course-in-dubai', ['Laravel']],
  ['python-django-web-development', ['Django']],
  ['oracle-database-course', ['Oracle Database']],
  ['microsoft-dynamics-course', ['Microsoft Dynamics', 'Dynamics 365']],
  ['quickbooks-accounting-course-in-dubai', ['QuickBooks']],
  ['chat-gpt-course-in-dubai', ['ChatGPT']],
  ['game-development-course-in-dubai', ['game development']],
  ['video-editing-course', ['video editing']],
  ['e-commerce-marketing', ['e-commerce marketing']],
  ['3d-printing-course', ['3D printing']],
  ['webflow-development-course-in-dubai', ['Webflow']],
  ['adobe-xd-course-in-dubai', ['Adobe XD']],
  ['ai-marketing-course-in-dubai', ['AI marketing']],
];

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function matchersFor(validSlugs) {
  const list = [];
  for (const [slug, phrases] of [...ANCHORS, ...MORE_ANCHORS]) {
    if (!validSlugs.has(slug)) continue;
    for (const p of phrases) list.push({ slug, phrase: p, re: new RegExp(`(?<![\\w/-])${esc(p)}(?![\\w-])`, /[A-Z]/.test(p) ? '' : 'i') });
  }
  return list.sort((a, b) => b.phrase.length - a.phrase.length);
}

function shortenTitle(t) {
  if (!t || t.length <= 65) return t;
  let s = t.replace(/\s*[|–-]\s*Orbit Training Center( Dubai)?$/i, ' | Orbit').replace(/\s*[|–-]\s*Orbit Training( Dubai)?$/i, ' | Orbit');
  if (s.length > 65) s = s.replace(/\s*\|\s*Orbit$/, '');
  return s.length <= 65 ? s : t;
}

async function main() {
  const updates = [];

  // ---------------------------------------------------------------- courses
  const courses = await prisma.course.findMany({ select: { id: true, slug: true, name: true, isPublished: true, metaTitle: true, metaDescription: true, fullDescription1: true, fullDescription2: true } });
  const validSlugs = new Set(courses.filter((c) => c.isPublished).map((c) => c.slug));
  const matchers = matchersFor(validSlugs);
  for (const c of courses) {
    const data = {};
    const path = `/courses/${c.slug}`;
    const dd = L.renameDuplicateHeadings([c.fullDescription1, c.fullDescription2]);
    dd.log.forEach((x) => log('Duplicate heading renamed', path, 'fullDescription2', x.before, x.after));
    ['fullDescription1', 'fullDescription2'].forEach((f, i) => {
      let html = dd.fields[i];
      const sp = L.splitLongParagraphs(html, { max: 110 });
      if (sp.splits) { log('Long paragraphs split', path, f, `${sp.splits} split(s)`, 'paragraphs ≤ 110 words'); html = sp.html; }
      if (html !== (c[f] || '')) data[f] = html;
    });
    if (COURSE_TITLES[c.slug] && COURSE_TITLES[c.slug] !== c.metaTitle) {
      if (COURSE_TITLES[c.slug].length > 65) throw new Error(`title too long: ${c.slug}`);
      log('Title shortened', path, 'metaTitle', c.metaTitle, COURSE_TITLES[c.slug]);
      data.metaTitle = COURSE_TITLES[c.slug];
    }
    if (COURSE_METAS[c.slug] && COURSE_METAS[c.slug] !== c.metaDescription) {
      log('Meta description', path, 'metaDescription', c.metaDescription, COURSE_METAS[c.slug]);
      data.metaDescription = COURSE_METAS[c.slug];
    }
    if (Object.keys(data).length) updates.push(() => prisma.course.update({ where: { id: c.id }, data }));
  }

  // ---------------------------------------------------------------- Arabic
  const trs = await prisma.courseTranslation.findMany({ where: { locale: 'ar' }, select: { id: true, name: true, metaTitle: true, metaDescription: true, course: { select: { slug: true } } } });
  for (const tr of trs) {
    const data = {};
    const path = `/ar/courses/${tr.course.slug}`;
    if (tr.metaTitle && tr.metaTitle.length > 65 && tr.metaTitle.endsWith(AR_BRAND)) {
      const t = tr.metaTitle.slice(0, -AR_BRAND.length);
      log('Arabic title shortened', path, 'metaTitle', tr.metaTitle, t);
      data.metaTitle = t;
    }
    const kw = AR_KEYWORDS[tr.course.slug];
    if (kw && !(tr.metaDescription || '').includes(kw)) {
      let body = (tr.metaDescription || '').trim();
      const room = 160 - kw.length - 2;
      if (body.length > room) body = `${body.slice(0, room - 1).replace(/\s+\S*$/, '')}…`;
      const md = `${kw}: ${body}`;
      log('Arabic meta keyword', path, 'metaDescription', tr.metaDescription, md);
      data.metaDescription = md;
    }
    if (Object.keys(data).length) updates.push(() => prisma.courseTranslation.update({ where: { id: tr.id }, data }));
  }

  // ---------------------------------------------------------------- posts
  const posts = await prisma.blogPost.findMany({ where: { isPublished: true }, select: { id: true, slug: true, section: true, title: true, metaTitle: true, metaDescription: true, bodyHtml: true } });
  for (const p of posts) {
    const path = p.section ? `/${p.section}/${p.slug}` : `/blog/${p.slug}`;
    const data = {};
    let html = p.bodyHtml || '';

    const rp = L.repairEscapedHref(html);
    if (rp.repaired) { log('Corrupted article restored', path, 'bodyHtml', 'article text trapped inside a link attribute', 'original markup restored'); html = rp.html; }

    const ph = L.promotePseudoHeadings(html);
    ph.log.forEach((x) => log('Bold paragraph → heading', path, 'bodyHtml', x.before, x.after));
    html = ph.html;

    if (p.slug === 'revit-mep-vs-autocad-mep-dubai-mep-guide') {
      // The FAQ repeats two questions used as sub-headings earlier; the earlier ones get descriptive names.
      const pairs = [
        ['Does Revit MEP automatically update drawings when changes are made?', 'Automatic Drawing Updates in Revit MEP'],
        ['Is AutoCAD MEP still suitable for MEP projects?', 'Where AutoCAD MEP Still Fits on MEP Projects'],
      ];
      for (const [q, h] of pairs) {
        const i = html.indexOf(`${q}</h3>`);
        if (i >= 0 && html.indexOf(`${q}</h3>`, i + 1) > i) { html = html.slice(0, i) + h + html.slice(i + q.length); log('Duplicate heading renamed', path, 'bodyHtml', q, h); }
      }
    }

    const gh = L.removeGenericHeadings(html);
    gh.log.forEach((x) => log('Generic heading removed', path, 'bodyHtml', x.before, x.after));
    html = gh.html;

    const qh = L.questionizeHeadings(html);
    qh.log.forEach((x) => log('Heading → question', path, 'bodyHtml', x.before, x.after));
    html = qh.html;

    const sp = L.splitLongParagraphs(html, { max: 110, firstMax: 70 });
    if (sp.splits) { log('Long paragraphs split', path, 'bodyHtml', `${sp.splits} split(s)`, 'paragraphs ≤ 110 words, opening ≤ 70'); html = sp.html; }

    const al = L.addMissingAlt(html, p.title);
    if (al.count) { log('Image alt text added', path, 'bodyHtml', `${al.count} image(s) without alt`, p.title); html = al.html; }

    const ln = addStaticLinks(html, matchers, { cap: 5 });
    ln.added.forEach((a) => log('Static course link added', path, 'bodyHtml', a.anchor, `/courses/${a.slug}`));
    html = ln.html;

    if (html !== (p.bodyHtml || '')) data.bodyHtml = html;

    if (p.metaDescription && p.metaDescription.length > 170) {
      const md = L.trimMeta(p.metaDescription);
      log('Meta description trimmed', path, 'metaDescription', p.metaDescription, md);
      data.metaDescription = md;
    }
    const cur = p.metaTitle || p.title;
    const st = shortenTitle(cur);
    if (st !== cur) { log('Title shortened', path, 'metaTitle', cur, st); data.metaTitle = st; }

    if (Object.keys(data).length) updates.push(() => prisma.blogPost.update({ where: { id: p.id }, data }));
  }

  // ---------------------------------------------------------------- pages
  for (const [slug, spec] of Object.entries(PAGES)) {
    const page = await prisma.page.findUnique({ where: { slug } });
    if (!page) continue;
    const data = {};
    if (spec.metaTitle && spec.metaTitle !== page.metaTitle) { log('Page title', `/${slug === 'home' ? '' : slug}`, 'metaTitle', page.metaTitle, spec.metaTitle); data.metaTitle = spec.metaTitle; }
    if (spec.metaDescription && spec.metaDescription !== page.metaDescription) { log('Page meta description', `/${slug === 'home' ? '' : slug}`, 'metaDescription', page.metaDescription, spec.metaDescription); data.metaDescription = spec.metaDescription; }
    if (spec.sections) {
      const next = spec.sections(page.sections || {});
      if (JSON.stringify(next) !== JSON.stringify(page.sections)) {
        log('Page opening text', `/${slug === 'home' ? '' : slug}`, 'sections.hero', page.sections?.hero?.subtitle, next.hero?.subtitle);
        data.sections = next;
      }
    }
    if (Object.keys(data).length) updates.push(() => prisma.page.update({ where: { id: page.id }, data }));
  }

  const summary = changes.reduce((m, c) => ({ ...m, [c.kind]: (m[c.kind] || 0) + 1 }), {});
  fs.writeFileSync(OUT, JSON.stringify({ generatedAt: new Date().toISOString(), dryRun: DRY, summary, changes }, null, 1));
  console.log(DRY ? 'DRY RUN — nothing written' : `Applying ${updates.length} record updates…`);
  console.log(summary);
  if (!DRY) {
    for (let i = 0; i < updates.length; i += 25) await prisma.$transaction(updates.slice(i, i + 25).map((f) => f()));
    const st = await Promise.all(['courses', 'blog-posts', 'pages', 'mega-menu'].map(async (t) => `${t}:${await revalidateTag(t)}`));
    console.log('Done; cache tags revalidated:', st.join(' '));
  }
}

if (require.main === module) {
  main().catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => prisma.$disconnect());
}
