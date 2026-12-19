const express = require('express');
const { prisma } = require('@orbit/db');
const { requireAgent } = require('../middleware/agentAuth');

// Write access for the marketing agents (Orbit AI, /opt/orbit-ai). Deliberately narrow:
// they can only add a blog post as an unpublished draft. Publishing, editing an existing
// post or anything else stays with a person in the admin.
const router = express.Router();

const str = (v, max) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);

router.post('/blog-drafts', requireAgent, async (req, res, next) => {
  try {
    const b = req.body || {};
    const title = str(b.title, 300);
    const slug = str(b.slug, 120);
    const bodyHtml = typeof b.bodyHtml === 'string' ? b.bodyHtml : '';
    if (!title || !slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || bodyHtml.length < 200) {
      return res.status(400).json({ error: 'title, slug (a-z, 0-9, -) and bodyHtml are required' });
    }
    if (/<script|<iframe|\son[a-z]+\s*=|javascript:/i.test(bodyHtml)) {
      return res.status(400).json({ error: 'bodyHtml may not contain scripts, iframes or event handlers' });
    }
    const existing = await prisma.blogPost.findUnique({ where: { slug }, select: { id: true, isPublished: true } });
    if (existing) return res.status(409).json({ error: 'A post with this slug already exists', id: existing.id });
    const redirect = await prisma.redirect.findUnique({ where: { fromPath: `/blog/${slug}` } });
    if (redirect) return res.status(409).json({ error: `/blog/${slug} is a redirect; choose another slug` });

    const post = await prisma.blogPost.create({
      data: {
        slug, title, bodyHtml,
        excerpt: str(b.excerpt, 500),
        metaTitle: str(b.metaTitle, 120),
        metaDescription: str(b.metaDescription, 320),
        metaKeywords: str(b.metaKeywords, 500),
        author: str(b.author, 120),
        section: null,
        isPublished: false,
        publishedAt: null, // a draft with no date is never picked up by the publish scheduler
      },
      select: { id: true, slug: true },
    });
    const admin = (process.env.ADMIN_URL || '').replace(/\/$/, '');
    return res.status(201).json({ id: post.id, slug: post.slug, adminUrl: admin ? `${admin}/blog/${post.id}` : null });
  } catch (e) {
    return next(e);
  }
});

module.exports = router;
