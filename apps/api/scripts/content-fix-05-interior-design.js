require('dotenv').config();
const { prisma } = require('@orbit/db');

// Batch 5/10 — interior-design-training-course-in-dubai. This page's intro
// copy (webDescription + fullDescription1) was noticeably older/keyword-stuffed
// compared to the other courses in this batch ("interior design short course
// options, focusing on professional interior design course elements like
// interior lighting design course modules" etc.) — rewritten to natural prose
// at the same quality bar as the rest of the catalogue, while keeping every
// factual claim (SketchUp, 3-month duration, certificate, civil-engineer
// pivot angle) intact. No trainer is assigned to this course yet (a separate,
// already-flagged gap), so there's no trainer mention to link here.

const metaTitle = 'Interior Design Course in Dubai | Orbit Training Centre';

const webDescription = `Interior design training at Orbit Training Centre is a 3-month, hands-on course for anyone looking to build a career designing residential, commercial, or hospitality spaces in Dubai. You will work directly in SketchUp and other industry-standard design tools, building real project files rather than just following along with theory. The course is a popular pivot path for civil engineers moving into design, as well as a direct entry point for complete beginners.

Training covers design principles, colour theory, sustainable design practices, interior lighting design, and project management skills, so you finish able to run a design project end to end rather than just producing concept sketches. On completion, you receive an Orbit Training Centre certificate recognised across Dubai's design and fit-out industry.`;

const fullDescription1 = `<h3>What You Gain From This Interior Design Course</h3>
<p>This course gives you a solid foundation in design principles so you can create spaces that are both visually appealing and genuinely functional, not just decorative. By the end, you will be comfortable mastering the core software tools the industry runs on, applying colour theory with intent, and managing a design project from brief to handover.</p>
<p>Whether you are a complete beginner or a civil engineer looking to pivot into design, the course stays practical throughout. You will integrate sustainable design practices, explore interior lighting design, and use <a href="https://www.sketchup.com/" target="_blank" rel="noopener noreferrer">SketchUp</a> for 3D modelling on real project briefs. You finish with a recognised certificate that strengthens your employability across Dubai's design market.</p>`;

const RELATED_COURSES_PARAGRAPH = `
<h3>Continue Your Interior Design Path at Orbit</h3>
<p>Graduates who want to go further often continue with the <a href="/courses/interior-design-certified-diploma-course-dubai">Interior Design Diploma</a> for a deeper, more advanced qualification, or add <a href="/courses/sketch-ui-ux-course">Sketch UI &amp; UX</a> and <a href="/courses/adobe-xd-course-in-dubai">Adobe XD</a> to branch into digital product and presentation design.</p>`;

async function main() {
  const course = await prisma.course.findUnique({ where: { slug: 'interior-design-training-course-in-dubai' } });
  if (!course) throw new Error('Course not found');

  const fullDescription2 = (course.fullDescription2 || '') + RELATED_COURSES_PARAGRAPH;

  await prisma.course.update({
    where: { slug: 'interior-design-training-course-in-dubai' },
    data: {
      metaTitle, webDescription, fullDescription1, fullDescription2,
    },
  });
  console.log('Updated interior-design-training-course-in-dubai. New metaTitle length:', metaTitle.length);
}

main()
  .catch((e) => { console.error(e); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
