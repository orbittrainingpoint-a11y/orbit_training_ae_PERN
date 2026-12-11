require('dotenv').config();
const bcrypt = require('bcryptjs');
const { prisma } = require('./index');

const CATEGORIES = [
  'Blog',
  'Engineering Courses',
  'Computer and IT',
  'BIM Programs',
  'Architecture & Engineering',
  'Designing & Modelling',
  'Technology',
  'Job',
  'Professional Development',
];

function slugify(name) {
  return name
    .toLowerCase()
    .trim()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

async function main() {
  for (const name of CATEGORIES) {
    await prisma.category.upsert({
      where: { slug: slugify(name) },
      update: {},
      create: { name, slug: slugify(name) },
    });
  }

  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@orbittraining.ae';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'ChangeMe123!';
  const passwordHash = await bcrypt.hash(adminPassword, 10);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      passwordHash,
      name: 'Orbit Admin',
      role: 'ADMIN',
    },
  });

  console.log(`Seeded ${CATEGORIES.length} categories.`);
  console.log(`Seeded admin user: ${adminEmail} / ${adminPassword} (change this password after first login)`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
