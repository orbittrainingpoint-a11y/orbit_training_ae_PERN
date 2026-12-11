const { prisma } = require('@orbit/db');
const { buildCrudRouter } = require('../lib/simpleCrud');

module.exports = buildCrudRouter({
  model: prisma.category,
  orderBy: { name: 'asc' },
  getRevalidatePaths: () => ['/', '/courses'],
});
