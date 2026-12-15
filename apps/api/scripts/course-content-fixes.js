/* Course content fixes from the course-page audit (Dec 2026).
 *
 * 1. Invented trainer names ("Ananya Mathur", "Arjun Menon", "Deepak Suresh")
 *    in the "Why Orbit…" paragraph are replaced by the trainer actually
 *    assigned to the course, with only the figures on that trainer's profile.
 * 2. Trainer figures in course text that disagree with the trainer profile.
 * 3. Markdown bold left in HTML (figma).
 *
 * Usage: node scripts/course-content-fixes.js [--apply]
 * Idempotent: a second run finds nothing to change.
 */
require('dotenv').config();
const { prisma } = require('@orbit/db');

const APPLY = process.argv.includes('--apply');

const ahmed = (what) =>
  `taught by <a href="/trainers/ahmed-ali">Ahmed Ali</a>, Orbit's ${what} trainer, with 8 years of experience in digital marketing, AI tools and creative design.`;

const FIXES = [
  // --- invented trainers -> assigned trainer -----------------------------------
  ...[
    ['e-commerce-marketing', 'a digital marketing trainer', 'e-commerce, social media, and SEO'],
    ['canva-course-in-dubai', 'a digital marketing and content design trainer', 'social media, content design, and digital marketing'],
    ['search-engine-optimization-training', 'a digital marketing trainer', 'SEO, social media, and e-commerce marketing'],
    ['social-media-optimization-course', 'a digital marketing trainer', 'social media, SEO, and e-commerce marketing'],
    ['social-media-marketing-course', 'a digital marketing trainer', 'social media, SEO, and e-commerce marketing'],
  ].map(([slug, role, areas]) => ({
    slug,
    find: `taught by Ananya Mathur, ${role} with 8 years of experience who has trained over 700 professionals across ${areas} disciplines at Orbit Training Center.`,
    replace: ahmed('digital marketing, AI and creative design'),
  })),
  {
    slug: 'esri-arcgis-course',
    find: "taught by Arjun Menon, a GIS and spatial data trainer bringing over 10 years of Dubai project experience across urban planning, utility infrastructure, and environmental GIS work. This direct project background means the course's UAE-focused exercises",
    replace: "taught by <a href=\"/trainers/mukesh-raiya\">Mukesh Raiya</a>, Orbit's BIM, GIS, structural and infrastructure design trainer, with 11 years of training experience and more than 1,000 candidates trained at Orbit Training Center. The course's UAE-focused exercises",
  },
  {
    slug: 'esri-arcgis-course',
    find: 'reflect genuine regional GIS practice rather than generic international case studies adapted after the fact.',
    replace: 'reflect regional GIS practice rather than generic international case studies.',
  },
  {
    slug: 'creo-parametric-course',
    find: "taught by Deepak Suresh, a mechanical design trainer with over 12 years of experience working with Creo Parametric on major UAE projects, who regularly consults with local manufacturing companies to keep the curriculum aligned with real industry practice rather than a generic international syllabus. This direct project background ensures the course's UAE-focused exercises",
    replace: "taught by <a href=\"/trainers/satayam-jangid\">Satayam Jangid</a>, Orbit's mechanical CAD design trainer, with 7 years of experience in mechanical CAD and 3D parametric design. The course's UAE-focused exercises",
  },

  // --- trainer figures that disagree with the profile --------------------------
  // Shabeer Ismail: over 15 years, more than 1,000 trained.
  { slug: 'ccna-course-in-dubai', find: /(?:over )?11 years of UAE (?:training )?experience/g, replace: 'over 15 years of experience' },
  { slug: 'cctv-training-in-dubai', find: /(?:over )?11 years of UAE (?:training )?experience/g, replace: 'over 15 years of experience' },
  // Arabic text for the same trainer (Shabeer Ismail).
  { slug: 'ccna-course-in-dubai', find: 'بخبرة 11 عاماً', replace: 'بخبرة تزيد على 15 عاماً' },
  { slug: 'ccna-course-in-dubai', find: 'درّب أكثر من 2,000 محترف في الشبكات', replace: 'درّب أكثر من 1,000 محترف في الشبكات' },
  { slug: 'cctv-training-in-dubai', find: 'بخبرة 11 عاماً', replace: 'بخبرة تزيد على 15 عاماً' },
  { slug: 'ccna-200-301-exam-preparation-course-dubai', find: '2,000+ professionals trained', replace: '1,000+ professionals trained' },
  // Nishank Kumar: 6+ years, over 500 trained.
  {
    slug: 'photoshop-course-in-dubai',
    find: 'Led by our experienced design faculty, with over 11 years of UAE training experience and 1,000+ professionals trained across',
    replace: 'Led by <a href="/trainers/nishank-kumar">Nishank Kumar</a>, a trainer with over 6 years of experience and more than 500 professionals trained across',
  },
  {
    slug: 'photoshop-course-in-dubai',
    find: /Nishank Kumar and Orbit[’']s design faculty bring 11 years of UAE training experience and have trained over 2,000 professionals/g,
    replace: 'Nishank Kumar brings over 6 years of training experience and has trained more than 500 professionals',
  },
  { slug: 'tekla-structure-training-in-dubai', find: 'over 1500 professionals trained', replace: 'over 500 professionals trained' },
  // Karthikayan Balamurugan: 15+ years, over 2,000 trained.
  {
    slug: '3ds-max-training-course-in-dubai',
    find: 'with 15 years of UAE experience and over 1,000 professionals trained',
    replace: 'with over 15 years of experience and more than 2,000 professionals trained',
  },

  // --- markdown left in HTML ----------------------------------------------------
  { slug: 'figma-ui-ux-course-in-dubai', find: /\*\*([^*<>\n]{1,80})\*\*/g, replace: '<strong>$1</strong>' },
  // --- second pass: items from the Grok course audit (15 Dec) -------------------
  {
    slug: 'solar-technician-training-course',
    find: 'Delivered by Nishan Kumar — a Networking and Solar trainer with 15 years of experience who has trained over 1,000 professionals at Orbit',
    replace: 'Delivered by <a href="/trainers/shabeer-ismail">Shabeer Ismail</a> — a networking and solar trainer with over 15 years of experience who has trained more than 1,000 professionals at Orbit',
  },
  { slug: 'rhino-course-in-dubai', find: 'Kathikayan Balamurugan', replace: 'Karthikayan Balamurugan' },
  { slug: 'adobe-xd-course-in-dubai', find: 'so that you can can create', replace: 'so that you can create' },
  { slug: 'search-engine-optimization-training', find: 'even if you dont have', replace: "even if you don't have" },
  { slug: 'esri-arcgis-course', find: "Dubai's GIS positions></li>", replace: "Dubai's GIS positions</li>" },
  {
    slug: 'vue-js-course-in-dubai',
    find: 'you have the globally accredited Vue.js Development certification which creates opportunities for employment not only in Dubai, but everywhere in the world.',
    replace: 'you receive a KHDA-approved certificate in Vue.js Development, which supports job applications in Dubai and beyond.',
  },
  { slug: 'social-media-marketing-course', find: 'an internationally accredited certificate', replace: 'a KHDA-approved certificate' },
  { slug: 'social-media-marketing-course', find: 'an accredited international certificate', replace: 'a KHDA-approved certificate' },
  {
    slug: 'autocad-civil-3d-training-course-in-dubai',
    find: 'and is KHDA-certified, giving your completion certificate standing with',
    replace: 'and completion earns a KHDA-approved certificate, which gives it standing with',
  },
  {
    slug: 'revit-courses',
    find: 'links directly to the full course page for detailed curriculum, pricing, and enrolment.',
    replace: 'links directly to the full course page for detailed curriculum and enrolment.',
  },
];

const TEXT_FIELDS = [
  'heroDescription', 'mobileDescription', 'webDescription', 'fullDescription1', 'fullDescription2',
  'metaTitle', 'metaDescription',
];

function applyOne(text, fix) {
  if (typeof text !== 'string' || !text) return { text, n: 0 };
  if (typeof fix.find === 'string') {
    const n = text.split(fix.find).length - 1;
    return { text: n ? text.split(fix.find).join(fix.replace) : text, n };
  }
  const n = (text.match(fix.find) || []).length;
  return { text: n ? text.replace(fix.find, fix.replace) : text, n };
}

(async () => {
  // Make sure the trainers named in the replacements are the ones assigned.
  const expect = {
    'e-commerce-marketing': 'ahmed-ali', 'canva-course-in-dubai': 'ahmed-ali',
    'search-engine-optimization-training': 'ahmed-ali', 'social-media-optimization-course': 'ahmed-ali',
    'social-media-marketing-course': 'ahmed-ali', 'esri-arcgis-course': 'mukesh-raiya',
    'creo-parametric-course': 'satayam-jangid', 'photoshop-course-in-dubai': 'nishank-kumar',
    'ccna-course-in-dubai': 'shabeer-ismail', 'cctv-training-in-dubai': 'shabeer-ismail',
    'ccna-200-301-exam-preparation-course-dubai': 'shabeer-ismail',
    'tekla-structure-training-in-dubai': 'nishank-kumar', 'solar-technician-training-course': 'shabeer-ismail', '3ds-max-training-course-in-dubai': 'karthikayan-balamurugan',
  };

  const slugs = [...new Set(FIXES.map((f) => f.slug))];
  const courses = await prisma.course.findMany({
    where: { slug: { in: slugs } },
    include: { faqs: true, translations: true, courseTrainers: { include: { trainer: true } } },
  });
  const bySlug = Object.fromEntries(courses.map((c) => [c.slug, c]));

  let problems = 0;
  for (const [slug, tSlug] of Object.entries(expect)) {
    const c = bySlug[slug];
    if (!c) { console.log('MISSING course', slug); problems++; continue; }
    const assigned = c.courseTrainers.map((t) => t.trainer.slug);
    if (!assigned.includes(tSlug)) { console.log('TRAINER MISMATCH', slug, 'assigned', assigned, 'expected', tSlug); problems++; }
  }
  if (problems) { console.log('Stopping: fix the above first.'); process.exit(1); }

  let total = 0;
  const touched = [];
  for (const c of courses) {
    const fixes = FIXES.filter((f) => f.slug === c.slug);
    const courseData = {};
    const faqUpdates = [];
    const trUpdates = [];

    for (const field of TEXT_FIELDS) {
      let t = c[field];
      for (const f of fixes) { const r = applyOne(t, f); if (r.n) { t = r.text; total += r.n; console.log(c.slug, field, r.n, '×', String(f.find).slice(0, 70)); } }
      if (t !== c[field]) courseData[field] = t;
    }
    for (const q of c.faqs) {
      let a = q.answer;
      for (const f of fixes) { const r = applyOne(a, f); if (r.n) { a = r.text; total += r.n; console.log(c.slug, 'faq', r.n, '×', String(f.find).slice(0, 70)); } }
      if (a !== q.answer) faqUpdates.push({ id: q.id, answer: a });
    }
    for (const tr of c.translations) {
      const data = {};
      for (const [k, v] of Object.entries(tr)) {
        if (typeof v !== 'string' || ['id', 'courseId', 'locale'].includes(k)) continue;
        let t = v;
        for (const f of fixes) { const r = applyOne(t, f); if (r.n) { t = r.text; total += r.n; console.log(c.slug, 'tr:' + k, r.n); } }
        if (t !== v) data[k] = t;
      }
      if (Object.keys(data).length) trUpdates.push({ id: tr.id, data });
    }

    if (Object.keys(courseData).length || faqUpdates.length || trUpdates.length) {
      touched.push(c.slug);
      if (APPLY) {
        await prisma.$transaction([
          ...(Object.keys(courseData).length ? [prisma.course.update({ where: { id: c.id }, data: courseData })] : []),
          ...faqUpdates.map((u) => prisma.courseFaq.update({ where: { id: u.id }, data: { answer: u.answer } })),
          ...trUpdates.map((u) => prisma.courseTranslation.update({ where: { id: u.id }, data: u.data })),
        ]);
      }
    }
  }

  // Anything still naming the invented trainers anywhere?
  const all = await prisma.course.findMany({ include: { faqs: true, translations: true } });
  const left = all.filter((c) => /Ananya Mathur|Arjun Menon|Deepak Suresh/.test(JSON.stringify(c))).map((c) => c.slug);
  console.log(`\n${total} replacements in ${touched.length} courses${APPLY ? ' (applied)' : ' (dry run)'}`);
  console.log('Invented names still present (before apply if dry run):', left.length ? left.join(', ') : 'none');

  if (APPLY && touched.length) {
    const { revalidateTag, revalidatePath } = require('../src/lib/revalidate');
    await revalidateTag('courses');
    const paths = touched.flatMap((s) => [`/courses/${s}`, `/ar/courses/${s}`]);
    for (const p of paths) await revalidatePath(p);
    try { await require('../src/lib/indexnow').submitIndexNow(paths); } catch (e) { console.log('IndexNow:', e.message); }
    console.log('Revalidated', paths.length, 'paths');
  }
  process.exit(0);
})();
