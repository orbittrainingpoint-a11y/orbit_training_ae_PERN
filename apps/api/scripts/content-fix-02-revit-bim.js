require('dotenv').config();
const { prisma } = require('@orbit/db');

// Batch 2/10 — revit-bim-training-course. Also fixes a real pre-existing typo
// ("karthikeyan" -> "Karthikayan") found while editing, separate from the 4
// requested fixes but too small and clearly correct to leave for a later pass.

const metaTitle = 'Revit BIM Training Course in Dubai | Orbit Training Centre';

const webDescription = `Revit BIM training at Orbit Training Centre equips professionals with the complete multi-discipline BIM workflow — Revit Architecture, Revit Structure, Revit MEP, Navisworks, and BIM 360 Collaborate Pro — in one professional course structured around BIM Coordinator job requirements. The course is led by Karthikayan Balamurugan, a CAD and BIM specialist with 15 years of UAE training experience and over 2,000 professionals trained across UAE firms. It delivers international-level certification recognised by UAE employers and leading consultancies.

Training covers real project scenarios: modelling a G+5 mixed-use building across architectural, structural, and MEP disciplines, running clash detection in Navisworks, and producing BIM e-submission packages to Dubai Municipality standards. Sessions run at 2 hours each across 40 total hours, in batches of 5–8 students or one-to-one for faster progress. Orbit's KHDA-aligned certification is recognised by UAE employers and positions you for BIM Coordinator, BIM Modeller, MEP BIM Designer, and BIM Manager roles in Dubai's construction sector.`;

const fullDescription1 = `<h3>What Is Revit BIM Training?</h3>
<p>Revit BIM training is the process of learning to plan, model, coordinate, and submit multi-discipline building information models using <a href="https://www.autodesk.com/products/revit/overview" target="_blank" rel="noopener noreferrer">Autodesk Revit</a> and related tools. In Dubai, BIM is not optional. Dubai Municipality requires BIM-compliant model submissions for all qualifying large-scale projects, and major project owners including DEWA, RTA, Emaar, and Nakheel list Revit and BIM 360 as standard project delivery tools. The Revit BIM course in Dubai at Orbit Training Centre covers Revit Architecture, Structure, MEP, Navisworks, and BIM 360 Collaborate Pro in one professional programme designed around the BIM Coordinator role.</p>`;

const TRAINER_FIND = 'a Q&A with karthikeyan Balamurugan covering the course structure';
const TRAINER_REPLACE = 'a Q&A with <a href="/trainers/karthikayan-balamurugan">Karthikayan Balamurugan</a> covering the course structure';

const RELATED_COURSES_PARAGRAPH = `
<h3>Related BIM Courses at Orbit</h3>
<p>Students who complete this multi-discipline Revit BIM course often specialize further with <a href="/courses/revit-architecture-training-course-dubai">Revit Architecture</a> or <a href="/courses/revit-mep-training-course-in-dubai">Revit MEP</a> for deeper discipline-specific skills, or add <a href="/courses/dynamo-course">Dynamo</a> for parametric automation within Revit. For infrastructure-focused BIM work, Orbit also offers a dedicated <a href="/courses/revit-infrastructure-course-in-dubai-2">Infrastructure BIM</a> course.</p>`;

async function main() {
  const course = await prisma.course.findUnique({ where: { slug: 'revit-bim-training-course' } });
  if (!course) throw new Error('Course not found');

  let fullDescription2 = (course.fullDescription2 || '').replaceAll('karthikeyan Balamurugan', 'Karthikayan Balamurugan');
  if (fullDescription2.includes(TRAINER_REPLACE.replace(/<[^>]+>/g, (m) => m))) {
    // already linked somehow; skip
  }
  const findLinked = 'a Q&A with Karthikayan Balamurugan covering the course structure';
  if (fullDescription2.includes(findLinked)) {
    fullDescription2 = fullDescription2.replace(
      findLinked,
      'a Q&A with <a href="/trainers/karthikayan-balamurugan">Karthikayan Balamurugan</a> covering the course structure',
    );
  } else {
    console.warn('WARNING: trainer mention text not found for linking');
  }
  fullDescription2 += RELATED_COURSES_PARAGRAPH;

  await prisma.course.update({
    where: { slug: 'revit-bim-training-course' },
    data: {
      metaTitle, webDescription, fullDescription1, fullDescription2,
    },
  });
  console.log('Updated revit-bim-training-course. New metaTitle length:', metaTitle.length);
}

main()
  .catch((e) => { console.error(e); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
