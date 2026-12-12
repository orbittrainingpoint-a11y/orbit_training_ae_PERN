/**
 * SEO content fixes, round 6: Arabic course pages.
 *
 *   node scripts/seo-content-fixes-6.js --dry-run [--out=changes.json]   # show changes only
 *   node scripts/seo-content-fixes-6.js [--out=changes.json]             # apply
 *
 * 1. Arabic keyword targeting (all Arabic course translations): name (the page H1), metaTitle and
 *    metaKeywords from data/ar-keywords.json — { slug: [name, metaTitle, metaKeywords] }.
 * 2. Translation depth (top courses): data/ar-full/<slug>.html is the Arabic translation of the
 *    English "Complete Guide" part of the course page. It is appended to the Arabic
 *    fullDescription2, once (skipped when its first H2 is already there).
 * 3. data/ar-full/<slug>.faqs.json — [{ question, answer }] — are appended to the Arabic FAQs,
 *    skipping questions already present.
 *
 * Course links in the appended HTML point to the Arabic page when the target course has an
 * Arabic translation, otherwise they keep the English URL and get hreflang="en". Other internal
 * links (trainer pages) are English-only and get hreflang="en" too.
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { prisma } = require('@orbit/db');
const { revalidateTag } = require('../src/lib/revalidate');

const DRY = process.argv.includes('--dry-run');
const OUT = (process.argv.find((a) => a.startsWith('--out=')) || '').slice(6);
const DATA = path.join(__dirname, 'data');
const KEYWORDS = JSON.parse(fs.readFileSync(path.join(DATA, 'ar-keywords.json'), 'utf8'));
const FULL_DIR = path.join(DATA, 'ar-full');

const plainText = (s) => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').trim();
const headingsOf = (html) => [...(html || '').matchAll(/<h[23][^>]*>([\s\S]*?)<\/h[23]>/gi)].map((m) => plainText(m[1]));

function localiseLinks(html, arSlugs) {
  return html.replace(/<a\s+([^>]*?)href="([^"]+)"([^>]*)>/gi, (whole, pre, href, post) => {
    const m = href.match(/^(?:https?:\/\/(?:www\.)?orbittraining\.ae)?\/courses\/([a-z0-9-]+)\/?$/i);
    if (m && arSlugs.has(m[1])) return `<a ${pre}href="/ar/courses/${m[1]}"${post}>`;
    const internal = /^(\/|https?:\/\/(www\.)?orbittraining\.ae)/i.test(href);
    if (internal && !/hreflang=/i.test(pre + post)) return `<a ${pre}href="${href}" hreflang="en"${post}>`;
    return whole;
  });
}

async function main() {
  const translations = await prisma.courseTranslation.findMany({
    where: { locale: 'ar' },
    select: { id: true, name: true, metaTitle: true, metaKeywords: true, fullDescription1: true, fullDescription2: true, faqs: true, course: { select: { slug: true } } },
  });
  const arSlugs = new Set(translations.map((t) => t.course.slug));
  const changes = [];
  const ops = [];
  const warnings = [];

  for (const t of translations) {
    const slug = t.course.slug;
    const data = {};
    const record = `ar/${slug}`;

    const kw = KEYWORDS[slug];
    if (kw) {
      const [name, metaTitle, metaKeywords] = kw;
      for (const [field, value] of [['name', name], ['metaTitle', metaTitle], ['metaKeywords', metaKeywords]]) {
        if (value && t[field] !== value) {
          data[field] = value;
          changes.push({ kind: 'course-translation', record, field, before: t[field] || '', after: value });
        }
      }
    }

    const htmlFile = path.join(FULL_DIR, `${slug}.html`);
    if (fs.existsSync(htmlFile)) {
      const guide = localiseLinks(fs.readFileSync(htmlFile, 'utf8').trim(), arSlugs);
      const firstH2 = headingsOf(guide)[0];
      const current = t.fullDescription2 || '';
      if (firstH2 && !headingsOf(current).includes(firstH2)) {
        const existing = new Set([...headingsOf(t.fullDescription1), ...headingsOf(current)]);
        const clash = headingsOf(guide).filter((h) => existing.has(h));
        if (clash.length) warnings.push(`${slug}: headings already on the page: ${clash.join(' | ')}`);
        data.fullDescription2 = `${current.trim()}\n${guide}`;
        changes.push({
          kind: 'course-translation', record, field: 'fullDescription2',
          before: `${plainText(current).split(' ').length} words`,
          after: `${plainText(data.fullDescription2).split(' ').length} words (+ "${firstH2}")`,
        });
      }
    }

    const faqFile = path.join(FULL_DIR, `${slug}.faqs.json`);
    if (fs.existsSync(faqFile)) {
      const current = Array.isArray(t.faqs) ? t.faqs : [];
      const have = new Set(current.map((f) => plainText(f.question || '')));
      const extra = JSON.parse(fs.readFileSync(faqFile, 'utf8')).filter((f) => f.question && f.answer && !have.has(plainText(f.question)));
      if (extra.length) {
        data.faqs = [...current, ...extra.map((f) => ({ question: f.question, answer: f.answer }))];
        changes.push({ kind: 'course-translation', record, field: 'faqs', before: `${current.length} FAQs`, after: `${data.faqs.length} FAQs (+${extra.length})` });
      }
    }

    if (Object.keys(data).length) ops.push(prisma.courseTranslation.update({ where: { id: t.id }, data }));
  }

  for (const w of warnings) console.warn('WARN', w);
  const missing = Object.keys(KEYWORDS).filter((s) => !arSlugs.has(s));
  if (missing.length) console.warn('WARN no Arabic translation for:', missing.join(', '));
  console.log(`${changes.length} changes across ${ops.length} Arabic course translations`);
  for (const c of changes) console.log(`  ${c.record} ${c.field}: ${String(c.before).slice(0, 60)} -> ${String(c.after).slice(0, 90)}`);
  if (OUT) fs.writeFileSync(OUT, JSON.stringify({ changes }, null, 1));
  if (DRY || !ops.length) return;

  for (let i = 0; i < ops.length; i += 25) await prisma.$transaction(ops.slice(i, i + 25));
  console.log('Applied; revalidated courses:', await revalidateTag('courses'));
}

if (require.main === module) main().catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => prisma.$disconnect());
