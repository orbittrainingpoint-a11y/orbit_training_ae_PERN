require('dotenv').config();
const { prisma } = require('@orbit/db');

// Bulk mechanical pass across every remaining, not-yet-hand-edited course:
// - adds a "What Is {name}?" heading to fullDescription1 if it has none
// - links the assigned trainer's first plain-text mention in fullDescription2
// - appends a "Related Courses" paragraph using the course's real (now
//   cleaned-up) relatedCourses relation
// - extends metaTitle if under 50 chars
// Skips any course whose fullDescription2 already contains a real <a href
// (the marker left by every hand-edited course so far), so this never
// double-processes or clobbers the 28 courses already done by hand.

const TRAINER_SLUGS = {
  'Mukesh Raiya': 'mukesh-raiya',
  'Karthikayan Balamurugan': 'karthikayan-balamurugan',
  'Nishank Kumar': 'nishank-kumar',
  'Shabeer Ismail': 'shabeer-ismail',
  'Juraij V U': 'juraij-v-u',
};

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function main() {
  const courses = await prisma.course.findMany({
    where: { isPublished: true },
    include: {
      courseTrainers: { include: { trainer: true } },
      relatedFrom: { orderBy: { position: 'asc' }, include: { relatedCourse: true } },
    },
  });

  let processed = 0;
  let skipped = 0;
  const weakContentFlags = [];

  for (const course of courses) {
    const fd2 = course.fullDescription2 || '';
    if (fd2.includes('<a href')) { skipped++; continue; }
    if (!fd2 && !course.fullDescription1) { skipped++; continue; } // nothing to work with

    let fullDescription1 = course.fullDescription1 || '';
    let fullDescription2 = fd2;

    // 1. Heading for the intro paragraph, if missing.
    if (!/<h[23]/.test(fullDescription1) && fullDescription1) {
      fullDescription1 = `<h3>What Is ${course.name}?</h3>\n${fullDescription1}`;
    }

    // 2. Link the trainer's first plain-text mention.
    const trainerRow = course.courseTrainers?.[0]?.trainer;
    if (trainerRow && TRAINER_SLUGS[trainerRow.name]) {
      const slug = TRAINER_SLUGS[trainerRow.name];
      const re = new RegExp(escapeRegExp(trainerRow.name));
      if (re.test(fullDescription2) && !fullDescription2.includes(`/trainers/${slug}`)) {
        fullDescription2 = fullDescription2.replace(re, `<a href="/trainers/${slug}">${trainerRow.name}</a>`);
      }
    }

    // 3. Related-courses paragraph from the real, curated relation.
    const related = course.relatedFrom.slice(0, 3).map((r) => r.relatedCourse);
    if (related.length) {
      const links = related.map((r) => `<a href="/courses/${r.slug}">${r.name}</a>`).join(', ');
      fullDescription2 += `\n<h3>Related Courses at Orbit</h3>\n<p>This course pairs well with ${links}.</p>`;
    }

    // 4. Meta title length.
    let metaTitle = course.metaTitle;
    if (metaTitle && metaTitle.trim().length < 50) {
      const candidate = `${metaTitle.trim()} | Orbit Training Centre`;
      if (candidate.length <= 70) metaTitle = candidate;
    }

    await prisma.course.update({
      where: { id: course.id },
      data: { fullDescription1, fullDescription2, metaTitle },
    });
    processed++;

    // Heuristic flag for a later hand-rewrite pass — generic/templated openings.
    const wd = course.webDescription || '';
    if (/^(Welcome to|Ready to|Join the best|Our .* [Cc]ourse is)/.test(wd.trim())) {
      weakContentFlags.push(course.slug);
    }
  }

  console.log(`Processed: ${processed}, skipped (already done / empty): ${skipped}`);
  console.log(`\nFlagged for a follow-up hand-rewrite pass (generic/templated intro copy), ${weakContentFlags.length} courses:`);
  console.log(weakContentFlags.join('\n'));
}

main()
  .catch((e) => { console.error(e); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
