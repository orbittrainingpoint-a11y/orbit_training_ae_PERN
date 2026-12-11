require('dotenv').config();
const { prisma } = require('@orbit/db');

// Batch 1/10 — content-quality fixes (internal/external links, heading structure,
// sentence-splitting) for autocad-electrical-course. webDescription stays plain
// text (its renderer doesn't parse HTML — see courses/[slug]/page.jsx); all link/
// heading work goes into fullDescription1/2, which already render via
// dangerouslySetInnerHTML in ReadMoreSection, so this is purely a content edit —
// no component/template changes, zero risk to the other 114 courses.

const webDescription = `AutoCAD Electrical training at Orbit Training Centre equips electrical engineers, MEP designers, and instrumentation professionals with the skills to design, annotate, and produce complete electrical CAD drawings using Autodesk's AutoCAD Electrical software. This course covers the full AutoCAD Electrical toolset, from schematic creation through panel layout, wire numbering, PLC integration, and bill of materials generation. Led by Mukesh Raiya, CAD and engineering software trainer with 11 years of UAE experience and over 1,000 professionals trained, certification is KHDA-aligned and recognised by UAE employers.

Sessions run across 30–40 hours in small batches of 5–8 or one-to-one format. Participants draft a complete single-line diagram and distribution board layout for a Dubai commercial building to DEWA drawing submission standards. This produces construction-ready electrical documentation. The course suits both new engineers building from basics and experienced professionals adding AutoCAD Electrical to their existing AutoCAD 2D skills. Certification prepares you for roles including Electrical Draftsman, MEP CAD Engineer, and Electrical Design Technician in Dubai.`;

const fullDescription1 = `<h3>What Is AutoCAD Electrical?</h3>
<p><a href="https://www.autodesk.com/products/autocad-electrical/overview" target="_blank" rel="noopener noreferrer">AutoCAD Electrical</a> is a specialist version of Autodesk's AutoCAD software designed for electrical control system design, schematic drafting, and panel layout documentation. Unlike standard AutoCAD, it includes a dedicated electrical symbol library, automated wire numbering, cross-referencing tools, PLC I/O drawings, and bill of materials generation. All of this is built to reduce manual drafting time and eliminate wiring errors. In Dubai, AutoCAD Electrical is used by MEP consultancies, building services contractors, and industrial automation firms to produce electrical drawing sets that meet DEWA submission standards and IEC/BS electrical codes. AutoCAD Electrical course training at Orbit equips professionals to produce construction-ready electrical documentation for residential, commercial, and industrial projects across the UAE.</p>`;

const LINK_REPLACEMENTS = [
  {
    find: 'Led by Mukesh Raiya, CAD and engineering software trainer with 11 years of UAE experience and over 1,000 professionals trained, this course covers',
    replace: 'Led by <a href="/trainers/mukesh-raiya">Mukesh Raiya</a>, CAD and engineering software trainer with 11 years of UAE experience and over 1,000 professionals trained, this course covers',
  },
  {
    find: 'Mukesh Raiya, CAD and engineering software trainer with 11 years of UAE training experience, has trained over 1,000 professionals at Orbit Training Centre across AutoCAD, Revit, STAAD Pro, and related engineering software disciplines',
    replace: '<a href="/trainers/mukesh-raiya">Mukesh Raiya</a>, CAD and engineering software trainer with 11 years of UAE training experience, has trained over 1,000 professionals at Orbit Training Centre across AutoCAD, <a href="/courses/revit-architecture-training-course-dubai">Revit</a>, <a href="/courses/staad-pro-course">STAAD Pro</a>, and related engineering software disciplines',
  },
];

const RELATED_COURSES_PARAGRAPH = `
<h3>Related Engineering CAD Courses at Orbit</h3>
<p>Many AutoCAD Electrical students also build out adjacent CAD skills: <a href="/courses/autocad-civil-3d-training-course-in-dubai">AutoCAD Civil 3D</a> for infrastructure and site design work, <a href="/courses/autocad-mep-course-in-dubai">AutoCAD MEP</a> for mechanical and plumbing documentation alongside electrical, and <a href="/courses/fusion-360-training-course-in-dubai">Fusion 360</a> for 3D mechanical design. Combining AutoCAD Electrical with one of these gives MEP and industrial engineers a broader documentation skillset that Dubai consultancies increasingly look for in a single hire.</p>`;

async function main() {
  const course = await prisma.course.findUnique({ where: { slug: 'autocad-electrical-course' } });
  if (!course) throw new Error('Course not found');

  let fullDescription2 = course.fullDescription2 || '';
  for (const { find, replace } of LINK_REPLACEMENTS) {
    if (!fullDescription2.includes(find)) {
      console.warn('WARNING: link-target text not found, skipping:', find.slice(0, 60));
      continue;
    }
    fullDescription2 = fullDescription2.replace(find, replace);
  }
  fullDescription2 += RELATED_COURSES_PARAGRAPH;

  await prisma.course.update({
    where: { slug: 'autocad-electrical-course' },
    data: { webDescription, fullDescription1, fullDescription2 },
  });
  console.log('Updated autocad-electrical-course.');
}

main()
  .catch((e) => { console.error(e); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
