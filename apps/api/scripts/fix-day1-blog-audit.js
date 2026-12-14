/**
 * Data fixes from the Day 1 blog audit (15 Dec 2026):
 *  - post titles stored with an encoded apostrophe ("Dubai&#x27;s") get the plain character,
 *  - the older "Overhyped BIM Shift" post points readers to the new AI/BIM-modelers article,
 *  - the 377 KB Windows Server featured image is re-encoded at 1400 px (new file name, so caches refresh).
 *
 *   node scripts/fix-day1-blog-audit.js            # dry run
 *   node scripts/fix-day1-blog-audit.js --apply
 * Safe to re-run.
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { prisma } = require('@orbit/db');
const { revalidateTag } = require('../src/lib/revalidate');
const { submitIndexNow } = require('../src/lib/indexnow');

const APPLY = process.argv.includes('--apply');
const UPLOAD_DIR = path.resolve(process.cwd(), process.env.UPLOAD_DIR || './uploads');
const log = (...a) => console.log(APPLY ? '' : '[dry]', ...a);
const ENT = { '&#x27;': "'", '&#39;': "'", '&#8217;': '’', '&#8216;': '‘', '&#8220;': '“', '&#8221;': '”', '&#8211;': '–', '&#8212;': '—', '&quot;': '"' };
const decodeTitle = (s) => s.replace(/&#x27;|&#39;|&#82(?:1[1267]|2[01]);|&quot;/g, (m) => ENT[m]);

(async () => {
  const touched = new Set();

  for (const p of await prisma.blogPost.findMany({ select: { id: true, slug: true, section: true, title: true } })) {
    const title = decodeTitle(p.title);
    if (title !== p.title) {
      log('title', p.slug, ':', title);
      touched.add(p.section ? `/${p.section}/${p.slug}` : `/blog/${p.slug}`);
      if (APPLY) await prisma.blogPost.update({ where: { id: p.id }, data: { title } });
    }
  }

  const SRC = 'the-overhyped-bim-shift-why-traditional-draftsmen-are-losing-ground-in-uaes-2025-construction-boom';
  const TARGET = 'will-ai-replace-bim-modelers-cad-draftsmen-dubai';
  const src = await prisma.blogPost.findUnique({ where: { slug: SRC } });
  const target = await prisma.blogPost.findUnique({ where: { slug: TARGET } });
  if (src?.isPublished && target?.isPublished && !src.bodyHtml.includes(`/blog/${TARGET}"`)) {
    log('read next', SRC, '->', TARGET);
    touched.add(`/${src.section}/${SRC}`);
    if (APPLY) {
      const t = decodeTitle(target.title).replace(/&/g, '&amp;').replace(/</g, '&lt;');
      await prisma.blogPost.update({ where: { id: src.id }, data: { bodyHtml: `${src.bodyHtml}\n<p><strong>Read next:</strong> <a href="/blog/${TARGET}">${t}</a></p>` } });
    }
  }

  const media = await prisma.media.findFirst({ where: { url: { endsWith: '/blog-windows-server-2016-end-of-support-uae.webp' } } });
  if (media) {
    const oldFile = path.join(UPLOAD_DIR, path.basename(media.url));
    const newName = 'blog-windows-server-2016-end-of-support-uae-v2.webp';
    // 1400 px still covers the 900 px article column at 1.5x; a busy photo needs the smaller size.
    const { data: buf, info } = await sharp(oldFile).resize({ width: 1400 }).webp({ quality: 65, effort: 6 }).toBuffer({ resolveWithObject: true });
    log('image', `${fs.statSync(oldFile).size} -> ${buf.length} bytes`, newName);
    touched.add('/blog/windows-server-2016-end-of-support-uae');
    if (APPLY) {
      fs.writeFileSync(path.join(UPLOAD_DIR, newName), buf);
      await prisma.media.update({ where: { id: media.id }, data: { url: media.url.replace(path.basename(media.url), newName), width: info.width, height: info.height } });
    }
  }

  console.log(`${touched.size} pages affected`);
  if (APPLY && touched.size) {
    await revalidateTag('blog-posts');
    console.log('IndexNow', await submitIndexNow([...touched]));
  }
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
