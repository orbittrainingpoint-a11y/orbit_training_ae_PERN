/* Owner decisions after the course re-audit (15 Dec 2026):
 *  1. Tenure: Shabeer Ismail at Orbit since February 2024; Mukesh Raiya since September 2023.
 *  2. One wording for career help: "job assistance" (no "job placement").
 *  3. Every salary table gets a source line (Orbit's own UAE salary guide).
 *  4. Software versions updated (3ds Max 2027, MS Project 2024, Laravel 13, Odoo 19/20);
 *     expired "by 2025" forecasts and March-2025 job data removed or reworded.
 *
 * Usage: node scripts/course-owner-decisions.js [--apply]   (idempotent)
 */
require('dotenv').config();
const { prisma } = require('@orbit/db');

const APPLY = process.argv.includes('--apply');

const TRAINER_FIXES = [
  { slug: 'shabeer-ismail', find: 'Dubai since February 2020', replace: 'Dubai since February 2024' },
  { slug: 'mukesh-raiya', find: 'has been with Orbit Training Center – Dubai for over five years across', replace: 'has been with Orbit Training Center – Dubai since September 2023, across' },
];

// English course text (course fields + FAQ question/answer). slug '*' = every course.
const EN = [
  // 1. tenure copies in course text
  { slug: '*', find: /(Orbit Training Center(?:,? Dubai)? since )February 2020/g, replace: '$1February 2024' },
  // 2. job assistance
  { slug: '*', find: /job placement assistance/g, replace: 'job assistance' },
  { slug: '*', find: /job placement network/g, replace: 'job assistance network' },
  { slug: '*', find: /assist with job placement and career advancement/g, replace: 'help with job assistance and career advancement' },
  { slug: '*', find: /career guidance and job placement/g, replace: 'career guidance and job assistance' },
  { slug: '*', find: /job placement(?: support)?/g, replace: 'job assistance' },
  { slug: '*', find: /Job [Pp]lacement(?: [Ss]upport)?/g, replace: 'Job assistance' },
  // 4. versions
  { slug: '3ds-max-training-course-in-dubai', find: 'the current 3ds Max 2025 version', replace: 'the current 3ds Max 2027 version' },
  { slug: 'microsoft-project-course', find: /MS Project 2019/g, replace: 'MS Project 2024' },
  { slug: 'php-laravel-course-in-dubai', find: '<td>Laravel 11</td>', replace: '<td>Laravel 13</td>' },
  { slug: 'odoo-development-course-in-dubai', find: 'Sessions are built around Odoo 17/18,', replace: 'Sessions are built around Odoo 19 and Odoo 20,' },
  { slug: 'coreldraw-course', find: 'Is CorelDRAW still used professionally in Dubai in 2025?', replace: 'Is CorelDRAW still used professionally in Dubai today?' },
  // 4. expired forecasts / dated job data
  { slug: '3d-printing-course', block: ['<p>The Dubai Health Authority set a target of AED 1.7 billion in 3D-printed medical product value by 2025', '</p>'], replace: '' },
  { slug: 'digital-marketing-course', find: "According to Statista, the UAE's digital advertising market is projected to surpass USD 1.2 billion by 2025, creating consistent demand for certified professionals. ", replace: '' },
  { slug: 'wordpress-development-training', find: 'According to Statista, the UAE e-commerce market is projected to reach USD 17 billion by 2025, and the bulk of this growth is driven by', replace: "Much of the UAE's e-commerce growth is driven by" },
  { slug: 'wordpress-development-training', find: 'According to Statista, the UAE e-commerce market is projected to reach USD 17 billion by 2025, with a large share of that growth coming from', replace: "A large share of the UAE's e-commerce growth comes from" },
  { slug: 'ai-marketing-course-in-dubai', find: "The UAE's digital economy is projected to reach $349 billion by 2025, with marketing technology playing a crucial role in this growth.", replace: '' },
  {
    slug: 'ccna-course-in-dubai',
    find: 'According to Indeed and LinkedIn job data reviewed in March 2025, there were over 50 active CCNA-related job openings in Dubai from companies including',
    replace: 'CCNA-related roles in Dubai have been advertised on Indeed and LinkedIn by employers including',
  },
  { slug: 'ccna-course-in-dubai', find: 'According to job platform data (Indeed, LinkedIn, March 2025), network administrators', replace: "According to Orbit Training Center's UAE salary guide, network administrators" },
];

// Arabic translation text.
const AR = [
  { slug: '3d-printing-course', find: /\s?كما حددت هيئة الصحة بدبي هدفاً[^.]*\./g, replace: '' },
  { slug: 'digital-marketing-course', find: /\s?وفق Statista، يُتوقّع أن يتجاوز سوق الإعلان الرقمي[^.]*\./g, replace: '' },
  { slug: 'wordpress-development-training', find: 'وفق Statista، يُتوقّع أن يبلغ سوق التجارة الإلكترونية الإماراتي 17 مليار دولار بحلول 2025، ومعظم هذا النمو مدفوع بأعمال', replace: 'ومعظم نمو التجارة الإلكترونية في الإمارات مدفوع بأعمال' },
  { slug: 'ai-marketing-course-in-dubai', find: /\s?يُتوقّع أن يبلغ الاقتصاد الرقمي الإماراتي 349 مليار دولار بحلول 2025[^.]*\./g, replace: '' },
  { slug: 'ccna-course-in-dubai', find: /وفق بيانات وظائف Indeed وLinkedIn \(مارس 2025\)، كان هناك أكثر من 50 شاغراً نشطاً متعلقاً بـCCNA في دبي من شركات مثل/g, replace: 'أعلنت شركات في دبي عن وظائف تتطلب CCNA عبر Indeed وLinkedIn، ومنها' },
];

const SOURCE_EN = '<p class="salary-source"><em>Source: Orbit Training Center salary guide for the UAE market, 2026–27. Figures are indicative monthly ranges; actual pay depends on the employer, experience and certifications.</em></p>';
const SOURCE_AR = '<p class="salary-source"><em>المصدر: دليل رواتب سوق الإمارات من مركز أوربت للتدريب، 2026–2027. الأرقام نطاقات شهرية تقريبية، ويعتمد الراتب الفعلي على جهة العمل والخبرة والشهادات.</em></p>';

function addSalarySources(html, note) {
  if (typeof html !== 'string' || !html.includes('<table')) return { text: html, n: 0 };
  let n = 0;
  const out = html.replace(/<table[\s\S]*?<\/table>/g, (tb, offset, whole) => {
    const isSalary = /class="salary"|salary|راتب|الرواتب/i.test(tb) && /AED|درهم|\d{1,3},\d{3}/.test(tb);
    if (!isSalary) return tb;
    const after = whole.slice(offset + tb.length, offset + tb.length + 400);
    if (/salary-source|Source:|Sources:|المصدر/.test(after)) return tb;
    n++;
    return tb + note;
  });
  return { text: out, n };
}

function applyOne(text, f) {
  if (typeof text !== 'string' || !text) return { text, n: 0 };
  if (f.block) {
    const i = text.indexOf(f.block[0]); if (i < 0) return { text, n: 0 };
    const j = text.indexOf(f.block[1], i); if (j < 0) return { text, n: 0 };
    return { text: text.slice(0, i) + f.replace + text.slice(j + f.block[1].length), n: 1 };
  }
  if (typeof f.find === 'string') { const n = text.split(f.find).length - 1; return { text: n ? text.split(f.find).join(f.replace) : text, n }; }
  const n = (text.match(f.find) || []).length; return { text: n ? text.replace(f.find, f.replace) : text, n };
}

const FIELDS = ['heroDescription', 'mobileDescription', 'webDescription', 'fullDescription1', 'fullDescription2', 'metaTitle', 'metaDescription'];
const AR_HTML_FIELDS = ['heroDescription', 'mobileDescription', 'webDescription', 'fullDescription1', 'fullDescription2'];

(async () => {
  const ops = [];
  const touched = new Set();
  const tally = {};
  const count = (k, n) => { tally[k] = (tally[k] || 0) + n; };

  for (const f of TRAINER_FIXES) {
    const t = await prisma.trainer.findUnique({ where: { slug: f.slug } });
    const data = {};
    for (const k of ['bio', 'credentials', 'title']) { const r = applyOne(t[k], f); if (r.n) { data[k] = r.text; count('trainer ' + f.slug, r.n); } }
    if (Object.keys(data).length) ops.push(prisma.trainer.update({ where: { id: t.id }, data }));
  }

  const courses = await prisma.course.findMany({ include: { faqs: true, translations: true } });
  for (const c of courses) {
    const en = EN.filter((f) => f.slug === '*' || f.slug === c.slug);
    const data = {};
    for (const k of FIELDS) {
      let t = c[k];
      for (const f of en) { const r = applyOne(t, f); if (r.n) { t = r.text; count(String(f.find || f.block[0]).slice(0, 60), r.n); } }
      if (k.startsWith('fullDescription')) { const r = addSalarySources(t, SOURCE_EN); if (r.n) { t = r.text; count('salary source (EN)', r.n); } }
      if (t !== c[k]) data[k] = t;
    }
    if (Object.keys(data).length) { ops.push(prisma.course.update({ where: { id: c.id }, data })); touched.add(c.slug); }
    for (const q of c.faqs) {
      let qq = q.question; let a = q.answer;
      for (const f of en) {
        const r1 = applyOne(qq, f); if (r1.n) { qq = r1.text; count(String(f.find).slice(0, 60), r1.n); }
        const r2 = applyOne(a, f); if (r2.n) { a = r2.text; count(String(f.find).slice(0, 60), r2.n); }
      }
      if (qq !== q.question || a !== q.answer) { ops.push(prisma.courseFaq.update({ where: { id: q.id }, data: { question: qq, answer: a } })); touched.add(c.slug); }
    }
    for (const tr of c.translations) {
      const ar = AR.filter((f) => f.slug === c.slug);
      const td = {};
      for (const k of AR_HTML_FIELDS) {
        let t = tr[k];
        for (const f of ar) { const r = applyOne(t, f); if (r.n) { t = r.text; count('AR ' + String(f.find).slice(0, 50), r.n); } }
        if (k.startsWith('fullDescription')) { const r = addSalarySources(t, SOURCE_AR); if (r.n) { t = r.text; count('salary source (AR)', r.n); } }
        if (t !== tr[k]) td[k] = t;
      }
      if (Object.keys(td).length) { ops.push(prisma.courseTranslation.update({ where: { id: tr.id }, data: td })); touched.add(c.slug); }
    }
  }

  for (const [k, v] of Object.entries(tally)) console.log(String(v).padStart(4), k);
  console.log(`\n${ops.length} records in ${touched.size} courses${APPLY ? ' (applied)' : ' (dry run)'}`);

  if (APPLY && ops.length) {
    await prisma.$transaction(ops);
    const { revalidateTag, revalidatePath } = require('../src/lib/revalidate');
    for (const tag of ['courses', 'trainers']) await revalidateTag(tag);
    const paths = [...touched].flatMap((s) => [`/courses/${s}`, `/ar/courses/${s}`]);
    for (const p of [...paths, '/trainers/shabeer-ismail', '/trainers/mukesh-raiya']) await revalidatePath(p);
    try { await require('../src/lib/indexnow').submitIndexNow([...touched].map((s) => `/courses/${s}`).concat(['/trainers/shabeer-ismail', '/trainers/mukesh-raiya'])); } catch (e) { console.log('IndexNow:', e.message); }
    console.log('Revalidated', paths.length + 2, 'paths');
  }
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
