const { prisma } = require('@orbit/db');
const { buildCrudRouter } = require('../lib/simpleCrud');

const slugToPath = (slug) => (slug === 'home' ? '/' : `/${slug}`);

const router = buildCrudRouter({
  model: prisma.page,
  orderBy: { slug: 'asc' },
  getRevalidatePaths: (page) => slugToPath(page.slug),
});

router.get('/slug/:slug', async (req, res) => {
  const page = await prisma.page.findUnique({ where: { slug: req.params.slug } });
  if (!page) return res.status(404).json({ error: 'Page not found' });
  res.json(page);
});

module.exports = router;
