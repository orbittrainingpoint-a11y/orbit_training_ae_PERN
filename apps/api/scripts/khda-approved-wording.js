/**
 * Certificates are KHDA-approved (confirmed by the owner, 14 Dec 2026): replaces the softer
 * "KHDA-aligned" wording everywhere, and the Arabic "متوافقة مع KHDA" with "معتمدة من KHDA".
 *   node scripts/khda-approved-wording.js [--apply]      (safe to re-run)
 */
require('dotenv').config();
const { prisma } = require('@orbit/db');
const { revalidateTag } = require('../src/lib/revalidate');

const APPLY = process.argv.includes('--apply');
const fix = (s) => (typeof s !== 'string' ? s : s
  .replace(/KHDA[- ]aligned/gi, 'KHDA-approved')
  .replace(/(و?)(ال)?متوافق(ة)? مع (?=KHDA|هيئة المعرفة)/g, '$1$2معتمد$3 من ')
  .replace(/التوافق مع (?=هيئة المعرفة)/g, 'الاعتماد من '));
const fixJson = (v) => JSON.parse(fix(JSON.stringify(v)));
const diff = (row, fields) => {
  const data = {};
  for (const f of fields) {
    const v = row[f];
    const n = typeof v === 'string' ? fix(v) : v == null ? v : fixJson(v);
    if (JSON.stringify(n) !== JSON.stringify(v)) data[f] = n;
  }
  return data;
};

(async () => {
  const jobs = [];
  const add = (model, rows, fields) => rows.forEach((r) => { const data = diff(r, fields); if (Object.keys(data).length) jobs.push({ model, id: r.id, data }); });
  add('course', await prisma.course.findMany(), ['heroDescription', 'mobileDescription', 'webDescription', 'fullDescription1', 'fullDescription2', 'metaTitle', 'metaDescription', 'certificateType']);
  add('courseFaq', await prisma.courseFaq.findMany(), ['question', 'answer']);
  add('courseCurriculumItem', await prisma.courseCurriculumItem.findMany(), ['text']);
  add('courseTranslation', await prisma.courseTranslation.findMany(), ['heroDescription', 'mobileDescription', 'webDescription', 'fullDescription1', 'fullDescription2', 'metaTitle', 'metaDescription', 'certificateType', 'curriculum', 'faqs']);
  add('blogPost', await prisma.blogPost.findMany(), ['title', 'excerpt', 'bodyHtml', 'metaTitle', 'metaDescription']);
  add('trainer', await prisma.trainer.findMany(), ['bio', 'credentials', 'certifications']);
  add('page', await prisma.page.findMany(), ['sections', 'metaTitle', 'metaDescription']);
  const counts = {};
  jobs.forEach((j) => { counts[j.model] = (counts[j.model] || 0) + 1; });
  console.log(APPLY ? 'APPLY' : 'DRY RUN', counts);
  if (APPLY && jobs.length) {
    await prisma.$transaction(jobs.map((j) => prisma[j.model].update({ where: { id: j.id }, data: j.data })), { timeout: 120000 });
    for (const tag of ['courses', 'blog-posts', 'trainers', 'pages']) await revalidateTag(tag);
  }
  // Anything left over that the patterns did not cover.
  const left = await prisma.$queryRawUnsafe(`select count(*)::int n from (
    select "fullDescription2" t from courses union all select answer from course_faqs union all select "bodyHtml" from blog_posts
    union all select "fullDescription2" from course_translations union all select faqs::text from course_translations) x
    where t ~* 'KHDA[- ]aligned' or t ~ 'متوافق[ة]? مع (KHDA|هيئة المعرفة)'`);
  console.log('left:', left[0].n);
  await prisma.$disconnect();
})().catch((e) => { console.error(e); process.exit(1); });
