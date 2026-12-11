const { prisma } = require('@orbit/db');
const { buildCrudRouter } = require('../lib/simpleCrud');

const router = buildCrudRouter({
  model: prisma.job,
  orderBy: { createdAt: 'desc' },
  getRevalidatePaths: (job) => ['/career', `/career/${job.slug}`],
});

router.get('/slug/:slug', async (req, res) => {
  const job = await prisma.job.findUnique({ where: { slug: req.params.slug } });
  if (!job) return res.status(404).json({ error: 'Job not found' });
  res.json(job);
});

module.exports = router;
