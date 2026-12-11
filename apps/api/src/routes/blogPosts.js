const express = require('express');
const { prisma } = require('@orbit/db');
const { requireAuth, optionalAuth } = require('../middleware/auth');
const { pingIndexNow } = require('../lib/indexnow');
const { revalidatePath } = require('../lib/revalidate');

const router = express.Router();

// Excludes bodyHtml (full articles run tens of KB each) — see the equivalent note on the
// courses list route; the list is used for cards/sitemaps, not full content.
router.get('/', optionalAuth, async (req, res) => {
  const showAll = req.query.all === '1' && req.user;
  const posts = await prisma.blogPost.findMany({
    where: showAll ? {} : { isPublished: true },
    select: {
      id: true,
      slug: true,
      title: true,
      excerpt: true,
      metaDescription: true,
      isPublished: true,
      publishedAt: true,
      author: true,
      updatedAt: true,
      featuredImage: true,
    },
    orderBy: { publishedAt: 'desc' },
  });
  res.json(posts);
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

router.post('/', requireAuth, async (req, res) => {
  const post = await prisma.blogPost.create({ data: req.body });
  pingIndexNow(`/blog/${post.slug}`);
  revalidatePath(`/blog/${post.slug}`);
  res.status(201).json(post);
});

router.put('/:id', requireAuth, async (req, res) => {
  const post = await prisma.blogPost.update({ where: { id: req.params.id }, data: req.body });
  pingIndexNow(`/blog/${post.slug}`);
  revalidatePath(`/blog/${post.slug}`);
  res.json(post);
});

router.delete('/:id', requireAuth, async (req, res) => {
  await prisma.blogPost.delete({ where: { id: req.params.id } });
  res.json({ ok: true });
});

module.exports = router;
