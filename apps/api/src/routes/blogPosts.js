const express = require('express');
const { prisma } = require('@orbit/db');
const { requireAuth, optionalAuth } = require('../middleware/auth');
const { pingIndexNow } = require('../lib/indexnow');
const { revalidatePath, revalidateTag } = require('../lib/revalidate');

const router = express.Router();

// Excludes bodyHtml (full articles run tens of KB each) — see the equivalent note on the
// courses list route; the list is used for cards/sitemaps, not full content.
// ?section=<name> lists one WordPress news section; ?section=all lists everything (sitemaps,
// admin). Default is the main blog only, so syndicated news never floods /blog.
const linkedPostSlugs = (html) => [...new Set([...String(html || '')
  .matchAll(/href="(?:https:\/\/orbittraining\.ae)?\/(?:blog|software|computer_and_ai)\/([a-z0-9-]+)\/?["#]/g)].map((m) => m[1]))];

router.get('/', optionalAuth, async (req, res) => {
  const showAll = req.query.all === '1' && req.user;
  const { section } = req.query;
  const sectionWhere = section === 'all' ? {} : { section: section || null };
  const posts = await prisma.blogPost.findMany({
    where: { ...(showAll ? {} : { isPublished: true }), ...sectionWhere },
    select: {
      id: true,
      slug: true,
      title: true,
      excerpt: true,
      metaDescription: true,
      isPublished: true,
      publishedAt: true,
      author: true,
      section: true,
      updatedAt: true,
      featuredImage: true,
      bodyHtml: true,
    },
    orderBy: { publishedAt: 'desc' },
  });
  // The body stays out of the list; only the posts it links to (for "Related Articles").
  res.json(posts.map(({ bodyHtml, ...p }) => ({ ...p, links: linkedPostSlugs(bodyHtml) })));
});

// GET /api/blog-posts/id/:id — admin detail fetch (the admin edit screen loads by the
// post's cuid, not its slug, so this can't share the public `/:slug` route below).
router.get('/id/:id', requireAuth, async (req, res) => {
  const post = await prisma.blogPost.findUnique({
    where: { id: req.params.id },
    include: { featuredImage: true, ogImage: true },
  });
  if (!post) return res.status(404).json({ error: 'Post not found' });
  res.json(post);
});

router.get('/:slug', optionalAuth, async (req, res) => {
  const post = await prisma.blogPost.findUnique({
    where: { slug: req.params.slug },
    include: { featuredImage: true, ogImage: true },
  });
  if (!post) return res.status(404).json({ error: 'Post not found' });
  if (!post.isPublished && !req.user) return res.status(404).json({ error: 'Post not found' });
  res.json(post);
});

// Public URL of a post: main blog posts live at /blog/<slug>; WordPress news-section posts
// keep their original /<section>/<slug> address.
const postPath = (post) => (post.section ? `/${post.section}/${post.slug}` : `/blog/${post.slug}`);

router.post('/', requireAuth, async (req, res) => {
  const post = await prisma.blogPost.create({ data: req.body });
  pingIndexNow(postPath(post));
  revalidatePath(postPath(post));
  revalidateTag('blog-posts');
  res.status(201).json(post);
});

router.put('/:id', requireAuth, async (req, res) => {
  const post = await prisma.blogPost.update({ where: { id: req.params.id }, data: req.body });
  pingIndexNow(postPath(post));
  revalidatePath(postPath(post));
  revalidateTag('blog-posts');
  res.json(post);
});

router.delete('/:id', requireAuth, async (req, res) => {
  await prisma.blogPost.delete({ where: { id: req.params.id } });
  res.json({ ok: true });
});

module.exports = router;
