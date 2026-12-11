require('dotenv').config();
const { prisma } = require('@orbit/db');

// Same mismatch pattern as Interior Design (fixed earlier): several creative/
// design courses have 1-3 clearly irrelevant related-course links sprinkled in
// from the original migration's automated seeding. Fixing each to genuinely
// relevant courses before doing the per-page content work.
const FIXES = {
  'adobe-xd-course-in-dubai': {
    remove: ['interior-design-training-course-in-dubai'],
    add: ['webflow-development-course-in-dubai'],
  },
  'illustrator-course-in-dubai': {
    remove: ['interior-design-certified-diploma-course-dubai'],
    add: ['graphic-design-training-in-dubai'],
  },
  'adobe-indesign-course-in-dubai': {
    remove: ['premiere-pro-course-in-dubai', 'video-editing-course', 'camtasia-course'],
    add: ['illustrator-course-in-dubai', 'photoshop-course-in-dubai', 'graphic-design-training-in-dubai'],
  },
  'photoshop-course-in-dubai': {
    remove: ['interior-design-certified-diploma-course-dubai'],
    add: ['adobe-indesign-course-in-dubai'],
  },
};

async function main() {
  for (const [slug, { remove, add }] of Object.entries(FIXES)) {
    const course = await prisma.course.findUnique({
      where: { slug },
      include: { relatedFrom: { orderBy: { position: 'asc' } } },
    });
    if (!course) { console.log('SKIP (not found):', slug); continue; }

    const removeIds = [];
    for (const removeSlug of remove) {
      const removeCourse = await prisma.course.findUnique({ where: { slug: removeSlug } });
      if (removeCourse) removeIds.push(removeCourse.id);
    }
    if (removeIds.length) {
      await prisma.relatedCourse.deleteMany({ where: { courseId: course.id, relatedCourseId: { in: removeIds } } });
    }

    let nextPosition = (await prisma.relatedCourse.count({ where: { courseId: course.id } }));
    for (const addSlug of add) {
      const addCourse = await prisma.course.findUnique({ where: { slug: addSlug } });
      if (!addCourse) { console.log('  SKIP add (not found):', addSlug); continue; }
      await prisma.relatedCourse.upsert({
        where: { courseId_relatedCourseId: { courseId: course.id, relatedCourseId: addCourse.id } },
        update: {},
        create: { courseId: course.id, relatedCourseId: addCourse.id, position: nextPosition++ },
      });
    }
    console.log(`Fixed relations for ${slug}: removed ${removeIds.length}, added ${add.length}`);
  }
}

main()
  .catch((e) => { console.error(e); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
