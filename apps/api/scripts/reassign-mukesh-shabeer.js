require('dotenv').config();
const { prisma } = require('@orbit/db');

// Per the site owner's explicit direction (not inferred): Mukesh now also covers
// SEO/Marketing/AI Marketing, and Shabeer's real full name is "Shabeer Ismail" —
// reassigning courses and updating profile text to match.
const MUKESH_COURSES = [
  'search-engine-optimization-training',
  'ai-marketing-course-in-dubai',
  'social-media-marketing-course',
  'social-media-optimization-course',
  'e-commerce-marketing',
];

const SHABEER_COURSES = [
  'fortinet-fortigate-firewall-course-in-dubai',
  'cisco-certification-training',
  'aws-server-course-in-dubai',
  'essential-networking-course',
  'linux-server-course-in-dubai',
  'oracle-database-course',
  'oracle-server-course',
  'windows-server-course-in-dubai',
];

const MUKESH_BIO_ADDITION = 'Alongside his BIM and structural design work, Mukesh also delivers Orbit’s SEO, Digital Marketing, and AI Marketing training, helping businesses and job-seekers build practical search-visibility and AI-assisted marketing skills on top of his engineering and corporate training background.';

async function assignCourses(trainerId, slugs) {
  for (const slug of slugs) {
    const course = await prisma.course.findUnique({ where: { slug } });
    if (!course) { console.log(`SKIP (course not found): ${slug}`); continue; }
    await prisma.courseTrainer.upsert({
      where: { courseId_trainerId: { courseId: course.id, trainerId } },
      update: {},
      create: { courseId: course.id, trainerId },
    });
    console.log(`assigned: ${slug}`);
  }
}

async function main() {
  const mukesh = await prisma.trainer.findFirst({ where: { name: 'Mukesh Raiya' } });
  const shabeer = await prisma.trainer.findFirst({ where: { name: 'Shabeer S.' } });
  if (!mukesh || !shabeer) throw new Error('Trainer not found');

  await prisma.trainer.update({
    where: { id: mukesh.id },
    data: {
      title: 'BIM, Structural Design & Digital Marketing Trainer',
      bio: `${mukesh.bio}\n${MUKESH_BIO_ADDITION}`,
    },
  });
  console.log('Mukesh: title + bio updated');

  await prisma.trainer.update({
    where: { id: shabeer.id },
    data: { name: 'Shabeer Ismail', slug: 'shabeer-ismail' },
  });
  console.log('Shabeer: renamed to Shabeer Ismail (slug: shabeer-ismail)');

  await prisma.redirect.upsert({
    where: { fromPath: '/trainers/shabeer-s' },
    update: { toPath: '/trainers/shabeer-ismail' },
    create: { fromPath: '/trainers/shabeer-s', toPath: '/trainers/shabeer-ismail' },
  });
  console.log('Redirect seeded: /trainers/shabeer-s -> /trainers/shabeer-ismail');

  console.log('\n--- Assigning Mukesh to marketing/SEO courses ---');
  await assignCourses(mukesh.id, MUKESH_COURSES);

  console.log('\n--- Assigning Shabeer to networking/security courses ---');
  await assignCourses(shabeer.id, SHABEER_COURSES);
}

main()
  .catch((e) => { console.error(e); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
