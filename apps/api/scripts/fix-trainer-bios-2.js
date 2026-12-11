require('dotenv').config();
const { prisma } = require('@orbit/db');

// Fills in the one trainer (Juraij) who was left with no bio after the first
// pass, sourced from the real "Under the guidance of Juraij V U..." blurbs
// embedded in his course pages plus his actual course-trainer assignments —
// and cleans up a couple of double-space / typo artifacts in the credentials
// chip text for Mukesh, Nishank and Juraij so every profile reads as polished
// as Karthikayan's, not just his.
const UPDATES = {
  'Juraij V U': {
    credentials: '6+ years of UAE experience, trained over 500 professionals in Web Development, React, and Full-Stack Frameworks.',
    bio: [
      'Juraij V U is a versatile web development and technology trainer with 6 years of hands-on experience and over 500 professionals trained at Orbit Training Center in Dubai. He covers an unusually broad span of the stack — from frontend fundamentals in HTML, CSS, and JavaScript through to full-stack frameworks including React.js, Node.js, PHP Laravel, Python Django, and the MERN stack — guiding learners from a single static page through to a fully functional multi-user web application with authentication and a working database.',
      "Beyond pure development, he trains on WordPress Development and UI/UX design in Figma — wireframing, auto layout, interactive prototyping, and design-system creation — giving students a practical bridge between design and code rather than treating the two as separate skills.",
      'His teaching portfolio also extends into data and productivity tools — Power BI, Advanced Excel, Data Analytics, and Microsoft Office — as well as a dedicated course on Freelancing, Agency Work, and Building Client Portfolios, reflecting his own experience helping students turn technical skills into paid client work after they finish training.',
      'Known for structuring every course around real, buildable projects rather than slides, Juraij approaches training with the same practical, outcomes-first focus he expects from his own code: clear, tested, and ready for real client or employer use.',
    ].join('\n'),
  },
  'Mukesh Raiya': {
    credentials: '15+ years of UAE experience, trained over 500 professionals in Revit, AutoCAD, and BIM.',
  },
  'Nishank Kumar': {
    credentials: '6+ years of UAE experience, trained over 500 professionals in Revit, AutoCAD, and BIM.',
  },
};

async function main() {
  for (const [name, data] of Object.entries(UPDATES)) {
    const trainer = await prisma.trainer.findFirst({ where: { name } });
    if (!trainer) { console.log(`SKIP (not found): ${name}`); continue; }
    await prisma.trainer.update({ where: { id: trainer.id }, data });
    console.log(`updated: ${name}`);
  }

  const final = await prisma.trainer.findMany({ orderBy: { name: 'asc' } });
  console.log('\nFinal state:');
  for (const t of final) {
    console.log(`- ${t.name} | bioLen=${t.bio?.length || 0} | credentials="${t.credentials}"`);
  }
}

main()
  .catch((e) => { console.error(e); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
