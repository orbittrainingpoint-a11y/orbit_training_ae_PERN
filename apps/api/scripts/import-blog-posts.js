/**
 * Publishes ready-made blog posts (a posts.json built from the writers' HTML files) with their
 * featured images, and retires the old posts each one replaces.
 *
 * Per post: copies the image into the uploads folder, creates its Media row, creates or updates
 * the BlogPost (main /blog, published), and for each old URL in `redirectFrom` unpublishes that
 * post, adds a 301, points existing redirects at the new URL and rewrites internal links to it.
 *
 *   node scripts/import-blog-posts.js <posts.json> <images dir>            # dry run
 *   node scripts/import-blog-posts.js <posts.json> <images dir> --apply
 *   node scripts/import-blog-posts.js <posts.json> <images dir> --schedule=2026-12-20 [--per-day=3] [--time=09:00] --apply
 * Safe to re-run: existing posts keep their publish date, nothing is duplicated.
 *
 * --schedule imports the posts as drafts dated <per-day> a day from that date, at <time>
 * Dubai time, in file order; scripts/publish-scheduled-posts.js (cron) publishes each one
 * when its date comes. Scheduled posts may not retire old ones (that would redirect live
 * URLs to a draft), and nothing is sent to IndexNow until publication.
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { prisma } = require('@orbit/db');
const { revalidateTag } = require('../src/lib/revalidate');
const { submitIndexNow } = require('../src/lib/indexnow');

const [postsFile, imagesDir] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const APPLY = process.argv.includes('--apply');
const UPLOAD_DIR = path.resolve(process.cwd(), process.env.UPLOAD_DIR || './uploads');
const PUBLIC_BASE = process.env.PUBLIC_UPLOAD_BASE_URL || 'http://localhost:4000/uploads';
const log = (...a) => console.log(APPLY ? '' : '[dry]', ...a);
const opt = (name) => (process.argv.find((a) => a.startsWith(`--${name}=`)) || '').split('=')[1];
const SCHEDULE = opt('schedule');
const PER_DAY = Number(opt('per-day') || 3);
const TIME = opt('time') || '09:00';
// Dubai is UTC+4 all year. Within a day the first file gets the latest minute, so a day's
// posts list in file order on /blog.
const scheduledAt = (i) => {
  const day = Math.floor(i / PER_DAY);
  const at = new Date(`${SCHEDULE}T${TIME}:00+04:00`);
  at.setUTCDate(at.getUTCDate() + day);
  at.setUTCMinutes(at.getUTCMinutes() + (PER_DAY - 1 - (i % PER_DAY)));
  return at;
};

const postPath = (p) => (p.section ? `/${p.section}/${p.slug}` : `/blog/${p.slug}`);
// Titles and alt texts are plain text: the writers' HTML encodes apostrophes and ampersands.
const plain = (t) => t.replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&');
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

async function main() {
  if (!postsFile || !imagesDir) throw new Error('usage: import-blog-posts.js <posts.json> <images dir> [--apply]');
  const posts = JSON.parse(fs.readFileSync(postsFile, 'utf8'));
  const now = Date.now();
  if (SCHEDULE) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(SCHEDULE) || !/^\d{2}:\d{2}$/.test(TIME) || !(PER_DAY >= 1)) throw new Error('bad --schedule/--time/--per-day');
    if (scheduledAt(0) <= new Date()) throw new Error(`--schedule ${SCHEDULE} ${TIME} is not in the future`);
    const retiring = posts.filter((p) => (p.redirectFrom || []).length);
    if (retiring.length) throw new Error(`scheduled posts cannot retire old posts: ${retiring.map((p) => p.slug).join(', ')}`);
  }
  const moved = {}; // old path -> new path

  // A redirect from a new post's own URL would hide it.
  const blocking = await prisma.redirect.findMany({ where: { fromPath: { in: posts.map((p) => `/blog/${p.slug}`) } } });
  if (blocking.length) throw new Error(`redirects already cover: ${blocking.map((r) => r.fromPath).join(', ')}`);

  for (const [i, p] of posts.entries()) {
    const newPath = `/blog/${p.slug}`;
    // ---- Image -------------------------------------------------------------------------------
    const src = path.join(imagesDir, p.image.file);
    if (!fs.existsSync(src)) throw new Error(`missing image ${src}`);
    const fileName = `blog-${p.slug}.webp`;
    const url = `${PUBLIC_BASE}/${fileName}`;
    let media = await prisma.media.findFirst({ where: { url } });
    if (!media) {
      log('media +', fileName);
      if (APPLY) {
        fs.copyFileSync(src, path.join(UPLOAD_DIR, fileName));
        media = await prisma.media.create({ data: { url, altText: plain(p.image.alt), width: p.image.width, height: p.image.height } });
      }
    }

    // ---- Post --------------------------------------------------------------------------------
    const existing = await prisma.blogPost.findUnique({ where: { slug: p.slug } });
    const data = {
      title: plain(p.title),
      excerpt: p.excerpt,
      bodyHtml: p.bodyHtml,
      metaTitle: p.metaTitle,
      metaDescription: p.metaDescription,
      metaKeywords: p.metaKeywords,
      author: p.author,
      section: null,
      isPublished: true,
      featuredImageId: media?.id ?? null,
      ogImageId: media?.id ?? null,
    };
    // A scheduled post stays a draft until its date; one that is already live stays live.
    if (SCHEDULE && !existing?.isPublished) Object.assign(data, { isPublished: false, publishedAt: scheduledAt(i) });
    log(existing ? 'post ~' : 'post +', newPath, `(${p.author})`, SCHEDULE && !data.isPublished ? `draft, publishes ${data.publishedAt.toISOString()}` : '');
    if (APPLY) {
      if (existing) await prisma.blogPost.update({ where: { id: existing.id }, data });
      // Today, a minute apart, so the batch lists in file order (first file newest).
      else await prisma.blogPost.create({ data: { publishedAt: new Date(now - i * 60000), ...data, slug: p.slug } });
    }
    for (const from of p.redirectFrom || []) moved[from] = newPath;
  }

  // ---- Retire the posts they replace ----------------------------------------------------------
  const all = await prisma.blogPost.findMany({ select: { id: true, slug: true, section: true, isPublished: true } });
  for (const [from, to] of Object.entries(moved)) {
    const old = all.find((p) => postPath(p) === from);
    if (!old) log('!! no post at', from);
    else if (old.isPublished) {
      log('unpublish', from);
      if (APPLY) await prisma.blogPost.update({ where: { id: old.id }, data: { isPublished: false } });
    }
    const r = await prisma.redirect.findUnique({ where: { fromPath: from } });
    if (!r || r.toPath !== to || r.statusCode !== 301) {
      log('redirect', from, '->', to);
      if (APPLY) await prisma.redirect.upsert({ where: { fromPath: from }, create: { fromPath: from, toPath: to, statusCode: 301 }, update: { toPath: to, statusCode: 301 } });
    }
  }
  // Redirects that ended at a retired post now go straight to its replacement (one hop).
  const chained = await prisma.redirect.findMany({ where: { toPath: { in: Object.keys(moved) } } });
  for (const r of chained) {
    log('retarget', r.fromPath, ':', r.toPath, '->', moved[r.toPath]);
    if (APPLY) await prisma.redirect.update({ where: { id: r.id }, data: { toPath: moved[r.toPath] } });
  }

  // ---- Internal links to the retired URLs ----------------------------------------------------
  const linkRe = Object.keys(moved).length
    ? new RegExp(`href="(?:https://orbittraining\\.ae)?(${Object.keys(moved).map(escapeRe).join('|')})/?(#[^"]*)?"`, 'g')
    : null;
  const fix = (s) => (s && linkRe ? s.replace(linkRe, (m, p1, hash) => `href="${moved[p1]}${hash || ''}"`) : s);
  let linkFixes = 0;
  if (linkRe) {
    for (const p of await prisma.blogPost.findMany({ where: { isPublished: true }, select: { id: true, slug: true, bodyHtml: true } })) {
      const after = fix(p.bodyHtml);
      if (after !== p.bodyHtml) {
        linkFixes += 1;
        log('links in post', p.slug);
        if (APPLY) await prisma.blogPost.update({ where: { id: p.id }, data: { bodyHtml: after } });
      }
    }
    const textFields = ['heroDescription', 'mobileDescription', 'webDescription', 'fullDescription1', 'fullDescription2'];
    for (const c of await prisma.course.findMany()) {
      const data = {};
      for (const f of textFields) if (typeof c[f] === 'string' && fix(c[f]) !== c[f]) data[f] = fix(c[f]);
      if (Object.keys(data).length) {
        linkFixes += 1;
        log('links in course', c.slug, Object.keys(data));
        if (APPLY) await prisma.course.update({ where: { id: c.id }, data });
      }
    }
    for (const q of await prisma.courseFaq.findMany()) {
      if (fix(q.answer) !== q.answer) {
        linkFixes += 1;
        log('links in faq', q.id);
        if (APPLY) await prisma.courseFaq.update({ where: { id: q.id }, data: { answer: fix(q.answer) } });
      }
    }
  }

  console.log(`\n${posts.length} posts, ${Object.keys(moved).length} retired URLs, ${chained.length} redirects retargeted, ${linkFixes} records with links fixed`);
  if (APPLY && SCHEDULE) console.log('scheduled as drafts; publish-scheduled-posts.js publishes them on their dates');
  else if (APPLY) {
    for (const tag of ['blog-posts', 'redirects', 'courses']) await revalidateTag(tag);
    const status = await submitIndexNow([...posts.map((p) => `/blog/${p.slug}`), ...Object.keys(moved), '/blog']);
    console.log('revalidated; IndexNow status', status);
  }
}

main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
