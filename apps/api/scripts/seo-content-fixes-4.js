/**
 * SEO content fixes, round 4: small data corrections found by the round-3 re-audit.
 *
 *   node scripts/seo-content-fixes-4.js --dry-run   # show changes only
 *   node scripts/seo-content-fixes-4.js             # apply
 *
 * - Two courses stored their hours/modules as bare numbers ("60", "20"); every other course uses
 *   "N Hours Training" / "N Training Modules", which the course pages display and quote.
 * - Two post titles over 65 characters shortened so Google shows them in full.
 */
require('dotenv').config();
const { prisma } = require('@orbit/db');
const { revalidateTag } = require('../src/lib/revalidate');

const DRY = process.argv.includes('--dry-run');
const COURSES = {
  'interior-design-training-course-in-dubai': { hours: ['60', '60 Hours Training'], modules: ['20', '20 Training Modules'] },
  'ai-marketing-course-in-dubai': { hours: ['30', '30 Hours Training'] },
};
const POST_TITLES = {
  'site-access-design-careers-swept-path-skills': 'Site Access Design Careers: Swept-Path Skills Explained',
  'dubais-solar-powered-railbus-a-game-changer-in-sustainable-transport': "Dubai's Solar-Powered RAILBUS: Sustainable Transport",
};

async function main() {
  const ops = [];
  for (const [slug, fields] of Object.entries(COURSES)) {
    const c = await prisma.course.findUnique({ where: { slug }, select: { id: true, hours: true, modules: true } });
    if (!c) continue;
    const data = {};
    for (const [f, [from, to]] of Object.entries(fields)) if ((c[f] || '').trim() === from) data[f] = to;
    if (Object.keys(data).length) { console.log('course', slug, data); ops.push(prisma.course.update({ where: { id: c.id }, data })); }
  }
  for (const [slug, title] of Object.entries(POST_TITLES)) {
    const p = await prisma.blogPost.findUnique({ where: { slug }, select: { id: true, metaTitle: true } });
    if (!p || p.metaTitle === title) continue;
    console.log('post', slug, JSON.stringify(p.metaTitle), '→', JSON.stringify(title));
    ops.push(prisma.blogPost.update({ where: { id: p.id }, data: { metaTitle: title } }));
  }
  if (DRY) { console.log('DRY RUN —', ops.length, 'updates'); return; }
  await prisma.$transaction(ops);
  console.log('Applied', ops.length, '; revalidated courses:', await revalidateTag('courses'), 'blog-posts:', await revalidateTag('blog-posts'));
}

main().catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => prisma.$disconnect());
