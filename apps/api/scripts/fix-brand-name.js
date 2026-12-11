require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const { revalidatePath } = require('../src/lib/revalidate');
const prisma = new PrismaClient();

const DRY_RUN = process.argv.includes('--dry-run');

// The real brand spelling is "Center" (American), confirmed against the live
// production site's own copy and its Google Maps listing name. Earlier in this
// session we wrongly standardized toward "Centre" — this reverses that and also
// fixes every pre-existing "Centre" instance baked into the original migrated
// content. The replace is scoped to the exact phrase "Orbit Training Centre" so
// it can never touch unrelated proper nouns that are correctly spelled "Centre"
// (e.g. "Dubai Statistics Centre", "CADD Centre", "Centre for Digital Built
// Britain") — verified by sampling every occurrence's context before running this.
const FIND = /\bOrbit Training Centre\b/g;
const REPLACE = 'Orbit Training Center';

async function fixCourses() {
  const fields = ['metaTitle', 'metaDescription', 'webDescription', 'fullDescription1', 'fullDescription2'];
  const courses = await prisma.course.findMany({
    where: { OR: fields.map((f) => ({ [f]: { contains: 'Orbit Training Centre' } })) },
    select: { id: true, slug: true, metaTitle: true, metaDescription: true, webDescription: true, fullDescription1: true, fullDescription2: true },
  });

  console.log(`Courses needing fix: ${courses.length}`);
  for (const c of courses) {
    const data = {};
    for (const f of fields) {
      if (c[f] && FIND.test(c[f])) {
        data[f] = c[f].replace(FIND, REPLACE);
      }
    }
    if (Object.keys(data).length) {
      console.log(`  ${c.slug}: fixing ${Object.keys(data).join(', ')}`);
      if (!DRY_RUN) await prisma.course.update({ where: { id: c.id }, data });
    }
  }
  return courses.map((c) => c.slug);
}

async function fixBlogPosts() {
  const posts = await prisma.blogPost.findMany({
    where: { OR: [{ metaTitle: { contains: 'Orbit Training Centre' } }, { bodyHtml: { contains: 'Orbit Training Centre' } }] },
    select: { id: true, slug: true, metaTitle: true, bodyHtml: true },
  });

  console.log(`Blog posts needing fix: ${posts.length}`);
  for (const p of posts) {
    const data = {};
    if (p.metaTitle && FIND.test(p.metaTitle)) data.metaTitle = p.metaTitle.replace(FIND, REPLACE);
    if (p.bodyHtml && FIND.test(p.bodyHtml)) data.bodyHtml = p.bodyHtml.replace(FIND, REPLACE);
    if (Object.keys(data).length) {
      console.log(`  ${p.slug}: fixing ${Object.keys(data).join(', ')}`);
      if (!DRY_RUN) await prisma.blogPost.update({ where: { id: p.id }, data });
    }
  }
  return posts.map((p) => p.slug);
}

(async () => {
  const courseSlugs = await fixCourses();
  const postSlugs = await fixBlogPosts();

  if (DRY_RUN) {
    console.log('\nDry run — no writes made.');
  } else {
    console.log('\nRevalidating affected pages...');
    for (const slug of courseSlugs) await revalidatePath(`/courses/${slug}`);
    for (const slug of postSlugs) await revalidatePath(`/blog/${slug}`);
    await revalidatePath('/courses');
    await revalidatePath('/blog');
    console.log('Done.');
  }

  await prisma.$disconnect();
})();
