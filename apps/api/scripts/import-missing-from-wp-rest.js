/* eslint-disable no-console */
/**
 * Imports courses and blog posts that exist on the OLD WordPress site but not in our DB
 * (content published after the SQL export the original migration ran on).
 *
 * Source: the old site's REST API + rendered pages, reached by IP (DNS already points at
 * the new server), e.g.  WP_ORIGIN_IP=91.108.106.59 node scripts/import-missing-from-wp-rest.js [--dry-run]
 *
 * Only ADDS records whose slug is missing — never updates existing courses/posts (those have
 * been hand-edited since migration). Mapping mirrors migrate-from-wp.js:
 *  - courses: ACF fields via REST; FAQs from the page's FAQPage JSON-LD (the FAQ field group
 *    isn't exposed over REST); curriculum autocad_course_content1-15; trainer; category;
 *    featured image -> ogImage; related courses via the same keyword clusters.
 *  - posts: title/date/featured image/ACF SEO via REST; article body from the single-post
 *    template's text-editor widget (the ACF body field isn't exposed over REST);
 *    adds a /<slug> -> /blog/<slug> 301 like the other migrated posts.
 */
require('dotenv').config();
const https = require('https');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const sharp = require('sharp');
const { prisma } = require('@orbit/db');
const { revalidateTag, revalidatePath } = require('../src/lib/revalidate');

const HOST = 'orbittraining.ae';
const ORIGIN_IP = process.env.WP_ORIGIN_IP;
const DRY = process.argv.includes('--dry-run');
const MEDIA_OUT_DIR = path.resolve(process.cwd(), process.env.UPLOAD_DIR || './uploads');
const PUBLIC_BASE = process.env.PUBLIC_UPLOAD_BASE_URL;
const BODY_WIDGET_ID = '2ea7218'; // single-post template's article body widget

if (!ORIGIN_IP) throw new Error('Set WP_ORIGIN_IP to the old WordPress server IP');
if (!PUBLIC_BASE) throw new Error('PUBLIC_UPLOAD_BASE_URL must be set');

// ---------- HTTP (pinned to the old server's IP, real Host/SNI) ----------
function request(urlStr, { binary = false, hops = 0 } = {}) {
  return new Promise((resolve, reject) => {
    const u = new URL(urlStr, `https://${HOST}`);
    const pinned = u.hostname === HOST || u.hostname === `www.${HOST}`;
    const req = https.request({
      host: pinned ? ORIGIN_IP : u.hostname,
      servername: u.hostname,
      path: u.pathname + u.search,
      headers: { Host: u.hostname, 'User-Agent': 'Mozilla/5.0 (orbit-migration)', Accept: '*/*' },
      timeout: 60000,
    }, (res) => {
      if ([301, 302, 307, 308].includes(res.statusCode) && res.headers.location && hops < 5) {
        res.resume();
        resolve(request(new URL(res.headers.location, u).toString(), { binary, hops: hops + 1 }));
        return;
      }
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        const buf = Buffer.concat(chunks);
        if (res.statusCode >= 400) return reject(new Error(`${res.statusCode} for ${urlStr}`));
        resolve({ headers: res.headers, body: binary ? buf : buf.toString('utf8') });
      });
    });
    req.on('timeout', () => req.destroy(new Error(`timeout ${urlStr}`)));
    req.on('error', reject);
    req.end();
  });
}
const getJson = async (p) => JSON.parse((await request(p)).body);

async function getAll(restPath) {
  const out = [];
  for (let page = 1; page < 50; page += 1) {
    const { body, headers } = await request(`/wp-json/wp/v2/${restPath}${restPath.includes('?') ? '&' : '?'}per_page=100&page=${page}`);
    out.push(...JSON.parse(body));
    if (page >= Number(headers['x-wp-totalpages'] || 1)) break;
  }
  return out;
}

// ---------- helpers ----------
const ENT = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#039;': "'", '&#39;': "'", '&#8211;': '–', '&#8212;': '—', '&#8216;': '‘', '&#8217;': '’', '&#8220;': '“', '&#8221;': '”', '&#8230;': '…', '&nbsp;': ' ' };
const decode = (s) => String(s || '').replace(/&#?[a-z0-9]+;/gi, (e) => ENT[e] ?? (e.startsWith('&#') ? String.fromCodePoint(parseInt(e.slice(2), 10) || 32) : e));
const slugify = (v) => String(v).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const nn = (v) => (v === undefined || v === null || v === '' || v === false ? null : v);

const mediaCache = new Map(); // source URL -> { id, url }
async function importImage(srcUrl, altText) {
  if (!srcUrl) return null;
  if (mediaCache.has(srcUrl)) return mediaCache.get(srcUrl);
  try {
    const { body } = await request(srcUrl, { binary: true });
    const filename = `${crypto.randomUUID()}.webp`;
    const image = sharp(body).rotate();
    const meta = await image.metadata();
    if (!DRY) await image.webp({ quality: 85 }).toFile(path.join(MEDIA_OUT_DIR, filename));
    const url = `${PUBLIC_BASE}/${filename}`;
    const media = DRY ? { id: 'dry', url } : await prisma.media.create({
      data: { url, width: meta.width || null, height: meta.height || null, altText: altText || null },
    });
    const result = { id: media.id, url };
    mediaCache.set(srcUrl, result);
    return result;
  } catch (err) {
    console.warn(`    ! image failed ${srcUrl}: ${err.message}`);
    return null;
  }
}

async function importFeatured(mediaId) {
  if (!mediaId) return null;
  try {
    const m = await getJson(`/wp-json/wp/v2/media/${mediaId}?_fields=source_url,alt_text`);
    return (await importImage(m.source_url, decode(m.alt_text)))?.id || null;
  } catch (err) {
    console.warn(`    ! featured media ${mediaId}: ${err.message}`);
    return null;
  }
}

// Rewrite old-site upload URLs in HTML to our migrated copies; drop srcset/sizes (they list
// old-site variants we don't copy).
async function rewriteHtml(html) {
  if (!html) return html;
  let out = html.replace(/\s(srcset|sizes|data-srcset|data-sizes)="[^"]*"/gi, '');
  const re = /https?:\/\/(?:www\.)?orbittraining\.ae\/(?:wp-content\/uploads|storage)\/[^"'\s)]+/gi;
  for (const src of [...new Set(out.match(re) || [])]) {
    const img = await importImage(src.replace(/&amp;/g, '&'));
    if (img) out = out.split(src).join(img.url);
  }
  return out;
}

// Inner HTML of the element with data-id="<id>" (balanced <div> matching).
function extractWidget(html, id) {
  const marker = html.indexOf(`data-id="${id}"`);
  if (marker === -1) return null;
  const start = html.lastIndexOf('<div', marker);
  const openEnd = html.indexOf('>', marker) + 1;
  const re = /<div\b|<\/div>/gi;
  re.lastIndex = openEnd;
  let depth = 1;
  let m;
  while ((m = re.exec(html))) {
    depth += m[0].toLowerCase() === '</div>' ? -1 : 1;
    if (depth === 0) {
      let inner = html.slice(openEnd, m.index).trim();
      const wrap = inner.match(/^<div class="elementor-widget-container">([\s\S]*)<\/div>$/);
      if (wrap) inner = wrap[1].trim();
      return start >= 0 ? inner : null;
    }
  }
  return null;
}

function extractFaqs(html) {
  const faqs = [];
  const seen = new Set();
  for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    let data;
    try { data = JSON.parse(m[1]); } catch { continue; }
    const nodes = [].concat(data['@graph'] || data);
    for (const node of nodes) {
      if (node?.['@type'] !== 'FAQPage') continue;
      for (const q of [].concat(node.mainEntity || [])) {
        const question = decode(q?.name).trim();
        const answer = decode(q?.acceptedAnswer?.text).trim();
        if (!question || !answer || seen.has(question.toLowerCase())) continue;
        seen.add(question.toLowerCase());
        faqs.push({ position: faqs.length, question, answer });
      }
    }
  }
  return faqs;
}

// Same keyword clusters as migrate-from-wp.js (ported from orbit-related-courses.php).
const COURSE_CLUSTERS = {
  academic_test_prep: ['ged', 'igcse'],
  marketing: ['marketing', 'seo', 'search engine optimization', 'social media', 'e-commerce', 'smo'],
  webdev: ['python', 'javascript', 'node.js', 'react', 'vue', 'php', 'laravel', 'mern', 'frontend', 'web development', 'wordpress', 'webflow', 'framer', 'c++', 'vibe coding', 'ai web development', 'django', 'flask'],
  creative: ['adobe', 'illustrator', 'indesign', 'photoshop', 'premiere', 'after effects', 'canva', 'coreldraw', 'figma', 'sketch ui', 'graphic design', 'video editing', 'camtasia', 'ui & ux', 'ui ux', 'interior design'],
  '3d_viz': ['3ds max', 'blender', 'enscape', 'lumion', 'vray', 'v-ray', 'rhino', 'grasshopper', '3d printing', 'game development', 'twinmotion', 'maya'],
  cad_mech: ['autocad', 'inventor', 'solidworks', 'catia', 'creo', 'fusion 360', 'allplan', 'vectorworks', 'microstation', 'vault'],
  bim_arch: ['revit', 'bim', 'navisworks', 'archicad', 'dynamo', 'tekla', 'sketchup', 'iso 19650', 'forma', 'construction cloud'],
  structural: ['staad', 'etabs', 'sap2000', 'safe structure', 'civil 3d', 'quantity surveying', 'quantity estimation', 'cost x', 'planswift', 'primavera', 'robot structural', 'bridge'],
  infra: ['openroads', 'openflows', 'infraworks', 'vehicle tracking', 'civil 3d', 'bridge'],
  gis_energy: ['arcgis', 'gis', 'qgis', 'solar', 'pvsyst', 'dialux'],
  it_network: ['ccna', 'ccnp', 'cisco', 'fortinet', 'windows server', 'linux server', 'aws server', 'azure server', 'oracle', 'networking', 'cctv', 'comptia', 'vps'],
  ai_data: ['ai llm', 'ai prompt', 'chat gpt', 'chatgpt', 'data analyst', 'power bi'],
  business_sw: ['accounting', 'excel', 'microsoft office', 'microsoft project', 'microsoft dynamics', 'odoo', 'quickbooks', 'tally', 'swift', 'banking'],
};
const clustersOf = (t) => Object.entries(COURSE_CLUSTERS).filter(([, kws]) => kws.some((k) => String(t).toLowerCase().includes(k))).map(([c]) => c);
const stableHash = (s) => [...s].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 0);

function courseMode(modes) {
  const m = (modes || []).map((x) => String(x).toLowerCase());
  const onsite = m.some((x) => x.includes('site') || x.includes('person') || x.includes('class'));
  const online = m.some((x) => x.includes('online'));
  if (onsite && !online) return 'IN_PERSON';
  if (online && !onsite) return 'ONLINE';
  return 'BOTH';
}

// ---------- courses ----------
async function importCourses() {
  const wpCourses = await getAll('courses?status=publish');
  const existing = new Set((await prisma.course.findMany({ select: { slug: true } })).map((c) => c.slug));
  // Never resurrect courses that were deliberately retired/merged: anything whose old URL
  // already has a redirect (e.g. invetor-course, fortinet-firewall-course, igcse/ged).
  const redirected = new Set((await prisma.redirect.findMany({ select: { fromPath: true } }))
    .map((r) => r.fromPath.replace(/\/+$/, '')));
  const isRetired = (slug) => redirected.has(`/courses/${slug}`) || redirected.has(`/${slug}`);
  // `-ar-src` posts are empty source stubs for the Arabic subsite (out of scope, Phase 2).
  const missing = wpCourses.filter((c) => !existing.has(c.slug) && !c.slug.endsWith('-ar-src') && !isRetired(c.slug));
  const skipped = wpCourses.filter((c) => !existing.has(c.slug) && !missing.includes(c));
  console.log(`Courses: ${wpCourses.length} on WordPress, ${missing.length} missing here (skipped ${skipped.length}: Arabic stubs / retired)`);

  const wpCats = new Map();
  const created = [];
  for (const c of missing) {
    const a = c.acf || {};
    console.log(`  + course ${c.slug}`);
    const page = (await request(`/courses/${c.slug}/`)).body;

    let categoryId = null;
    const catId = (c.categories || [])[0];
    if (catId) {
      if (!wpCats.has(catId)) wpCats.set(catId, await getJson(`/wp-json/wp/v2/categories/${catId}?_fields=name,slug`));
      const wc = wpCats.get(catId);
      if (!DRY) {
        const cat = await prisma.category.upsert({
          where: { slug: slugify(wc.slug) }, update: {}, create: { name: decode(wc.name), slug: slugify(wc.slug) },
        });
        categoryId = cat.id;
      }
    }

    const curriculum = [];
    for (let i = 1; i <= 15; i += 1) {
      const t = a[`autocad_course_content${i}`];
      if (t && String(t).trim()) curriculum.push({ position: curriculum.length, text: String(t).trim() });
    }
    const faqs = extractFaqs(page);

    const data = {
      slug: c.slug,
      name: nn(a.course_name_page) || decode(c.title?.rendered),
      heroDescription: nn(a.hero_section_description_Course),
      mobileDescription: nn(a.mobile_course_description),
      webDescription: nn(a.Web_course_description),
      fullDescription1: await rewriteHtml(nn(a.Web_course_full_description1)),
      fullDescription2: await rewriteHtml(nn(a.Web_course_full_description2)),
      hours: nn(a.hours),
      modules: nn(a.modules),
      coursePrice: nn(a.course_price),
      schemaType: nn(a.schema_type) || 'Course',
      courseDurationHours: a.course_duration_hours ? Number(a.course_duration_hours) || null : null,
      courseMode: courseMode(a.course_mode),
      certificateType: nn(a.certificate_type),
      categoryId,
      metaTitle: nn(a.meta_title),
      metaDescription: nn(a.meta_description),
      metaKeywords: nn(a.meta_keywords),
      ogImageId: await importFeatured(c.featured_media),
      isPublished: true,
    };
    console.log(`      curriculum ${curriculum.length}, faqs ${faqs.length}, image ${data.ogImageId ? 'yes' : 'no'}, trainer ${a.instructor_name || '-'}`);
    if (DRY) continue;

    const course = await prisma.course.create({ data });
    if (curriculum.length) await prisma.courseCurriculumItem.createMany({ data: curriculum.map((x) => ({ ...x, courseId: course.id })) });
    if (faqs.length) await prisma.courseFaq.createMany({ data: faqs.map((x) => ({ ...x, courseId: course.id })) });

    if (a.instructor_name && String(a.instructor_name).trim()) {
      // WordPress still uses some trainers' old display names; map to the renamed profiles.
      const ALIASES = { 'shabeer s.': 'Shabeer Ismail', 'shabeer s': 'Shabeer Ismail' };
      const raw = String(a.instructor_name).trim();
      const name = ALIASES[raw.toLowerCase()] || raw;
      const trainer = (await prisma.trainer.findFirst({ where: { name } }))
        || await prisma.trainer.create({ data: { name, credentials: nn(a.instructor_credentials), certifications: nn(a.certificate_type) } });
      await prisma.courseTrainer.create({ data: { courseId: course.id, trainerId: trainer.id } });
    }
    created.push(course);
  }

  // Related courses for the new ones only (existing courses keep their curated relations).
  if (created.length) {
    const all = await prisma.course.findMany({ where: { isPublished: true }, select: { id: true, name: true, categoryId: true } });
    for (const course of created) {
      const mine = clustersOf(course.name);
      let related = all.filter((o) => o.id !== course.id && mine.length && clustersOf(o.name).some((c) => mine.includes(c)))
        .sort((x, y) => stableHash(`${course.id}:${x.id}`) - stableHash(`${course.id}:${y.id}`));
      if (!related.length && course.categoryId) related = all.filter((o) => o.id !== course.id && o.categoryId === course.categoryId);
      const ids = related.slice(0, 5).map((o) => o.id);
      if (ids.length) await prisma.relatedCourse.createMany({ data: ids.map((relatedCourseId, position) => ({ courseId: course.id, relatedCourseId, position })) });
    }
  }
  return created.length;
}

// ---------- blog posts ----------
async function importPosts() {
  const wpPosts = await getAll('posts?status=publish');
  const existing = new Set((await prisma.blogPost.findMany({ select: { slug: true } })).map((p) => p.slug));
  const missing = wpPosts.filter((p) => !existing.has(p.slug) && !p.slug.endsWith('-ar-src'));
  console.log(`Blog posts: ${wpPosts.length} on WordPress, ${missing.length} missing here`);

  let n = 0;
  const failed = [];
  for (const p of missing) {
    const a = p.acf || {};
    let body = null;
    try {
      const page = (await request(`/${p.slug}/`)).body;
      body = extractWidget(page, BODY_WIDGET_ID);
    } catch (err) {
      console.warn(`    ! page fetch ${p.slug}: ${err.message}`);
    }
    const textLen = (body || '').replace(/<[^>]+>/g, '').trim().length;
    if (textLen < 200) {
      failed.push(p.slug);
      console.warn(`  ! skipped ${p.slug}: body not found (${textLen} chars)`);
      continue;
    }
    const data = {
      slug: p.slug,
      title: decode(p.title?.rendered),
      excerpt: nn(decode(p.excerpt?.rendered).replace(/<[^>]+>/g, '').trim()),
      bodyHtml: await rewriteHtml(body),
      featuredImageId: await importFeatured(p.featured_media),
      metaTitle: nn(a.meta_title),
      metaDescription: nn(a.meta_description),
      metaKeywords: nn(a.meta_keywords),
      isPublished: true,
      publishedAt: p.date ? new Date(`${p.date}+04:00`) : null,
    };
    console.log(`  + post ${p.slug} (${textLen} chars, image ${data.featuredImageId ? 'yes' : 'no'})`);
    if (DRY) continue;
    await prisma.blogPost.create({ data });
    await prisma.redirect.upsert({
      where: { fromPath: `/${p.slug}` }, update: {}, create: { fromPath: `/${p.slug}`, toPath: `/blog/${p.slug}`, statusCode: 301 },
    });
    n += 1;
  }
  if (failed.length) console.log(`Posts skipped (no body found): ${failed.join(', ')}`);
  return n;
}

(async () => {
  if (!DRY && !fs.existsSync(MEDIA_OUT_DIR)) throw new Error(`Upload dir missing: ${MEDIA_OUT_DIR}`);
  console.log(DRY ? '*** DRY RUN — nothing will be written ***' : '*** IMPORTING ***');
  const courses = await importCourses();
  const posts = await importPosts();
  console.log(`\nDone: ${courses} courses, ${posts} posts added.`);
  if (!DRY && (courses || posts)) {
    for (const tag of ['courses', 'blog-posts', 'categories']) await revalidateTag(tag);
    for (const p of ['/sitemap.xml', '/sitemap-courses.xml', '/sitemap-posts.xml', '/courses', '/blog', '/llms.txt', '/llms-full.txt']) await revalidatePath(p);
    console.log('Revalidated site caches.');
  }
  await prisma.$disconnect();
})().catch(async (err) => { console.error(err); await prisma.$disconnect(); process.exit(1); });
