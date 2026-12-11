require('dotenv').config();
const { prisma } = require('@orbit/db');

// Comprehensive pass across ALL courses: scrub any related-course relation
// pointing at a deactivated course (ged-preparation, igcse-tuition) or a
// duplicate/redirected legacy slug (invetor-course, fortinet-firewall-course)
// — the same issue found by hand on ~5 courses already; this catches every
// remaining instance in one pass instead of relying on manual spot-checks.

const DEACTIVATED_SLUGS = ['ged-preparation-course-in-dubai', 'igcse-tuition-classes-in-dubai'];
const STALE_DUPLICATE_SLUGS = ['invetor-course', 'fortinet-firewall-course'];

async function main() {
  const badCourses = await prisma.course.findMany({
    where: { slug: { in: [...DEACTIVATED_SLUGS, ...STALE_DUPLICATE_SLUGS] } },
  });
  const badIds = badCourses.map((c) => c.id);
  if (badIds.length === 0) { console.log('No stale target courses found.'); return; }

  const affected = await prisma.relatedCourse.findMany({
    where: { relatedCourseId: { in: badIds } },
    include: { course: { select: { slug: true, name: true } }, relatedCourse: { select: { slug: true, name: true } } },
  });

  console.log(`Found ${affected.length} stale related-course links across the catalogue:`);
  for (const link of affected) {
    console.log(`  ${link.course.slug} -> ${link.relatedCourse.slug} (${link.relatedCourse.name})`);
  }

  const res = await prisma.relatedCourse.deleteMany({ where: { relatedCourseId: { in: badIds } } });
  console.log(`\nDeleted ${res.count} stale relation rows.`);
}

main()
  .catch((e) => { console.error(e); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
