require('dotenv').config();
const { prisma } = require('@orbit/db');

// Batch 6/10 — quantity-surveying-course. Already good quality/structure/title
// length; adds trainer links, an external link, and related-course links.

const fullDescription1Addition = `<h3>What Is Quantity Surveying?</h3>\n`;

const RELATED_COURSES_PARAGRAPH = `
<h3>Related Construction &amp; Structural Courses at Orbit</h3>
<p>Quantity surveyors working closely with structural teams often add <a href="/courses/staad-pro-course">STAAD Pro</a> or <a href="/courses/sap2000-course">SAP2000</a> for structural analysis literacy, <a href="/courses/primavera-course-in-dubai-2">Primavera P6</a> for project scheduling, or <a href="/courses/autocad-civil-3d-training-course-in-dubai">AutoCAD Civil 3D</a> for site and infrastructure measurement work.</p>`;

async function main() {
  const course = await prisma.course.findUnique({ where: { slug: 'quantity-surveying-course' } });
  if (!course) throw new Error('Course not found');

  const fullDescription1 = fullDescription1Addition + (course.fullDescription1 || '')
    .replace(
      "AutoCAD Quantity Takeoff.</p>",
      "<a href=\"https://www.rics.org/\" target=\"_blank\" rel=\"noopener noreferrer\">RICS</a>-aligned measurement standards, PlanSwift, and AutoCAD Quantity Takeoff.</p>",
    );

  let fullDescription2 = (course.fullDescription2 || '')
    .replace(
      'Mukesh Raiya, trainer at Orbit Training Centre with 11 years of UAE training experience, has trained over 1,000 professionals across AutoCAD, Revit, S',
      '<a href="/trainers/mukesh-raiya">Mukesh Raiya</a>, trainer at Orbit Training Centre with 11 years of UAE training experience, has trained over 1,000 professionals across AutoCAD, Revit, S',
    )
    .replace(
      'Quantity Surveying course is taught by Mukesh Raiya, a trainer with 11 years of UAE training experience',
      'Quantity Surveying course is taught by <a href="/trainers/mukesh-raiya">Mukesh Raiya</a>, a trainer with 11 years of UAE training experience',
    );
  fullDescription2 += RELATED_COURSES_PARAGRAPH;

  await prisma.course.update({
    where: { slug: 'quantity-surveying-course' },
    data: { fullDescription1, fullDescription2 },
  });
  console.log('Updated quantity-surveying-course.');
}

main()
  .catch((e) => { console.error(e); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
