/**
 * Put every course in the category that fits it, and give three loosely named categories
 * clear names. Mapping: data/course-categories.json — courses not listed keep their category.
 * Slugs (and so category hub URLs) do not change.
 *
 *   node scripts/recategorise-courses.js --dry-run [--out=changes.json]
 *   node scripts/recategorise-courses.js [--out=changes.json]
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { prisma } = require('@orbit/db');
const { revalidateTag } = require('../src/lib/revalidate');

const DRY = process.argv.includes('--dry-run');
const OUT = (process.argv.find((a) => a.startsWith('--out=')) || '').slice(6);
const MAP = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'course-categories.json'), 'utf8'));

async function main() {
  const categories = await prisma.category.findMany();
  const catBySlug = Object.fromEntries(categories.map((c) => [c.slug, c]));
  const target = {};
  for (const [cat, slugs] of Object.entries(MAP.courses)) {
    if (!catBySlug[cat]) throw new Error(`unknown category ${cat}`);
    for (const s of slugs) {
      if (target[s]) throw new Error(`${s} listed twice`);
      target[s] = cat;
    }
  }
  const courses = await prisma.course.findMany({ select: { id: true, slug: true, name: true, category: { select: { slug: true } } } });
  const known = new Set(courses.map((c) => c.slug));
  const unknown = Object.keys(target).filter((s) => !known.has(s));
  if (unknown.length) throw new Error(`not in DB: ${unknown.join(', ')}`);

  const changes = [];
  const ops = [];
  for (const [slug, name] of Object.entries(MAP.names)) {
    const cat = catBySlug[slug];
    if (cat.name !== name) {
      ops.push(prisma.category.update({ where: { id: cat.id }, data: { name } }));
      changes.push({ kind: 'category', record: slug, field: 'name', before: cat.name, after: name });
    }
  }
  for (const c of courses) {
    const want = target[c.slug];
    if (!want) continue;
    const have = c.category?.slug || null;
    if (have === want) continue;
    ops.push(prisma.course.update({ where: { id: c.id }, data: { categoryId: catBySlug[want].id } }));
    changes.push({ kind: 'course', record: c.slug, field: 'category', before: have ? catBySlug[have].name : '(none)', after: MAP.names[want] || catBySlug[want].name });
  }

  console.log(`${changes.length} changes`);
  for (const c of changes) console.log(`  ${c.record} ${c.field}: ${c.before} -> ${c.after}`);
  if (OUT) fs.writeFileSync(OUT, JSON.stringify({ changes }, null, 1));
  if (DRY || !ops.length) return;
  for (let i = 0; i < ops.length; i += 25) await prisma.$transaction(ops.slice(i, i + 25));
  console.log('Applied; revalidated:', await revalidateTag('courses'), await revalidateTag('categories'));
}

if (require.main === module) main().catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => prisma.$disconnect());
