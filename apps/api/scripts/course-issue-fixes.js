/* Fixes from "Orbit course issues and fix prompts" (15 Dec 2026).
 *
 * Not touched on purpose (need the owner): merges/redirects, trainers for Microsoft Dynamics and
 * SWIFT Banking, the spelling of Satayam, Interior Diploma hours, named external salary sources.
 *
 * Usage: node scripts/course-issue-fixes.js [--apply]         (idempotent)
 *        node scripts/course-issue-fixes.js --file dump.json  (offline check, writes nothing)
 * Content (titles, short blocks, links) lives in course-issue-fixes.data.js.
 */
const { EN_ONE, META, META_AR, SECTIONS, LINKS, TRAINERS, POSTS } = require('./course-issue-fixes.data');

const APPLY = process.argv.includes('--apply');
// Superseded by course-action-plan.js: running this again would put the old descriptions and sections back.
if (APPLY && !process.argv.includes('--force')) {
  console.error('Already applied and superseded by course-action-plan.js. Nothing changed.');
  process.exit(1);
}
const FILE = process.argv.includes('--file') ? process.argv[process.argv.indexOf('--file') + 1] : null;

const R = '(?:internationally|globally)[ -]recogni[sz]ed';
const re = (s, f = 'g') => new RegExp(s.replace(/@R/g, R), f);
const KHDA = 'KHDA-approved course-completion certificate';

// English text rules for every course, in order.
const EN_ALL = [
  // Vendor credentials: say whose they are instead of "recognised".
  [re("an? (?:additional )?@R credential alongside (Orbit.s own (?:KHDA-approved )?certificate|ours)"), 'a vendor-issued credential alongside $1'],
  [re('an additional @R credential'), 'an additional vendor-issued credential'],
  [/ if you want an (?:internationally|globally) recogni[sz]ed credential\./g, ' if you want one.'],
  [re('the @R vendor credential'), "Autodesk's own credential"],
  [re(', a @R credential students can sit'), ', which students can sit'],
  [re(' — @R credentials that stack'), ' — credentials issued by Google that stack'],
  [re('which are @R credentials that further'), 'which are issued by Google and further'],
  [re('which is a @R certification'), 'which is issued by Microsoft after you pass its exam'],
  [re('pursue @R Node\\.js developer credentials'), 'pursue external Node.js developer credentials'],
  [re('the @R entry-level networking credential from Cisco Systems'), "Cisco's entry-level networking credential"],
  [re('(add|adding) an @R credential (to their CV )?before entering'), (m, a, b) => `${a} a Cisco credential ${b || ''}before entering`],
  [re('The Cisco CCNA certification is @R and specifically sought by UAE employers'), 'The Cisco CCNA certification is issued by Cisco after you pass its exam, and it is sought by UAE employers'],
  [re('is a @R leader in database management technology'), 'is a widely used database management system'],

  // Orbit's own certificate.
  [re('Certification is @R[^.<]*(?:\\.|$)'), `You receive a ${KHDA} at the end of the course.`],
  [re("Orbit Training Center's SketchUp certification is an @R training certificate aligned with KHDA standards — the"), `Orbit Training Center issues a ${KHDA} for SketchUp. KHDA is the`],
  [re("Orbit Training Center's Primavera P6 certificate is @R and [^.<]*\\."), `Orbit Training Center issues a ${KHDA} for Primavera P6.`],
  [re("Orbit Training Center's CATIA certification is @R and [^.<]*\\."), `Orbit Training Center issues a ${KHDA} for CATIA.`],
  [re('The Navisworks certificate from Orbit Training Center is @R and UAE-accepted\\.'), `Orbit Training Center issues a ${KHDA} for Navisworks.`],
  [re('issues an @R course completion certificate aligned with KHDA quality standards'), `issues a ${KHDA}`],
  [re('issues @R course completion certificates that are aligned with KHDA standards'), 'issues KHDA-approved course-completion certificates'],
  [re('issues @R course certificates that are KHDA-approved, meaning they carry weight with [^.<]*\\.'), 'issues KHDA-approved course-completion certificates.'],
  [re('issues @R certifications aligned with KHDA standards, accepted by UAE employers[^.<]*\\.'), 'issues KHDA-approved course-completion certificates.'],
  [re('KHDA-approved and @R'), 'KHDA-approved'],
  [re('this course has helped over [\\d,]+ professionals earn an @R, UAE-accepted Revit architecture certification'), `this course ends with a ${KHDA}`],
  [re(', earning @R certifi[^.<]*\\.'), `, and every learner who completes the course receives a ${KHDA}.`],
  [re('every graduate receives an @R certification[^.<]*\\.'), `every graduate receives a ${KHDA}.`],
  [re('the course prepares you for @R certification[^.<]*\\.'), `the course ends with a ${KHDA}.`],
  [re('this course delivers @R certification[^.<]*\\.'), `this course ends with a ${KHDA}.`],
  [re('the same @R, KHDA-approved certificate'), 'the same KHDA-approved certificate'],
  [re('the identical @R certificate'), 'the identical KHDA-approved certificate'],
  [re('Every completed course earns an @R[^.<]*\\.'), `You receive a ${KHDA} at the end of the course.`],
  // "an internationally recognised, UAE-accepted X certification accepted by ..."
  [re('an @R[^.<]*?certificat(?:e|ion)\\b[^.<]*?(?=( on completion| upon completion)?(?:\\.|<|$))'), `a ${KHDA}`],
  [re('a @R (?:Oracle Server )?certification[^.<]*'), `a ${KHDA}`],

  // Job help.
  [/Career Support and Placement Assistance/g, 'Job-Assistance Support after the course (a job is not guaranteed)'],
  [/Offer of placement services so you can get your dream job\./g, 'Job-Assistance Support after the course (a job is not guaranteed).'],
  [/Benefit from career placement assistance to secure opportunities in top companies across Dubai/g, 'Job-Assistance Support after the course (a job is not guaranteed)'],

  // Dubai villas are normally G+1/G+2; the project is a G+4 residential building.
  [/G\+4 villas/g, 'G+4 residential buildings'],
  [/G\+4 villa/g, 'G+4 residential building'],

  // The salary note must not cite a published guide that does not exist.
  [/Source: Orbit Training Center salary guide for the UAE market, 2026–27\. Figures are indicative monthly ranges; actual pay depends/g, 'Indicative monthly ranges for the UAE market, estimated by Orbit Training Center. They are not an earnings promise: actual pay depends'],
  [/According to Orbit Training Center's UAE salary guide, network/g, 'As an indicative range, network'],

  // Template filler shared by the FAQs of 18 pages; it did not answer the question asked.
  [/\s*This matters if you.re comparing total cost before committing[^.]*\./g, ''],
  [/\s*It also means you can keep practicing and building your portfolio after the course ends[^.]*\./g, ''],
  [/\s*If you.re still unsure which path best fits your goals, our admissions team can walk you through both options[^.]*\./g, ''],
  [/\s*If you already have experience with related design, engineering, or CAD software[^.]*\./g, ''],
  [/\s*The certificate lists the specific modules covered and your training hours[^.]*\./g, ' It names the course and your training hours.'],
  [/\s*If building a strong portfolio or demo-ready project work matters[^.]*\./g, ''],
  [/\s*We.re also happy to discuss flexible payment plans if you.d like[^.]*\./g, ' Payment plans and group rates are available on request.'],
  [/\s*Both the in-person and online formats follow the same \d+ training modules[^.]*\./g, ''],
  [/\s*We also run flexible weekday and weekend batch timings, which is why many[^.]*\./g, ''],
  [/\s*There.s no obligation to enroll afterward — it.s simply the easiest way[^.]*\./g, ''],
  [/\s*People researching [“"][^.]*are typically in exactly this position[^.]*\./g, ''],
  [/\s*The course is built so you progress from zero background to confident, independent use of[^.]*\./g, ''],
];

const AR_ALL = [
  [/معتمدة دولياً ومعتمدة من KHDA/g, 'معتمدة من KHDA'],
  [/شهادة إتمام معتمدة دولياً معترف بها لدى/g, 'شهادة إتمام معتمدة من KHDA ومعترف بها لدى'],
  [/شهادة (?:بمستوى (?:دولي|عالمي)|دولية) معترف بها لدى/g, 'شهادة معتمدة من KHDA ومعترف بها لدى'],
  [/معترف بها دولياً و(?:معتمدة|مقبولة) في الإمارات/g, 'معتمدة من KHDA'],
  [/معتمدة دولياً ومعترف بها/g, 'معتمدة من KHDA ومعترف بها'],
  [/(شهادة|الشهادة|شهادات|لشهادة) (?:معتمدة|معترف بها) دولياً/g, '$1 معتمدة من KHDA'],
  [/(إضافية|ثانية) معترف(?:اً)? بها دولياً/g, '$1'],
  [/شهادات معترف بها عالمياً تُضاف/g, 'شهادات تصدرها Google وتُضاف'],
  [/فيلا سكنية G\+4/g, 'مبنى سكني G+4'],
  [/لواجهة فيلا G\+4/g, 'لواجهة مبنى سكني G+4'],
  [/الفيلا G\+4/g, 'المبنى السكني G+4'],
  [/المصدر: دليل رواتب سوق الإمارات من مركز أوربت للتدريب، 2026–2027\. الأرقام نطاقات شهرية تقريبية، ويعتمد/g, 'نطاقات شهرية تقريبية لسوق الإمارات بتقدير مركز أوربت للتدريب، وليست وعداً بدخل معيّن، ويعتمد'],
];

const li = (a) => `<ul>${a.map((x) => `<li>${x}</li>`).join('')}</ul>`;
function sectionHtml(slug) {
  const s = SECTIONS[slug]; if (!s) return '';
  return [
    s.who && `<h3>Who Is the ${s.who[0]} Course For?</h3>${li(s.who.slice(1))}`,
    s.pre && `<h3>Prerequisites</h3><p>${s.pre}</p>`,
    s.learn && `<h3>What You Will Learn</h3>${li(s.learn)}`,
  ].filter(Boolean).join('');
}

const SALARY_NOTE = '<p class="salary-source"><em>Salary figures on this page are indicative ranges for the UAE market, not an earnings promise. Actual pay depends on the employer, experience and certifications.</em></p>';

const FIELDS = ['heroDescription', 'mobileDescription', 'webDescription', 'fullDescription1', 'fullDescription2', 'metaDescription'];
function run(t, rules) {
  if (typeof t !== 'string' || !t) return t;
  return rules.reduce((o, [f, r]) => o.replace(f, r), t);
}
function deep(v, rules) {
  if (typeof v === 'string') return run(v, rules);
  if (Array.isArray(v)) return v.map((x) => deep(x, rules));
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deep(x, rules)]));
  return v;
}

function planCourse(c) {
  const out = { course: {}, faqs: [], curriculum: [], translations: [] };
  const n = (c.modules || '').match(/^\s*(\d+) Training Modules\s*$/)?.[1];
  const real = c.curriculumItems.length;
  const fixModules = n && +n !== real;
  const rules = [...(EN_ONE[c.slug] || []), ...EN_ALL];
  if (fixModules) rules.push([new RegExp(`\\b${n} training modules`, 'g'), `${real} training modules`]);

  const next = {};
  for (const k of FIELDS) next[k] = run(c[k], rules);
  const body = () => (next.fullDescription1 || '') + (next.fullDescription2 || '');
  const sec = sectionHtml(c.slug);
  if (sec && !body().includes(sec)) next.fullDescription1 = (next.fullDescription1 || '') + sec;
  for (const [to, sentence] of LINKS[c.slug] || []) {
    if (!body().includes(`/courses/${to}"`)) next.fullDescription1 = `${next.fullDescription1 || ''}<p>${sentence}</p>`;
  }
  const all = body() + c.faqs.map((q) => q.answer).join(' ');
  if (/AED/.test(all) && !/salary-source|Glassdoor|Indeed|Bayt|PayScale|Cooper Fitch|Michael Page|Hays|Source:/i.test(all)) {
    next.fullDescription2 = (next.fullDescription2 || '') + SALARY_NOTE;
  }
  Object.assign(next, META[c.slug] || {});
  if (fixModules) next.modules = `${real} Training Modules`;
  for (const [k, v] of Object.entries(next)) if (v !== c[k]) out.course[k] = v;

  for (const q of c.faqs) {
    const data = { question: run(q.question, rules), answer: run(q.answer, rules) };
    if (data.question !== q.question || data.answer !== q.answer) out.faqs.push({ id: q.id, data });
  }
  for (const i of c.curriculumItems) {
    const text = run(i.text, rules);
    if (text !== i.text) out.curriculum.push({ id: i.id, data: { text } });
  }
  for (const t of c.translations) {
    const d = {};
    for (const k of FIELDS) { const v = run(t[k], AR_ALL); if (v !== t[k]) d[k] = v; }
    for (const k of ['faqs', 'curriculum']) { const v = deep(t[k], AR_ALL); if (JSON.stringify(v) !== JSON.stringify(t[k])) d[k] = v; }
    if (META_AR[c.slug] && t.metaDescription !== META_AR[c.slug]) d.metaDescription = META_AR[c.slug];
    const want = `${real} وحدة تدريبية`;
    if (n && /^\d+ وحدة تدريبية$/.test(t.modules || '') && t.modules !== want && (t.curriculum || []).length === real) d.modules = want;
    if (Object.keys(d).length) out.translations.push({ id: t.id, data: d });
  }
  return out;
}

module.exports = { planCourse };

async function main() {
  let prisma; let src;
  if (FILE) src = JSON.parse(require('fs').readFileSync(FILE, 'utf8'));
  else {
    require('dotenv').config();
    ({ prisma } = require('@orbit/db'));
    src = {
      courses: await prisma.course.findMany({ include: { faqs: true, curriculumItems: true, translations: true } }),
      trainers: await prisma.trainer.findMany(),
      posts: await prisma.blogPost.findMany({ where: { slug: { in: Object.keys(POSTS) } } }),
    };
  }
  const ops = []; const slugs = new Set(); const postPaths = []; let records = 0;
  const add = (fn) => { records += 1; if (prisma) ops.push(fn()); };
  for (const c of src.courses) {
    const p = planCourse(c); const before = records;
    if (Object.keys(p.course).length) add(() => prisma.course.update({ where: { id: c.id }, data: p.course }));
    for (const q of p.faqs) add(() => prisma.courseFaq.update({ where: { id: q.id }, data: q.data }));
    for (const i of p.curriculum) add(() => prisma.courseCurriculumItem.update({ where: { id: i.id }, data: i.data }));
    for (const t of p.translations) add(() => prisma.courseTranslation.update({ where: { id: t.id }, data: t.data }));
    if (records > before) slugs.add(c.slug);
  }
  for (const t of src.trainers) {
    const bio = run(t.bio, TRAINERS[t.slug] || []);
    if (bio !== t.bio) add(() => prisma.trainer.update({ where: { id: t.id }, data: { bio } }));
  }
  for (const p of src.posts) {
    const d = Object.fromEntries(Object.entries(POSTS[p.slug] || {}).filter(([k, v]) => p[k] !== v));
    if (Object.keys(d).length) {
      add(() => prisma.blogPost.update({ where: { id: p.id }, data: d }));
      postPaths.push(`/${p.section || 'blog'}/${p.slug}`);
    }
  }
  console.log(`${records} records, ${slugs.size} courses, ${postPaths.length} posts ${APPLY ? '(applying)' : '(dry run)'}`);
  if (APPLY && prisma && ops.length) {
    await prisma.$transaction(ops);
    try { await require('../src/lib/indexnow').submitIndexNow([...[...slugs].map((s) => `/courses/${s}`), ...postPaths]); } catch (e) { console.log('IndexNow:', e.message); }
    console.log('applied');
  }
  // Runs with --apply even when nothing changed, so it can be repeated after a deploy.
  if (APPLY && prisma) {
    const { revalidateTag, revalidatePath } = require('../src/lib/revalidate');
    for (const tag of ['courses', 'trainers', 'blog-posts']) await revalidateTag(tag);
    const paths = src.courses.flatMap((c) => [`/courses/${c.slug}`, ...(c.translations.length ? [`/ar/courses/${c.slug}`] : [])]);
    for (const p of [...paths, ...src.posts.map((x) => `/${x.section || 'blog'}/${x.slug}`), '/trainers/ahmed-ali', '/trainers/n-kumar']) await revalidatePath(p);
    console.log('revalidated', paths.length, 'course pages');
  }
  process.exit(0);
}
if (require.main === module) main().catch((e) => { console.error(e); process.exit(1); });
