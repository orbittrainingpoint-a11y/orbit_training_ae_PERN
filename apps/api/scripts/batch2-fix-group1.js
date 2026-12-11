require('dotenv').config();
const { prisma } = require('@orbit/db');

// Batch 2, group 1/2 — 5 already-solid courses: add heading to fullDescription1,
// link trainer mentions + external product link, append related-courses paragraph
// using the now-corrected relatedCourses relation.

const COURSES = {
  '3d-printing-course': {
    heading: '<h3>What Is 3D Printing?</h3>\n',
    trainerFind: [
      'Karthikayan Balamurugan, CAD and software trainer with 15 years of UAE training experience, has trai',
      'Karthikayan Balamurugan, a CAD and software trainer with 15 years of UAE training experience who has',
    ],
    related: ['3ds-max-training-course-in-dubai', 'vray-training-course-in-dubai', 'blender-3d-animation-course-training-in-dubai'],
    relatedHeading: 'Related 3D &amp; Visualization Courses at Orbit',
    relatedIntro: 'Many 3D printing students also build out broader 3D skills with',
  },
  '3ds-max-training-course-in-dubai': {
    heading: '<h3>What Is 3ds Max?</h3>\n',
    externalFind: '<b>3ds Max</b> is Autodesk’s professional 3D modeling',
    externalReplace: '<a href="https://www.autodesk.com/products/3ds-max/overview" target="_blank" rel="noopener noreferrer"><b>3ds Max</b></a> is Autodesk’s professional 3D modeling',
    trainerFind: [
      'Karthikayan Balamurugan, CAD and BIM trainer with 15 years of experience, has trained over 2,000 pro',
      'Karthikayan Balamurugan, a CAD and BIM trainer with 15 years of experience who has trained over 2,00',
    ],
    related: ['vray-training-course-in-dubai', 'blender-3d-animation-course-training-in-dubai', '3d-printing-course'],
    relatedHeading: 'Related Visualization Courses at Orbit',
    relatedIntro: '3ds Max pairs naturally with',
  },
  'illustrator-course-in-dubai': {
    heading: '<h3>What Is Adobe Illustrator?</h3>\n',
    externalFind: '<b>Adobe Illustrator</b> is a vector graphics application',
    externalReplace: '<a href="https://www.adobe.com/products/illustrator.html" target="_blank" rel="noopener noreferrer"><b>Adobe Illustrator</b></a> is a vector graphics application',
    trainerFind: [
      'Karthikayan Balamurugan has trained over 2,000 professionals in design and CAD software across the U',
      'Karthikayan Balamurugan, who has trained over 2,000 professionals in design and CAD software across ',
    ],
    related: ['photoshop-course-in-dubai', 'coreldraw-course', 'graphic-design-training-in-dubai'],
    relatedHeading: 'Related Design Courses at Orbit',
    relatedIntro: 'Illustrator is often paired with',
  },
  'photoshop-course-in-dubai': {
    heading: '<h3>What Is Adobe Photoshop?</h3>\n',
    externalFind: '<b>Adobe Photoshop</b> is the industry-standard raster graphics software',
    externalReplace: '<a href="https://www.adobe.com/products/photoshop.html" target="_blank" rel="noopener noreferrer"><b>Adobe Photoshop</b></a> is the industry-standard raster graphics software',
    trainerFind: [
      "Nishank Kumar and Orbit’s design faculty bring 11 years of UAE training experience and have trained",
      "Nishank Kumar and Orbit's design faculty bring 11 years of UAE training experience and have trained",
    ],
    related: ['illustrator-course-in-dubai', 'after-effects-course', 'graphic-design-training-in-dubai'],
    relatedHeading: 'Related Design Courses at Orbit',
    relatedIntro: 'Photoshop is often paired with',
  },
  'advance-excel-course-in-dubai': {
    heading: '<h3>What Is Advanced Excel?</h3>\n',
    externalFind: '<b>Advanced Excel</b> is Microsoft Excel used beyond',
    externalReplace: '<a href="https://www.microsoft.com/en-us/microsoft-365/excel" target="_blank" rel="noopener noreferrer"><b>Advanced Excel</b></a> is Microsoft Excel used beyond',
    trainerFind: [
      'Juraij V U has trained over 500 professionals across IT, Digital Marketing, Microsoft Office, and da',
      'Juraij V U, who has trained over 500 professionals across IT, Digital Marketing, Microsoft Office, a',
    ],
    related: ['accounting-course-in-dubai', 'tally-accounting-course-in-dubai', 'microsoft-office-advance-course'],
    relatedHeading: 'Related Business &amp; Office Courses at Orbit',
    relatedIntro: 'Advanced Excel is often combined with',
  },
};

const TRAINER_SLUGS = {
  Karthikayan: 'karthikayan-balamurugan',
  Nishank: 'nishank-kumar',
  Juraij: 'juraij-v-u',
};

function linkTrainer(text) {
  for (const [name, slug] of Object.entries(TRAINER_SLUGS)) {
    const re = new RegExp(`\\b${name}( [A-Za-z.]+)?`, 'g');
    if (re.test(text) && !text.includes(`/trainers/${slug}`)) {
      // handled per-course via explicit find/replace instead — safer than a global regex
    }
  }
  return text;
}

async function main() {
  for (const [slug, cfg] of Object.entries(COURSES)) {
    const course = await prisma.course.findUnique({
      where: { slug },
      include: { relatedFrom: { orderBy: { position: 'asc' }, include: { relatedCourse: true } } },
    });
    if (!course) { console.log('SKIP (not found):', slug); continue; }

    let fullDescription1 = cfg.heading + (course.fullDescription1 || '');
    if (cfg.externalFind) {
      if (!fullDescription1.includes(cfg.externalFind)) console.warn('  WARN external find missing:', slug);
      fullDescription1 = fullDescription1.replace(cfg.externalFind, cfg.externalReplace);
    }

    let fullDescription2 = course.fullDescription2 || '';
    const trainerSlug = course.trainers?.length
      ? TRAINER_SLUGS[Object.keys(TRAINER_SLUGS).find((k) => (cfg.trainerFind[0] || '').includes(k))]
      : null;
    if (trainerSlug) {
      for (const find of cfg.trainerFind) {
        if (!fullDescription2.includes(find)) { console.warn('  WARN trainer find missing:', slug, find.slice(0, 40)); continue; }
        const name = find.split(',')[0].replace(/^a /, '');
        fullDescription2 = fullDescription2.replace(find, find.replace(name, `<a href="/trainers/${trainerSlug}">${name}</a>`));
      }
    }

    const relatedLinks = cfg.related
      .map((s) => course.relatedFrom.find((r) => r.relatedCourse.slug === s))
      .filter(Boolean)
      .map((r) => `<a href="/courses/${r.relatedCourse.slug}">${r.relatedCourse.name}</a>`);
    if (relatedLinks.length) {
      fullDescription2 += `\n<h3>${cfg.relatedHeading}</h3>\n<p>${cfg.relatedIntro} ${relatedLinks.join(', ')}.</p>`;
    } else {
      console.warn('  WARN no related links resolved for', slug);
    }

    await prisma.course.update({ where: { slug }, data: { fullDescription1, fullDescription2 } });
    console.log('Updated', slug);
  }
}

main()
  .catch((e) => { console.error(e); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
