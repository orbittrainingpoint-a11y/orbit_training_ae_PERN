/* Fixes from the re-audit of the course pages (15 Dec 2026):
 *  1. Trainer figures that still disagree with the trainer profile (EN + AR).
 *  2. Arabic hero stats / certificate names stored in English
 *     ("35 Hours Training", "15 Training Modules", "KHDA Approved Certificate in X").
 *  3. Three Arabic meta titles over 60 characters.
 *
 * Usage: node scripts/course-reaudit-fixes.js [--apply]   (idempotent)
 */
require('dotenv').config();
const { prisma } = require('@orbit/db');

const APPLY = process.argv.includes('--apply');

// Course text (English fields) — Nishank Kumar: 6+ years, 500 trained; Karthikayan: 15+ years, 2,000 trained.
const COURSE_FIXES = [
  { slug: 'coreldraw-course', find: /(Nishank Kumar(?:<\/a>)?,? (?:who )?has trained over )1,000( professionals in CAD, design, and visuali[sz]ation software)/g, replace: '$1500$2' },
  { slug: 'revit-structure-training-in-dubai', find: 'with 6 years of experience who has trained over 1,000 professionals', replace: 'with 6 years of experience who has trained over 500 professionals' },
  { slug: 'revit-mep-training-course-in-dubai', find: /trained over 1,000 professionals in CAD and BIM across 11 years in the UAE/g, replace: 'trained over 2,000 professionals in CAD and BIM across more than 15 years in the UAE' },
  { slug: 'interior-design-certified-diploma-course-dubai', find: 'a CAD and design visualization trainer with over 10 years of experience', replace: 'a CAD and design visualization trainer with over 15 years of experience' },
];
// Arabic translation text.
const AR_FIXES = [
  { slug: 'revit-mep-training-course-in-dubai', find: /درّب أكثر من 1,000 متخصص (في CAD وBIM )?على مدى 11 عاماً/g, replace: 'درّب أكثر من 2,000 متخصص $1على مدى أكثر من 15 عاماً' },
  { slug: 'revit-structure-training-in-dubai', find: 'بخبرة 6 أعوام درّب أكثر من 1,000 محترف', replace: 'بخبرة 6 أعوام درّب أكثر من 500 محترف' },
];
const AR_TITLES = {
  'e-commerce-marketing': 'دورة التجارة الإلكترونية في دبي | تسويق المتاجر الإلكترونية',
  'ai-prompt-engineering-course': 'دورة هندسة الأوامر Prompt Engineering في دبي',
  'autocad-training-course-in-dubai-4': 'دورة اوتوكاد في دبي | أوتوكاد معتمد ثنائي وثلاثي الأبعاد',
};

// "35 Hours Training" / "30" -> "35 ساعة تدريبية"; "15 Training Modules" / "20" -> "15 وحدة تدريبية"
const arHours = (v) => { const m = (v || '').trim().match(/^(\d+(?:\s*[–-]\s*\d+)?)\s*(?:hours?\s*(?:training)?)?$/i); return m ? `${m[1].replace(/\s*[–-]\s*/, '–')} ساعة تدريبية` : v; };
const arModules = (v) => { const m = (v || '').trim().match(/^(\d+)\s*(?:(?:training\s+)?modules?)?$/i); return m ? `${m[1]} وحدة تدريبية` : v; };
const arCert = (v) => {
  if (!v) return v;
  let m = v.match(/^KHDA Approved Certificate in (.+)$/i);
  if (m) return `شهادة معتمدة من KHDA في ${m[1]}`;
  if (/^KHDA$/i.test(v.trim())) return 'شهادة معتمدة من KHDA';
  m = v.match(/^(.+?) Certificate$/i);
  if (m) return `شهادة ${m[1]}`;
  return v;
};

function applyOne(text, f) {
  if (typeof text !== 'string' || !text) return { text, n: 0 };
  if (typeof f.find === 'string') { const n = text.split(f.find).length - 1; return { text: n ? text.split(f.find).join(f.replace) : text, n }; }
  const n = (text.match(f.find) || []).length; return { text: n ? text.replace(f.find, f.replace) : text, n };
}
const FIELDS = ['heroDescription', 'mobileDescription', 'webDescription', 'fullDescription1', 'fullDescription2', 'metaTitle', 'metaDescription'];

(async () => {
  const ops = [];
  const touched = new Set();
  let total = 0;

  // 1. English course text + FAQ answers
  for (const slug of [...new Set(COURSE_FIXES.map((f) => f.slug))]) {
    const c = await prisma.course.findUnique({ where: { slug }, include: { faqs: true } });
    const fixes = COURSE_FIXES.filter((f) => f.slug === slug);
    const data = {};
    for (const k of FIELDS) { let t = c[k]; for (const f of fixes) { const r = applyOne(t, f); if (r.n) { t = r.text; total += r.n; console.log(slug, k, r.n); } } if (t !== c[k]) data[k] = t; }
    if (Object.keys(data).length) { ops.push(prisma.course.update({ where: { id: c.id }, data })); touched.add(slug); }
    for (const q of c.faqs) { let a = q.answer; for (const f of fixes) { const r = applyOne(a, f); if (r.n) { a = r.text; total += r.n; console.log(slug, 'faq', r.n); } } if (a !== q.answer) { ops.push(prisma.courseFaq.update({ where: { id: q.id }, data: { answer: a } })); touched.add(slug); } }
  }

  // 2 + 3. Arabic translations
  const trs = await prisma.courseTranslation.findMany({ where: { locale: 'ar' }, include: { course: { select: { slug: true } } } });
  let stats = 0;
  for (const tr of trs) {
    const slug = tr.course.slug;
    const data = {};
    const h = arHours(tr.hours); if (h !== tr.hours) data.hours = h;
    const m = arModules(tr.modules); if (m !== tr.modules) data.modules = m;
    const ct = arCert(tr.certificateType); if (ct !== tr.certificateType) data.certificateType = ct;
    if (Object.keys(data).length) stats++;
    if (AR_TITLES[slug] && tr.metaTitle !== AR_TITLES[slug]) { data.metaTitle = AR_TITLES[slug]; console.log(slug, 'ar title', AR_TITLES[slug].length, 'chars'); }
    for (const f of AR_FIXES.filter((x) => x.slug === slug)) {
      for (const [k, v] of Object.entries(tr)) {
        if (typeof v !== 'string' || ['id', 'courseId', 'locale'].includes(k)) continue;
        const r = applyOne(data[k] ?? v, f); if (r.n) { data[k] = r.text; total += r.n; console.log(slug, 'ar.' + k, r.n); }
      }
    }
    if (Object.keys(data).length) { ops.push(prisma.courseTranslation.update({ where: { id: tr.id }, data })); touched.add(slug); }
  }
  console.log(`\n${total} text replacements; Arabic hero/certificate fields converted on ${stats} pages; ${touched.size} courses${APPLY ? ' (applied)' : ' (dry run)'}`);
  if (!APPLY) {
    const sample = trs.slice(0, 3).map((t) => [t.course.slug, arHours(t.hours), arModules(t.modules), arCert(t.certificateType)]);
    console.log('sample:', JSON.stringify(sample));
  }

  if (APPLY && ops.length) {
    await prisma.$transaction(ops);
    const { revalidateTag, revalidatePath } = require('../src/lib/revalidate');
    await revalidateTag('courses');
    const paths = [...touched].flatMap((s) => [`/courses/${s}`, `/ar/courses/${s}`]);
    for (const p of paths) await revalidatePath(p);
    await revalidatePath('/ar/courses');
    try { await require('../src/lib/indexnow').submitIndexNow([...paths, '/ar/courses']); } catch (e) { console.log('IndexNow:', e.message); }
    console.log('Revalidated', paths.length + 1, 'paths');
  }
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
