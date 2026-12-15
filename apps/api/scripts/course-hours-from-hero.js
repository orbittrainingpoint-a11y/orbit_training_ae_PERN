/**
 * One course length everywhere: the hours shown in the course page hero (Course.hours, e.g.
 * "40 Hours Training") are taken as correct, and every other statement of the course's total
 * length is set to match — descriptions, FAQs, curriculum, meta, the Arabic translation, and
 * courseDurationHours (the Course schema's timeRequired).
 *
 * Left alone: session lengths ("2-hour sessions"), comparisons ("under 15 hours", "30 hours or
 * more"), small figures that describe something else (a 15–20 hour Excel module, a one-to-one
 * shortcut), and courses whose hero is not a single figure (the 120–200 hour diploma, the Revit hub).
 *
 *   node scripts/course-hours-from-hero.js            # dry run, report in /root/course-hours-report.txt
 *   node scripts/course-hours-from-hero.js --apply
 * Safe to re-run: a second run finds nothing to change.
 */
require('dotenv').config();
const fs = require('fs');
const { prisma } = require('@orbit/db');
const { revalidateTag } = require('../src/lib/revalidate');
const { submitIndexNow } = require('../src/lib/indexnow');

const APPLY = process.argv.includes('--apply');
const SKIP = new Set(['revit-courses', 'interior-design-certified-diploma-course-dubai']);
// Courses whose small stated total (≤ 20 h) is the course length itself, not a module or shortcut.
const SMALL_TOTAL_IS_COURSE = new Set(['canva-course-in-dubai']);
const FIELDS = ['heroDescription', 'mobileDescription', 'webDescription', 'fullDescription1', 'fullDescription2', 'metaTitle', 'metaDescription'];

const report = [];

function fixText(text, H, slug, where) {
  if (!text) return text;
  // English: "35 hours", "30–40 hours", "30 to 40 hours", "35-hour course", "30–35 hour program".
  let out = text.replace(/(\d{1,3})(?:\s*(?:[-–]|to)\s*(\d{1,3}))?(\s*-?\s*)(hours|hour|hrs|hr)\b/gi, (m, a, b, sep, unit, off, s) => {
    const before = s.slice(Math.max(0, off - 12), off);
    const after = s.slice(off + m.length, off + m.length + 40);
    const max = Number(b || a);
    const values = b ? [a, b] : [a];
    if (values.includes(String(H)) && !b) return m; // already right
    if (/[\d,.]$/.test(before)) return m; // part of a bigger number ("5,000")
    if (/\b(under|below|less than|about two|within)\s*$/i.test(before)) return m;
    if (/^\s*(?:structured\s+|guided\s+|weekly\s+|live\s+|practical\s+|hands-on\s+|instructor-led\s+)?(sessions?|blocks?|modules?|classes?|lessons?|slots?|walkthrough|demo|per\b|a day|a week|each|daily|weekly)/i.test(after)) return m;
    if (/^\s*(or more|\+|plus)/i.test(after)) return m;
    if (max <= 20 && !SMALL_TOTAL_IS_COURSE.has(slug)) return m;
    const singular = /^hours?$/i.test(unit) && unit.toLowerCase() === 'hour';
    const rep = singular ? `${H}-hour` : `${H} hours`;
    report.push(`${slug} | ${where} | "${m}" -> "${rep}" | …${s.slice(Math.max(0, off - 50), off)}[${m}]${after.slice(0, 30)}…`);
    return rep;
  });
  // Arabic: "35 ساعة", "30-40 ساعة", "30 إلى 40 ساعة", "من 30 إلى 35 ساعة".
  out = out.replace(/(من\s+)?(\d{1,3})(?:\s*(?:[-–]|إلى)\s*(\d{1,3}))?\s*(ساعة|ساعات)/g, (m, from, a, b, unit, off, s) => {
    const before = s.slice(Math.max(0, off - 10), off);
    const after = s.slice(off + m.length, off + m.length + 20);
    const max = Number(b || a);
    if (!b && a === String(H)) return m;
    if (/[\d,.]\s*$/.test(before) || /أقل من\s*$/.test(before)) return m;
    if (/^\s*أو أكثر/.test(after)) return m;
    if (max <= 20 && !SMALL_TOTAL_IS_COURSE.has(slug)) return m;
    const rep = `${H} ساعة`;
    report.push(`${slug} | ${where} | "${m}" -> "${rep}"`);
    return rep;
  });
  return out;
}

(async () => {
  const courses = await prisma.course.findMany({ where: { isPublished: true }, include: { faqs: true, curriculumItems: true, translations: true }, orderBy: { slug: 'asc' } });
  const ops = [];
  const changedSlugs = new Set();
  for (const c of courses) {
    if (SKIP.has(c.slug) || !/hour/i.test(c.hours || '')) continue;
    const nums = (c.hours.match(/\d+/g) || []);
    if (nums.length !== 1) continue;
    const H = Number(nums[0]);

    const data = {};
    for (const f of FIELDS) { const v = fixText(c[f], H, c.slug, f); if (v !== c[f]) data[f] = v; }
    if (c.courseDurationHours !== H) { data.courseDurationHours = H; report.push(`${c.slug} | courseDurationHours | ${c.courseDurationHours} -> ${H}`); }
    if (Object.keys(data).length) ops.push(prisma.course.update({ where: { id: c.id }, data }));

    for (const q of c.faqs) {
      const question = fixText(q.question, H, c.slug, 'faq.q');
      const answer = fixText(q.answer, H, c.slug, 'faq.a');
      if (question !== q.question || answer !== q.answer) ops.push(prisma.courseFaq.update({ where: { id: q.id }, data: { question, answer } }));
    }
    for (const it of c.curriculumItems) {
      const text = fixText(it.text, H, c.slug, 'curriculum');
      if (text !== it.text) ops.push(prisma.courseCurriculumItem.update({ where: { id: it.id }, data: { text } }));
    }
    for (const t of c.translations) {
      const td = {};
      for (const f of FIELDS) { const v = fixText(t[f], H, c.slug, `${t.locale}.${f}`); if (v !== t[f]) td[f] = v; }
      const faqs = (t.faqs || []).map((q) => ({ ...q, question: fixText(q.question, H, c.slug, `${t.locale}.faq.q`), answer: fixText(q.answer, H, c.slug, `${t.locale}.faq.a`) }));
      if (JSON.stringify(faqs) !== JSON.stringify(t.faqs || [])) td.faqs = faqs;
      const curriculum = (t.curriculum || []).map((it) => ({ ...it, text: fixText(it.text, H, c.slug, `${t.locale}.curriculum`) }));
      if (JSON.stringify(curriculum) !== JSON.stringify(t.curriculum || [])) td.curriculum = curriculum;
      if (Object.keys(td).length) ops.push(prisma.courseTranslation.update({ where: { id: t.id }, data: td }));
    }
    if (report.some((r) => r.startsWith(`${c.slug} |`))) changedSlugs.add(c.slug);
  }

  fs.writeFileSync(process.env.REPORT || '/root/course-hours-report.txt', report.join('\n'));
  console.log(`${report.length} changes in ${changedSlugs.size} courses (${ops.length} records)`);
  if (APPLY) {
    for (const op of ops) await op;
    for (const tag of ['courses', 'blog-posts']) await revalidateTag(tag);
    const paths = [...changedSlugs].flatMap((s) => [`/courses/${s}`, `/ar/courses/${s}`]);
    console.log('IndexNow', await submitIndexNow(paths));
  }
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
