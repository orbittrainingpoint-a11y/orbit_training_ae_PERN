/**
 * Civil 3D course page (/courses/autocad-civil-3d-training-course-in-dubai), 18 Dec 2026.
 *  - New sections from the competitor gap check: the four practice projects, a Civil 3D vs
 *    AutoCAD table and the Autodesk certification path (facts from autodesk.com).
 *  - Three new FAQs on the same topics.
 *  - Unverified claims softened: a "BIM above AED 100 million" rule, named developers that
 *    "require" Civil 3D, and "most students book within the same week".
 * Title, H1 and URL are not touched.
 *
 *   node scripts/content-fix-09-civil-3d.js            # dry run
 *   node scripts/content-fix-09-civil-3d.js --apply
 * Each edit checks its anchor text first; nothing is written if any anchor is missing.
 * Safe to re-run: edits already applied are skipped.
 */
require('dotenv').config();
const { prisma } = require('@orbit/db');

const APPLY = process.argv.includes('--apply');
const SLUG = 'autocad-civil-3d-training-course-in-dubai';
const EXAM = 'https://www.autodesk.com/certification/all-certifications/civil-3d-infrastructure-design-professional';

const PROJECTS = `<h3>Projects You Will Build</h3>
<p>Every module feeds one of four practice projects, so you finish the course with drawings and models you can show an employer.</p>
<ol>
<li><strong>Existing-ground surface from survey data.</strong> Import a survey point file, organise it with point groups and description keys, add breaklines, and build a surface with contours, slope and elevation analysis.</li>
<li><strong>Road corridor with plan and profile sheets.</strong> Design a horizontal alignment and vertical profile, build a dual-carriageway corridor from assemblies, cut cross-sections, report cut-and-fill volumes, and produce plan/profile and section sheets.</li>
<li><strong>Plot grading and earthworks.</strong> Grade a site to target levels with grading objects, balance cut and fill, and lay out parcels with area reports.</li>
<li><strong>Storm and sanitary pipe network.</strong> Lay out gravity pipe networks with structures, check slopes and invert levels in profile, and add a pressure pipe layout for water supply.</li>
</ol>
<p>The projects are linked through data shortcuts, the same way a design team splits one infrastructure model between several engineers.</p>

`;

const VERSUS = `<h3>Civil 3D vs AutoCAD: What Changes</h3>
<p>Civil 3D includes the full AutoCAD toolset, so everything you know in AutoCAD still works. What it adds is design objects that are linked to each other:</p>
<table>
<thead><tr><th>Task</th><th>AutoCAD</th><th>Civil 3D</th></tr></thead>
<tbody>
<tr><td>Drawing objects</td><td>Lines, arcs and polylines</td><td>Surfaces, alignments, profiles, corridors and pipe networks</td></tr>
<tr><td>Survey data</td><td>Points drawn or inserted by hand</td><td>Point files imported with point groups and description keys</td></tr>
<tr><td>Design changes</td><td>Affected geometry is redrawn manually</td><td>Linked profiles, corridors and sections update automatically</td></tr>
<tr><td>Earthwork volumes</td><td>Calculated outside the drawing</td><td>Surface comparison and volume reports in the model</td></tr>
<tr><td>Drawing sheets</td><td>Layouts drawn view by view</td><td>Plan/profile and section sheets generated from the model</td></tr>
</tbody>
</table>
<p>If your work is general drafting, AutoCAD is enough. If you design roads, drainage, grading or land development, Civil 3D does that work in a fraction of the steps.</p>

`;

const CERT = `<h3>Autodesk Certification Path</h3>
<p>Autodesk's professional exam for this software is the <a href="${EXAM}" target="_blank" rel="noopener">Autodesk Certified Professional: Civil 3D for Infrastructure Design</a>. According to Autodesk, it is a 120-minute exam of 45 to 60 questions covering points and survey data, surfaces and grading, alignments, profiles and sections, corridors, pipe and pressure networks, and data management, and the certification is valid for three years.</p>
<p>The curriculum above covers each of those topics. Autodesk also recommends roughly 400 to 1,200 hours of real-world Civil 3D experience before taking the exam, so treat this 46-hour course as the starting point: most learners sit the exam after some months of project work. The exam is separate from our course and is booked through Autodesk; the certificate you receive from us is Orbit Training Center's KHDA-approved certificate of completion.</p>

`;

const FAQS_NEW = [
  { question: 'What is the difference between AutoCAD and Civil 3D?', answer: 'Civil 3D includes all of AutoCAD, and adds design objects for infrastructure work: surfaces built from survey points, alignments, profiles, corridors and pipe networks. These objects are linked, so when you change a survey point or a design level, the profiles, corridors, sections and volumes built from it update automatically. In AutoCAD you would redraw that geometry by hand.' },
  { question: 'What projects will I complete in the Civil 3D course?', answer: 'Four practice projects: an existing-ground surface built from survey data; a road corridor with plan/profile and cross-section sheets and cut-and-fill volumes; a site grading and earthworks layout with parcels; and a storm and sanitary pipe network with a pressure pipe layout for water supply.' },
  { question: 'Does this course prepare me for the Autodesk Civil 3D certification exam?', answer: 'The course covers every topic in Autodesk\'s Certified Professional: Civil 3D for Infrastructure Design exam: survey data, surfaces and grading, alignments, profiles, corridors, pipe networks and data management. Autodesk recommends roughly 400 to 1,200 hours of real project experience before the exam, so most learners take it after some months of work. The exam is booked separately through Autodesk; our certificate is a KHDA-approved certificate of completion.' },
];

// [find, replace] in fullDescription1. `find` may be a string or a RegExp; both must match exactly once.
const BODY = [
  ['All road and drainage designs submitted to Dubai Municipality for building permits must follow defined drawing standards — Civil 3D produces the compliant output these submissions require.',
    'Road and drainage drawings submitted to Dubai Municipality and RTA must follow their drawing standards, and Civil 3D can produce that output directly from the design model.'],
  ['This dynamic model is what makes Civil 3D the standard tool for',
    'This dynamic model is what makes Civil 3D one of the most widely used tools for'],
  ['Dubai Municipality mandates BIM-aligned documentation for projects above AED 100 million, and Civil 3D is the primary tool for infrastructure BIM submissions. Major project owners including RTA, Nakheel, Emaar Infrastructure, and Dubai South require Civil 3D-proficient engineers on active tenders.',
    'Dubai Municipality already requires BIM models for certain building types and sizes, and infrastructure design increasingly has to coordinate with them. Civil 3D is Autodesk\'s tool for the infrastructure side of that work.'],
  ['Dubai Municipality\'s requirement for BIM-aligned documentation on projects above AED 100 million has also pushed Civil 3D proficiency from a "nice to have" into a baseline requirement on active tenders from RTA, Nakheel, Emaar Infrastructure, and Dubai South.',
    'As more projects are delivered in BIM, infrastructure consultancies and contractors increasingly list Civil 3D among the skills they hire for.'],
  ['Given how consistently Dubai Municipality and RTA now specify Civil 3D proficiency on infrastructure tenders, booking that demo is a low-commitment way to see exactly what separates job-ready Civil 3D skills from a self-taught tutorial-level understanding, and most students who attend go on to book their preferred batch — in-person or online — within the same week.',
    'Booking the demo is a low-commitment way to see the difference between job-ready Civil 3D skills and a tutorial-level understanding before you choose an in-person or online batch.'],
  ['Employers including AECOM, Parsons, WSP, Atkins, and local engineering consultancies actively seek Civil 3D professionals.',
    'International and local engineering consultancies in the UAE regularly list Civil 3D in their job requirements.'],
  ['\n\n<h3>Who This Civil 3D Training Is For</h3>', `\n\n${PROJECTS}<h3>Who This Civil 3D Training Is For</h3>`],
  ['\n\n<h3>Career Paths</h3>', `\n\n${VERSUS}<h3>Career Paths</h3>`],
  ['\n\n<h3>Why Train at Orbit</h3>', `\n\n${CERT}<h3>Why Train at Orbit</h3>`],
];
const FAQ_FIX = [
  ['In Dubai, engineering consultants use Civil 3D to produce drawings for RTA road approvals, Dubai Municipality building permits, and infrastructure submissions for developers like Nakheel and Emaar. It is the standard tool for infrastructure BIM workflows on projects above AED 100 million under Dubai Municipality circular requirements.',
    'In Dubai, engineering consultants use Civil 3D to produce road, drainage and grading drawings for RTA and Dubai Municipality submissions and for master-developer infrastructure packages.'],
  ['a requirement Dubai Municipality\'s BIM circular mandates on projects above AED 100 million', 'which larger Dubai projects increasingly ask for'],
  ['Infrastructure consultancies form the core of Civil 3D hiring in Dubai — firms like AECOM, Parsons, WSP, and Atkins use it daily for road, drainage, and land development design across RTA, Dubai Municipality, and DEWA-commissioned projects. Master developers including Nakheel, Emaar Infrastructure, and Dubai South maintain in-house Civil 3D teams for the internal road networks, utility corridors, and grading design that connect their masterplan communities together.',
    'Infrastructure consultancies form the core of Civil 3D hiring in Dubai, using it for road, drainage and land development design on RTA, Dubai Municipality and DEWA projects. Master developers and their contractors also need Civil 3D skills for the internal road networks, utility corridors and grading that connect masterplan communities.'],
];

const once = (text, find) => (typeof find === 'string' ? text.split(find).length - 1 : (text.match(new RegExp(find.source, 'g')) || []).length);

(async () => {
  const c = await prisma.course.findUnique({ where: { slug: SLUG }, include: { faqs: { orderBy: { position: 'asc' } } } });
  if (!c) throw new Error('course not found');
  let html = c.fullDescription1;
  const problems = [];
  let edits = 0;
  for (const [find, to] of BODY) {
    // Already applied: the replacement's opening text is there (section inserts keep their anchor, so don't require it gone).
    if (html.includes(to.trim().slice(0, 60))) continue;
    const n = once(html, find);
    if (n !== 1) { problems.push(`body anchor found ${n}x: ${String(find).slice(0, 70)}`); continue; }
    html = html.replace(find, () => to); edits++;
  }
  let faqs = c.faqs.map((f) => ({ question: f.question, answer: f.answer }));
  for (const [find, to] of FAQ_FIX) {
    const hits = faqs.filter((f) => f.answer.includes(find));
    if (!hits.length) { if (!faqs.some((f) => f.answer.includes(to))) problems.push(`faq anchor missing: ${find.slice(0, 70)}`); continue; }
    if (hits.length > 1) { problems.push(`faq anchor in ${hits.length} answers: ${find.slice(0, 70)}`); continue; }
    hits[0].answer = hits[0].answer.replace(find, () => to); edits++;
  }
  // New questions go after the prerequisites question, so the practical ones come early.
  const missing = FAQS_NEW.filter((n) => !faqs.some((f) => f.question === n.question));
  if (missing.length) {
    const at = faqs.findIndex((f) => /experience before joining/i.test(f.question));
    faqs.splice(at < 0 ? faqs.length : at + 1, 0, ...missing); edits += missing.length;
  }
  if (problems.length) { console.log('STOP, nothing written:\n ' + problems.join('\n ')); process.exitCode = 1; return prisma.$disconnect(); }
  const words = (s) => s.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
  console.log(`${edits} edits; Read More ${words(c.fullDescription1)} -> ${words(html)} words; FAQs ${c.faqs.length} -> ${faqs.length}`);
  console.log((html.match(/<h3>[^<]*<\/h3>/g) || []).join('\n'));
  if (APPLY && edits) {
    await prisma.$transaction([
      prisma.course.update({ where: { id: c.id }, data: { fullDescription1: html } }),
      prisma.courseFaq.deleteMany({ where: { courseId: c.id } }),
      prisma.courseFaq.createMany({ data: faqs.map((f, position) => ({ courseId: c.id, position, ...f })) }),
    ]);
    const { revalidateTag, revalidatePath } = require('../src/lib/revalidate');
    await revalidateTag('courses');
    await revalidatePath(`/courses/${SLUG}`);
    try { await require('../src/lib/indexnow').submitIndexNow([`/courses/${SLUG}`]); } catch (e) { console.log('IndexNow:', e.message); }
    console.log('applied');
  }
  await prisma.$disconnect();
})();
