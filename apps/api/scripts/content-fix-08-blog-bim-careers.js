require('dotenv').config();
const { prisma } = require('@orbit/db');

// Batch 8/10 — blog post "bim-careers-in-dubai...". Already has excellent
// headings, a real hosted image, and all links point to live (non-deactivated)
// courses/posts — the only fix needed is absolute -> relative URLs.

async function main() {
  const post = await prisma.blogPost.findUnique({ where: { slug: 'bim-careers-in-dubai-job-roles-skills-career-path-explained' } });
  if (!post) throw new Error('Post not found');

  const html = post.bodyHtml.replace(/href="https:\/\/orbittraining\.ae(\/[^"]*)\/"/g, 'href="$1"');

  await prisma.blogPost.update({ where: { slug: 'bim-careers-in-dubai-job-roles-skills-career-path-explained' }, data: { bodyHtml: html } });

  const remaining = (html.match(/href="https:\/\/orbittraining\.ae/g) || []).length;
  console.log('Updated. Remaining absolute hrefs:', remaining);
}

main()
  .catch((e) => { console.error(e); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
