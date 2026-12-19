/**
 * Publishes scheduled blog posts whose date has come. Run by cron every 15 minutes:
 *   cd apps/api && node scripts/publish-scheduled-posts.js [--dry]
 *
 * A post is scheduled when it is a draft whose publish date was still in the future when it
 * was last edited (updatedAt < publishedAt). That excludes posts retired or taken down by
 * hand: they were unpublished after their publish date, so they never come back by
 * themselves. To schedule a post from the admin, save it as a draft with a future date.
 * Publishing revalidates the post, the blog listing and sitemap, and pings IndexNow.
 */
require('dotenv').config();
const { prisma } = require('@orbit/db');
const { revalidatePath, revalidateTag } = require('../src/lib/revalidate');
const { submitIndexNow } = require('../src/lib/indexnow');

const DRY = process.argv.includes('--dry');
const postPath = (p) => (p.section ? `/${p.section}/${p.slug}` : `/blog/${p.slug}`);

async function main() {
  const now = new Date();
  const drafts = await prisma.blogPost.findMany({
    where: { isPublished: false, publishedAt: { not: null } },
    select: { id: true, slug: true, section: true, title: true, publishedAt: true, updatedAt: true },
    orderBy: { publishedAt: 'asc' },
  });
  const scheduled = drafts.filter((p) => p.updatedAt < p.publishedAt);
  const due = scheduled.filter((p) => p.publishedAt <= now);
  const stamp = now.toISOString();
  if (DRY) {
    for (const p of scheduled) console.log(p.publishedAt <= now ? 'DUE ' : 'wait', p.publishedAt.toISOString(), postPath(p));
    return;
  }
  if (!due.length) return;

  // The publish date stays as scheduled, so the post shows the planned date.
  for (const p of due) await prisma.blogPost.update({ where: { id: p.id }, data: { isPublished: true } });
  for (const p of due) await revalidatePath(postPath(p));
  await revalidateTag('blog-posts');
  await revalidatePath('/blog');
  const status = await submitIndexNow([...due.map(postPath), '/blog']);
  console.log(`${stamp} published ${due.length}: ${due.map(postPath).join(', ')}; IndexNow ${status}; ${scheduled.length - due.length} still scheduled`);
}

main().then(() => process.exit(0)).catch((e) => { console.error(new Date().toISOString(), e); process.exit(1); });
