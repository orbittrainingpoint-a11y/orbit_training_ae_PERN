/* eslint-disable no-console */
/**
 * Phase 2 WordPress import: the 112 news-section posts and the 53 Arabic course pages.
 *
 *   WP_ORIGIN_IP=91.108.106.59 node scripts/import-phase2.js <phase2-data.json> [--dry-run]
 *
 * phase2-data.json is extracted from the WP database dump (post lists, ACF fields, Arabic
 * course text, thumbnails). The old site, reached by IP, supplies what the dump can't give
 * cleanly: the rendered news article body (falls back to the ACF body) and each Arabic page's
 * rendered <title>/meta description.
 *
 * Idempotent: skips posts/translations that already exist.
 *  - News keep their original URLs: /<section>/<slug> (BlogPost.section). The old /<slug>
 *    permalink 301s there, as it did on WordPress. One article exists in two sections; the
 *    second copy 301s to the first instead of duplicating it.
 *  - Arabic text goes to CourseTranslation (locale 'ar') on the matching English course,
 *    served at /ar/courses/<slug>.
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
const DATA_FILE = process.argv.slice(2).find((a) => !a.startsWith('--'));
const MEDIA_OUT_DIR = path.resolve(process.cwd(), process.env.UPLOAD_DIR || './uploads');
const PUBLIC_BASE = process.env.PUBLIC_UPLOAD_BASE_URL;
const BODY_WIDGET_ID = '2ea7218'; // single-post template's article body widget (all post types)

if (!ORIGIN_IP) throw new Error('Set WP_ORIGIN_IP to the old WordPress server IP');
if (!PUBLIC_BASE) throw new Error('PUBLIC_UPLOAD_BASE_URL must be set');
if (!DATA_FILE) throw new Error('Usage: node scripts/import-phase2.js <phase2-data.json> [--dry-run]');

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

// ---------- helpers ----------
const ENT = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#039;': "'", '&#39;': "'", '&#8211;': '–', '&#8212;': '—', '&#8216;': '‘', '&#8217;': '’', '&#8220;': '“', '&#8221;': '”', '&#8230;': '…', '&nbsp;': ' ' };
const decode = (s) => String(s || '').replace(/&#?[a-z0-9]+;/gi, (e) => ENT[e] ?? (e.startsWith('&#') ? String.fromCodePoint(parseInt(e.slice(2), 10) || 32) : e));
const nn = (v) => (v === undefined || v === null || String(v).trim() === '' ? null : v);
const textLen = (html) => String(html || '').replace(/<[^>]+>/g, '').trim().length;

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

// Rewrite old-site upload URLs in HTML to migrated copies; drop srcset/sizes (old variants).
async function rewriteHtml(html) {
  if (!html) return html;
  let out = html.replace(/\s(srcset|sizes|data-srcset|data-sizes)="[^"]*"/gi, '');
  const re = /https?:\/\/(?:www\.)?orbittraining\.ae\/wp-content\/uploads\/[^"'\s)]+/gi;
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
      return inner;
    }
  }
  return null;
}

async function upsertRedirect(fromPath, toPath) {
  if (DRY) return;
  await prisma.redirect.upsert({ where: { fromPath }, update: {}, create: { fromPath, toPath, statusCode: 301 } });
}

// ---------- news sections ----------
async function importNews(news) {
  const existing = new Set((await prisma.blogPost.findMany({ select: { slug: true } })).map((p) => p.slug));
  const seenThisRun = new Map(); // slug -> section of the copy we kept
  let added = 0;
  const fellBack = [];
  const failed = [];
  // Oldest first, so of the one article published in two sections the original is kept.
  for (const n of [...news].sort((a, b) => a.date.localeCompare(b.date))) {
    const url = `/${n.section}/${n.slug}`;
    if (seenThisRun.has(n.slug) && seenThisRun.get(n.slug) !== n.section) {
      console.log(`  = duplicate ${url} -> /${seenThisRun.get(n.slug)}/${n.slug}`);
      await upsertRedirect(url, `/${seenThisRun.get(n.slug)}/${n.slug}`);
      continue;
    }
    seenThisRun.set(n.slug, n.section);
    if (existing.has(n.slug)) continue;

    let body = null;
    try {
      body = extractWidget((await request(`${url}/`)).body, BODY_WIDGET_ID);
    } catch (err) {
      console.warn(`    ! page fetch ${url}: ${err.message}`);
    }
    // Fallbacks, in order: the ACF body field, then the classic post_content (older news posts
    // were written in the block editor; its <!-- wp:... --> comments are dropped).
    if (textLen(body) < 200 && textLen(n.bodyFallback) >= 200) {
      body = n.bodyFallback;
      fellBack.push(url);
    } else if (textLen(body) < 200 && textLen(n.postContent) >= 200) {
      body = n.postContent.replace(/<!--\s*\/?wp:[\s\S]*?-->/g, '').replace(/\n{3,}/g, '\n\n').trim();
      fellBack.push(url);
    }
    if (textLen(body) < 200) {
      failed.push(url);
      console.warn(`  ! skipped ${url}: no body (${textLen(body)} chars)`);
      continue;
    }

    const title = decode(n.title);
    const data = {
      slug: n.slug,
      section: n.section,
      title,
      excerpt: nn(decode(n.excerpt || '').replace(/<[^>]+>/g, '').trim()),
      bodyHtml: await rewriteHtml(body),
      featuredImageId: (await importImage(n.thumbnail, title))?.id || null,
      metaTitle: nn(n.metaTitle),
      metaDescription: nn(n.metaDescription),
      metaKeywords: nn(n.metaKeywords),
      isPublished: true,
      publishedAt: n.date ? new Date(`${n.date.replace(' ', 'T')}+04:00`) : null,
    };
    console.log(`  + ${url} (${textLen(body)} chars, image ${data.featuredImageId ? 'yes' : 'no'})`);
    if (!DRY) {
      if (data.featuredImageId === 'dry') data.featuredImageId = null;
      await prisma.blogPost.create({ data });
      await upsertRedirect(`/${n.slug}`, url);
    }
    added += 1;
  }
  if (fellBack.length) console.log(`News using a stored body (rendered body not found): ${fellBack.join(' ')}`);
  if (failed.length) console.log(`News skipped: ${failed.join(' ')}`);
  return added;
}

// ---------- Arabic course pages ----------
async function importArabic(arabic) {
  let added = 0;
  const failed = [];
  for (const a of arabic) {
    const course = await prisma.course.findUnique({ where: { slug: a.slug }, select: { id: true } });
    if (!course) { failed.push(`${a.slug} (no English course)`); continue; }
    const exists = await prisma.courseTranslation.findUnique({ where: { courseId_locale: { courseId: course.id, locale: 'ar' } } });
    if (exists) continue;

    let metaTitle = null;
    let metaDescription = null;
    try {
      const page = (await request(`/ar/courses/${a.slug}/`)).body;
      metaTitle = nn(decode((page.match(/<title>([^<]*)<\/title>/) || [])[1] || '').trim());
      metaDescription = nn(decode((page.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '').trim());
    } catch (err) {
      console.warn(`    ! page fetch /ar/courses/${a.slug}/: ${err.message}`);
    }

    const data = {
      courseId: course.id,
      locale: 'ar',
      name: decode(a.title).trim(),
      heroDescription: nn(a.heroDescription),
      mobileDescription: nn(a.mobileDescription),
      webDescription: nn(a.webDescription),
      fullDescription1: await rewriteHtml(nn(a.fullDescription1)),
      fullDescription2: await rewriteHtml(nn(a.fullDescription2)),
      hours: nn(a.hours),
      modules: nn(a.modules),
      certificateType: nn(a.certificateType),
      instructorName: nn(a.instructorName),
      instructorCredentials: nn(a.instructorCredentials),
      curriculum: a.curriculum,
      faqs: a.faqs,
      metaTitle: metaTitle || nn(a.metaTitle),
      metaDescription: metaDescription || nn(a.metaDescription),
      metaKeywords: nn(a.metaKeywords),
      isPublished: true,
    };
    console.log(`  + /ar/courses/${a.slug} (${data.curriculum.length} curriculum, ${data.faqs.length} faqs, title ${metaTitle ? 'yes' : 'no'}, desc ${metaDescription ? 'yes' : 'no'})`);
    if (!DRY) await prisma.courseTranslation.create({ data });
    added += 1;
  }
  if (failed.length) console.log(`Arabic skipped: ${failed.join(', ')}`);
  return added;
}

(async () => {
  if (!DRY && !fs.existsSync(MEDIA_OUT_DIR)) throw new Error(`Upload dir missing: ${MEDIA_OUT_DIR}`);
  const { news, arabic } = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  console.log(DRY ? '*** DRY RUN — nothing will be written ***' : '*** IMPORTING ***');
  console.log(`News: ${news.length} in data file`);
  const newsAdded = await importNews(news);
  console.log(`Arabic courses: ${arabic.length} in data file`);
  const arAdded = await importArabic(arabic);
  console.log(`\nDone: ${newsAdded} news posts, ${arAdded} Arabic course pages added.`);
  if (!DRY && (newsAdded || arAdded)) {
    for (const tag of ['courses', 'blog-posts']) await revalidateTag(tag);
    for (const p of ['/sitemap.xml', '/sitemap-posts.xml', '/sitemap-courses.xml', '/sitemap-courses-ar.xml', '/blog']) await revalidatePath(p);
    console.log('Revalidated site caches.');
  }
  await prisma.$disconnect();
})().catch(async (err) => { console.error(err); await prisma.$disconnect(); process.exit(1); });
