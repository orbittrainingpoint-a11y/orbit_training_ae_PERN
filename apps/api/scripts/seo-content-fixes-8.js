/**
 * SEO content fixes, round 8: answer-first definitions on Arabic course pages.
 *
 *   node scripts/seo-content-fixes-8.js --dry-run [--out=changes.json]   # show changes only
 *   node scripts/seo-content-fixes-8.js [--out=changes.json]             # apply
 *
 * AI answer engines (ChatGPT, Gemini, Perplexity, AI Overviews) quote short, self-contained
 * definitions. Each Arabic course page gets a question heading and a 40-60 word definition at the
 * top of fullDescription1, from data/ar-definitions.json — { slug: [subject, definition] }.
 * Skipped when the page already opens a paragraph with an Arabic definition ("X هو/هي ...") or
 * already has the heading.
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { prisma } = require('@orbit/db');
const { revalidateTag } = require('../src/lib/revalidate');

const DRY = process.argv.includes('--dry-run');
const OUT = (process.argv.find((a) => a.startsWith('--out=')) || '').slice(6);
const DEFS = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'ar-definitions.json'), 'utf8'));

const plainText = (s) => (s || '').replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').trim();
const paragraphs = (html) => [...(html || '').matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)].map((m) => plainText(m[1]));
const AR_DEF = /^[^.،]{3,80}\s(هو|هي)\s/;

function heading(subject, definition) {
  const hu = definition.indexOf(' هو ');
  const hi = definition.indexOf(' هي ');
  const fem = hi >= 0 && (hu < 0 || hi < hu);
  return `${fem ? 'ما هي' : 'ما هو'} ${subject}؟`;
}

async function main() {
  const translations = await prisma.courseTranslation.findMany({
    where: { locale: 'ar' },
    select: { id: true, fullDescription1: true, fullDescription2: true, course: { select: { slug: true } } },
  });
  const changes = [];
  const ops = [];
  const skipped = [];

  for (const t of translations) {
    const slug = t.course.slug;
    const def = DEFS[slug];
    if (!def) { skipped.push(`${slug} (no definition)`); continue; }
    const [subject, definition] = def;
    const h2 = heading(subject, definition);
    const both = `${t.fullDescription1 || ''}\n${t.fullDescription2 || ''}`;
    if (plainText(both).includes(h2) || paragraphs(both).some((p) => AR_DEF.test(p))) {
      skipped.push(`${slug} (has a definition)`);
      continue;
    }
    const block = `<h2>${h2}</h2>\n<p>${definition}</p>\n`;
    const after = block + (t.fullDescription1 || '');
    ops.push(prisma.courseTranslation.update({ where: { id: t.id }, data: { fullDescription1: after } }));
    changes.push({ kind: 'course-translation', record: `ar/${slug}`, field: 'fullDescription1', before: '(no definition paragraph)', after: `+ "${h2}" ${definition.split(/\s+/).length}-word definition` });
  }

  console.log(`${changes.length} changes; skipped ${skipped.length}: ${skipped.join(', ')}`);
  for (const c of changes) console.log(`  ${c.record}: ${c.after}`);
  if (OUT) fs.writeFileSync(OUT, JSON.stringify({ changes }, null, 1));
  if (DRY || !ops.length) return;

  for (let i = 0; i < ops.length; i += 25) await prisma.$transaction(ops.slice(i, i + 25));
  console.log('Applied; revalidated courses:', await revalidateTag('courses'));
}

if (require.main === module) main().catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => prisma.$disconnect());
