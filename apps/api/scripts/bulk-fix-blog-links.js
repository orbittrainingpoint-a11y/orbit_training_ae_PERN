require('dotenv').config();
const { prisma } = require('@orbit/db');

// Bulk link-fix pass across every blog post with an absolute orbittraining.ae
// link left in its body. The old WP export is inconsistent: most course links
// use https://orbittraining.ae/courses/{slug}/, but some use a bare
// https://orbittraining.ae/{slug}/ for a COURSE, identical in shape to a
// post-to-post link — a first version of this script treated every bare-slug
// link as a post link and produced ~376 false "unknown post slug" results
// that were actually real, live courses (revit-mep-training-course-in-dubai,
// javascript-course, etc.). Fixed by resolving every link against both the
// course-slug set and the post-slug set before deciding the destination,
// instead of assuming the shape tells you which one it is.

const DEACTIVATED_COURSE_SLUGS = new Set(['ged-preparation-course-in-dubai', 'igcse-tuition-classes-in-dubai']);

async function main() {
  const [courses, posts] = await Promise.all([
    prisma.course.findMany({ where: { isPublished: true }, select: { slug: true } }),
    prisma.blogPost.findMany({ where: { isPublished: true }, select: { id: true, slug: true, bodyHtml: true, metaTitle: true } }),
  ]);
  const courseSlugs = new Set(courses.map((c) => c.slug));
  const postSlugs = new Set(posts.map((p) => p.slug));

  let processed = 0;
  let skipped = 0;
  const deadLinksRemoved = [];
  const resolvedAsCourse = new Set();
  const resolvedAsPost = new Set();

  for (const post of posts) {
    let html = post.bodyHtml || '';
    if (!/https:\/\/orbittraining\.ae/.test(html)) { skipped++; continue; }

    // Bare course-catalogue / blog-index links first (no slug to resolve).
    html = html.replace(/href="https:\/\/orbittraining\.ae\/courses\/?"/g, 'href="/courses"');
    html = html.replace(/href="https:\/\/orbittraining\.ae\/blog\/?"/g, 'href="/blog"');

    // Every other absolute link, optionally with a /courses/ segment — resolve
    // the slug against both real slug sets rather than assuming from shape.
    html = html.replace(
      /<a([^>]*)href="https:\/\/orbittraining\.ae\/(?:courses\/)?([a-z0-9-]+)\/?"([^>]*)>([^<]*)<\/a>/g,
      (full, pre, slug, post_, text) => {
        if (courseSlugs.has(slug)) {
          if (DEACTIVATED_COURSE_SLUGS.has(slug)) {
            deadLinksRemoved.push(`${post.slug}: course/${slug} (deactivated)`);
            return text;
          }
          resolvedAsCourse.add(slug);
          return `<a${pre}href="/courses/${slug}"${post_}>${text}</a>`;
        }
        if (postSlugs.has(slug)) {
          resolvedAsPost.add(slug);
          return `<a${pre}href="/blog/${slug}"${post_}>${text}</a>`;
        }
        deadLinksRemoved.push(`${post.slug}: ${slug} (unresolvable)`);
        return text;
      },
    );

    if (html === post.bodyHtml) { skipped++; continue; }

    let metaTitle = post.metaTitle;
    if (metaTitle && metaTitle.trim().length < 50) {
      const candidate = `${metaTitle.trim()} | Orbit Training Centre`;
      if (candidate.length <= 70) metaTitle = candidate;
    }

    if (!process.argv.includes('--dry-run')) {
      await prisma.blogPost.update({ where: { id: post.id }, data: { bodyHtml: html, metaTitle } });
    }
    processed++;
  }

  console.log(`Processed: ${processed}, skipped (no absolute links / no change): ${skipped}`);
  console.log(`Resolved as course links: ${resolvedAsCourse.size} distinct slugs; as post links: ${resolvedAsPost.size} distinct slugs`);
  if (deadLinksRemoved.length) {
    console.log(`\nTruly unresolvable/dead links converted to plain text (${deadLinksRemoved.length}):`);
    console.log([...new Set(deadLinksRemoved)].join('\n'));
  }
}

main()
  .catch((e) => { console.error(e); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
