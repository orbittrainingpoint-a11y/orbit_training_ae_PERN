require('dotenv').config();
const { prisma } = require('@orbit/db');

// Batch 2, group 2/2 — 5 lower-quality courses (generic/keyword-stuffed intro
// copy, no trainer assigned). Rewrote webDescription + fullDescription1 into
// natural prose (no fabricated stats, since none were verified for these
// specific pages), added headings, and linked to real related courses.

const DATA = {
  'accounting-course-in-dubai': {
    webDescription: `Orbit Training Centre's Accounting course covers bookkeeping, financial statement preparation, and tax basics for both complete beginners and working professionals looking to formalise their skills. Training is project-based, so you work through real bookkeeping and reporting tasks rather than just theory, and the course includes a free in-person demo session before you commit.

By the end of the course, you will be comfortable preparing financial statements and handling day-to-day bookkeeping and tax documentation, backed by an Orbit Training Centre certificate recognised across Dubai's finance and business sector.`,
    fullDescription1: `<h3>What You Will Learn in This Accounting Course</h3>
<p>The course takes you from core bookkeeping and double-entry fundamentals through to financial statement preparation and tax documentation, with every module built around real tasks rather than abstract theory. You will work with spreadsheets and accounting software side by side, so the skills transfer directly to a real finance or bookkeeping role.</p>`,
    related: ['advance-excel-course-in-dubai', 'quickbooks-accounting-course-in-dubai', 'microsoft-office-advance-course'],
    relatedHeading: 'Related Finance &amp; Office Courses at Orbit',
    relatedIntro: 'Accounting students often pair this course with',
  },
  'adobe-indesign-course-in-dubai': {
    webDescription: `Adobe InDesign training at Orbit Training Centre covers Adobe's professional desktop-publishing software, used across Dubai's advertising agencies, publishers, and marketing teams to produce brochures, magazines, and digital publications. The course takes you from the basics of document setup through to working with master pages, grids, typography, and interactive PDFs.

Sessions are available both in person in Dubai and live online, so you can choose the format that suits your schedule. By the end of the course, you complete real publication-style projects and receive a professional InDesign certificate to support your work in publishing, marketing, or graphic design.`,
    fullDescription1: `<h3>What Is Adobe InDesign?</h3>
<p><a href="https://www.adobe.com/products/indesign.html" target="_blank" rel="noopener noreferrer">Adobe InDesign</a> is Adobe's professional page-layout and desktop-publishing software, used to design brochures, magazines, advertisements, and eBooks with precise control over typography, grids, and images. It is a standard tool for designers, publishers, and marketers producing both print and digital media. This course covers the complete InDesign workflow, from master pages and grids through to interactive PDFs, so you can take a publication from a blank document to a finished, print-ready file.</p>`,
    related: ['illustrator-course-in-dubai', 'photoshop-course-in-dubai', 'graphic-design-training-in-dubai'],
    relatedHeading: 'Related Design Courses at Orbit',
    relatedIntro: 'InDesign is commonly paired with',
  },
  'adobe-xd-course-in-dubai': {
    webDescription: `Adobe XD training at Orbit Training Centre teaches interface and user-experience design using one of the most widely used tools for designing responsive websites and mobile apps. You will learn to build wireframes, interactive prototypes, and design systems, covering typography, colour, layout, and interaction design along the way.

The course includes both theory and hands-on practice on real design problems, including how to hand off a finished design to a development team. By the end, you will have a professional portfolio piece and an Orbit Training Centre certificate to support your design career.`,
    fullDescription1: `<h3>What Is Adobe XD?</h3>
<p><a href="https://www.adobe.com/products/xd.html" target="_blank" rel="noopener noreferrer">Adobe XD</a> is a professional UI/UX design tool used to design wireframes, interactive prototypes, and complete design systems for websites and mobile apps. This course covers the full design workflow, from early wireframes through to high-fidelity, interactive prototypes, and how to communicate a finished design clearly to a development team.</p>`,
    related: ['figma-ui-ux-course-in-dubai', 'canva-course-in-dubai', 'webflow-development-course-in-dubai'],
    relatedHeading: 'Related UI/UX &amp; Web Courses at Orbit',
    relatedIntro: 'Adobe XD pairs well with',
  },
  'after-effects-course': {
    webDescription: `After Effects training at Orbit Training Centre covers motion graphics, visual effects, and animation for both beginners and working creative professionals. Training is project-based, so you build a real portfolio of animation and VFX work rather than just following along with demonstrations.

Classes run in small groups with direct coaching from the trainer, and the course prepares you for Adobe Certification alongside the practical skills themselves. It is a direct fit for students, working professionals, and freelancers looking to move into Dubai's creative and media production industry.`,
    fullDescription1: `<h3>What Is Adobe After Effects?</h3>
<p><a href="https://www.adobe.com/products/aftereffects.html" target="_blank" rel="noopener noreferrer">Adobe After Effects</a> is the industry-standard software for motion graphics, visual effects, and animation, used across advertising, film, and social media content production. This course takes you from the fundamentals of keyframing and compositing through to advanced VFX techniques, building a portfolio of real animation and effects work along the way.</p>`,
    related: ['illustrator-course-in-dubai', 'graphic-design-training-in-dubai', 'adobe-indesign-course-in-dubai'],
    relatedHeading: 'Related Creative Courses at Orbit',
    relatedIntro: 'After Effects is commonly paired with',
  },
  'ai-llm-course-in-dubai': {
    webDescription: `Orbit Training Centre's AI LLM course covers large language models from fundamental concepts through to practical application, for professionals who want to work with this technology rather than just understand it in theory. Training is project-based, covering hands-on use cases across technical analysis, automation, and content workflows.

The course suits professionals across government, fintech, healthcare, and education looking to apply LLM tools in their own field, and finishes with an Orbit Training Centre certificate recognised by UAE employers.`,
    fullDescription1: `<h3>What Are Large Language Models?</h3>
<p>Large Language Models (LLMs) are AI systems trained on large volumes of text to understand and generate natural language, powering tools like chatbots, writing assistants, and automated analysis systems. This course covers how LLMs work and how to apply them practically — prompting, automation, and integrating LLM tools into real workflows — rather than treating the subject as purely theoretical.</p>`,
    related: ['ai-prompt-engineering-course', 'chat-gpt-course-in-dubai', 'power-bi-course'],
    relatedHeading: 'Related AI Courses at Orbit',
    relatedIntro: 'This course pairs well with',
  },
};

async function main() {
  for (const [slug, cfg] of Object.entries(DATA)) {
    const course = await prisma.course.findUnique({
      where: { slug },
      include: { relatedFrom: { include: { relatedCourse: true } } },
    });
    if (!course) { console.log('SKIP (not found):', slug); continue; }

    const relatedLinks = cfg.related
      .map((s) => course.relatedFrom.find((r) => r.relatedCourse.slug === s))
      .filter(Boolean)
      .map((r) => `<a href="/courses/${r.relatedCourse.slug}">${r.relatedCourse.name}</a>`);

    let fullDescription2 = course.fullDescription2 || '';
    if (relatedLinks.length) {
      fullDescription2 += `\n<h3>${cfg.relatedHeading}</h3>\n<p>${cfg.relatedIntro} ${relatedLinks.join(', ')}.</p>`;
    } else {
      console.warn('  WARN no related links resolved for', slug);
    }

    await prisma.course.update({
      where: { slug },
      data: {
        webDescription: cfg.webDescription,
        fullDescription1: cfg.fullDescription1,
        fullDescription2,
      },
    });
    console.log('Updated', slug);
  }
}

main()
  .catch((e) => { console.error(e); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
