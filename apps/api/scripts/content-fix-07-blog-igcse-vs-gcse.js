require('dotenv').config();
const { prisma } = require('@orbit/db');

// Batch 7/10 — blog post "igcse-vs-gcse-difference". Already has excellent
// heading structure (H2/H3 + FAQ). The real issue: it links to
// igcse-tuition-classes-in-dubai (x4) and ged-preparation-course-in-dubai (x1),
// both deactivated earlier this session per the site owner's own instruction —
// those are now dead links. Converting those mentions to plain text (no honest
// live destination to point to) and fixing every other absolute
// "https://orbittraining.ae/..." URL to a relative path.

async function main() {
  const post = await prisma.blogPost.findUnique({ where: { slug: 'igcse-vs-gcse-difference' } });
  if (!post) throw new Error('Post not found');

  let html = post.bodyHtml;

  // Dead links -> plain text (no hyperlink), course is deactivated.
  html = html
    .replaceAll('<a href="https://orbittraining.ae/courses/igcse-tuition-classes-in-dubai/">IGCSE Tuition Classes in Dubai</a>', 'IGCSE tuition classes')
    .replaceAll('<a href="https://orbittraining.ae/courses/igcse-tuition-classes-in-dubai/">IGCSE Tuition Classes in Dubai</a>', 'IGCSE tuition classes')
    .replaceAll('Orbit Training Center\'s <a href="https://orbittraining.ae/courses/igcse-tuition-classes-in-dubai/">IGCSE Tuition Classes in Dubai</a> are taught', 'Orbit Training Center\'s IGCSE tuition classes are taught')
    .replaceAll('<a href="https://orbittraining.ae/courses/ged-preparation-course-in-dubai/">GED high-school-equivalency pathway</a>', 'GED high-school-equivalency pathway')
    .replaceAll('href="https://orbittraining.ae/courses/igcse-tuition-classes-in-dubai/"', 'href="/courses"');

  // Remaining real links -> relative paths.
  html = html
    .replaceAll('href="https://orbittraining.ae/igcse-grading-system-9-1-vs-a-star-g/"', 'href="/blog/igcse-grading-system-9-1-vs-a-star-g"')
    .replaceAll('href="https://orbittraining.ae/courses/"', 'href="/courses"');

  await prisma.blogPost.update({ where: { slug: 'igcse-vs-gcse-difference' }, data: { bodyHtml: html } });

  const remaining = (html.match(/orbittraining\.ae/g) || []).length;
  console.log('Updated igcse-vs-gcse-difference. Remaining absolute orbittraining.ae references:', remaining);
}

main()
  .catch((e) => { console.error(e); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
