require('dotenv').config();
const { prisma } = require('@orbit/db');

// Batch 4/10 — python-course-in-dubai.

const metaTitle = 'Python Programming Course in Dubai | Orbit Training Centre';

const fullDescription1 = `<h3>What Is Python?</h3>
<p><a href="https://www.python.org/" target="_blank" rel="noopener noreferrer">Python</a> is a general-purpose, high-level programming language used across software development, data analysis, automation, artificial intelligence, and machine learning. In Dubai and across the UAE, Python has become the default language for AI and data projects across finance, healthcare, logistics, e-commerce, and government tech. The UAE National AI Strategy 2031 has pushed Python skills into the core requirements for hundreds of roles across Emirati organisations and multinational companies operating in the region. Python course training at Orbit in Dubai equips you with the coding skills to move into developer, analyst, or automation roles in this market.</p>`;

const RELATED_COURSES_PARAGRAPH = `
<h3>Related Programming Courses at Orbit</h3>
<p>Python students commonly branch into web development with <a href="/courses/node-js-course-in-dubai">Node.js</a> or <a href="/courses/php-laravel-course-in-dubai">PHP Laravel</a>, or build on their foundations with <a href="/courses/c-course">Professional C++ Programming</a>. For those exploring newer AI-assisted development workflows, Orbit also offers <a href="/courses/vibe-coding-course">Vibe Coding</a>.</p>`;

async function main() {
  const course = await prisma.course.findUnique({ where: { slug: 'python-course-in-dubai' } });
  if (!course) throw new Error('Course not found');

  let fullDescription2 = (course.fullDescription2 || '')
    .replace(
      'Juraij V U, trainer at Orbit Training Centre with 6 years of experience',
      '<a href="/trainers/juraij-v-u">Juraij V U</a>, trainer at Orbit Training Centre with 6 years of experience',
    )
    .replace(
      "Orbit's Python course is taught by Juraij V U, a trainer with 6 years of experience",
      "Orbit's Python course is taught by <a href=\"/trainers/juraij-v-u\">Juraij V U</a>, a trainer with 6 years of experience",
    );
  fullDescription2 += RELATED_COURSES_PARAGRAPH;

  await prisma.course.update({
    where: { slug: 'python-course-in-dubai' },
    data: { metaTitle, fullDescription1, fullDescription2 },
  });
  console.log('Updated python-course-in-dubai. New metaTitle length:', metaTitle.length);
}

main()
  .catch((e) => { console.error(e); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
