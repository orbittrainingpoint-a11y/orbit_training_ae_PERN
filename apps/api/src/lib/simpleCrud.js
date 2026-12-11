const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { revalidatePath } = require('./revalidate');

/**
 * Builds a basic CRUD router for straightforward resources (no nested
 * repeaters/relations) so jobs/categories/redirects/pages don't each
 * reimplement the same list/get/create/update/delete wiring.
 *
 * `getRevalidatePaths(item)`, when given, is called after create/update/delete
 * with the affected row and should return the live site path(s) to bust the
 * Next.js cache for, so admin edits show up immediately instead of waiting
 * out the ISR window.
 */
function buildCrudRouter({ model, publicRead = true, orderBy, getRevalidatePaths }) {
  const router = express.Router();
  const readMiddleware = publicRead ? [] : [requireAuth];

  const revalidate = (item) => {
    if (!getRevalidatePaths) return;
    const paths = [getRevalidatePaths(item)].flat().filter(Boolean);
    paths.forEach((p) => revalidatePath(p));
  };

  router.get('/', ...readMiddleware, async (_req, res) => {
    const items = await model.findMany(orderBy ? { orderBy } : undefined);
    res.json(items);
  });

  router.get('/:id', ...readMiddleware, async (req, res) => {
    const item = await model.findUnique({ where: { id: req.params.id } });
    if (!item) return res.status(404).json({ error: 'Not found' });
    res.json(item);
  });

  router.post('/', requireAuth, async (req, res) => {
    const item = await model.create({ data: req.body });
    revalidate(item);
    res.status(201).json(item);
  });

  router.put('/:id', requireAuth, async (req, res) => {
    const item = await model.update({ where: { id: req.params.id }, data: req.body });
    revalidate(item);
    res.json(item);
  });

  router.delete('/:id', requireAuth, async (req, res) => {
    const item = await model.delete({ where: { id: req.params.id } });
    revalidate(item);
    res.json({ ok: true });
  });

  return router;
}

module.exports = { buildCrudRouter };
