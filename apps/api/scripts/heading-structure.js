/* Shorter heading structure on every course page (EN and AR), course-specific copy for the ten weakest
 * pages, and removal of search-demand notes that were written for SEO planning, not for readers.
 *   node scripts/heading-structure.js            dry run
 *   node scripts/heading-structure.js --apply    write, revalidate, submit to IndexNow
 * Safe to run again: the result of a run is left unchanged by the next one. */
const { restructure } = require('./lib/heading-structure');
const WEAK = require('./data/weak-pages');
const NAMES = require('./data/course-names.json');

const APPLY = process.argv.includes('--apply');
const FIELDS = ['webDescription', 'fullDescription1', 'fullDescription2'];
const Q = '(?:&quot;|"|“|”)';
const NOTES = [
  [new RegExp(`Search interest in terms like ${Q}tally course near me[^]*?tech-forward businesses\\.\\s*`, 'g'), ''],
  [/Search interest in [^.]*? reflects how tightly V-Ray is tied to/g, 'V-Ray is closely tied to'],
  [/Search interest in [^.]*?bim manager certification[^.]*? reflects real hiring demand — /g, ''],
  [/Search volume for [^.]*?(?:thin|thin genuine)? ?— a sign that most Dubai training providers/g, 'Most Dubai training providers'],
  [/, and how thin genuine SMO expertise remains relative to search demand for the skill,/g, ','],
  [/Search demand for [^.]*? reflects a steady stream of Dubai professionals and business owners looking for[^.]*\.\s*/g, ''],
  [/Search interest in [^.]*? reflects a real hiring pattern: /g, ''],
  [/While current direct search demand specifically for CompTIA[^]*?rather than the CompTIA brand itself -- these certifications remain/g, 'CompTIA certifications (A+, Network+ and Security+) are'],
  [/has real, searched-for demand for Maya training[^]*?specifically naming Maya\./g, 'uses Maya for character, environment and animation work.'],
  [/It(?:’|')s a newer platform with modest current search demand, but its climate-analysis focus/g, 'It is a newer platform, and its climate-analysis focus'],
  [/\s*Searches for (?:"|&quot;|“)Dubai BIM standards[^]*?dedicated course page for it\./g, ''],
  [/, even where current direct search volume for the specific software name is still modest/g, ''],
  [/Certified Power BI professionals are placed directly into roles that service these reporting pipelines\./g, 'Power BI skills are used in the roles that maintain these reports.'],
  [/ — regulatory depth most competitors don(?:’|')t offer/g, ''],
  [/Orbit is one of the only Dubai training cent(?:re|er)s delivering/g, 'Orbit teaches'],
  [/, and real, searched-for training demand for (?:"|&quot;|“)BIM 360 course[^.]*\./g, '.'],
  [/the combination of regulatory depth and UAE project realism is the differentiator most competitors don(?:’|')t offer/g, 'compare how much time each one spends on local standards and real projects'],
  [/ — a two-emirate alignment most Dubai-based CAD training providers do not claim, since most competitor courses are calibrated to Dubai submission format alone/g, ''],
];
const clean = (s) => (s ? NOTES.reduce((t, [r, v]) => t.replace(r, v), s) : s);

const p = (a) => a.map((x) => `<p>${x}</p>`).join('\n');
function weakPage(w, trainer, name) {
  const link = trainer ? `<a href="/trainers/${trainer.slug}">${trainer.name}</a>` : '';
  return [
    ['what', w.what], ['used', w.used], ['learn', null], ['who', w.who], ['market', w.market], ['compare', w.compare], ['careers', w.careers],
  ].map(([k, v]) => `<h3>${{ what: `What Is ${name}?`, used: 'What It Is Used For', learn: 'Course Content in Detail', who: `Who This ${name} Training Is For`, market: 'Where It Is Used in the UAE', compare: 'How It Compares', careers: 'Career Paths' }[k]}</h3>\n${k === 'learn' ? `<ul>${w.learn.map((x) => `<li>${x}</li>`).join('')}</ul>` : p(v)}`)
    .concat(link ? `<h3>Why Train at Orbit</h3>\n<p>${link} teaches this course in small groups or one-to-one, so you can ask about your own project and get an answer during the session. A free demo class is available before you enrol, which is the simplest way to check the level and meet the trainer.</p>` : [])
    .join('\n\n');
}

function planCourse(c) {
  const name = NAMES[c.slug] || c.name; const d = {}; const w = WEAK[name];
  if (w) {
    const trainer = c.courseTrainers?.map((x) => x.trainer).find((t) => t?.slug);
    Object.assign(d, { webDescription: w.web, fullDescription1: weakPage(w, trainer, name), fullDescription2: null });
  } else {
    d.webDescription = clean(c.webDescription);
    // One stored block, so a topic split across both fields can be merged.
    d.fullDescription1 = restructure(clean([c.fullDescription1, c.fullDescription2].filter(Boolean).join('\n')), 'en', name);
    d.fullDescription2 = null;
  }
  return d;
}
const planAr = (t) => ({ fullDescription1: restructure([t.fullDescription1, t.fullDescription2].filter(Boolean).join('\n'), 'ar', t.name), fullDescription2: null });
const changes = (rec, d) => Object.fromEntries(FIELDS.filter((f) => f in d && (d[f] || null) !== (rec[f] || null)).map((f) => [f, d[f]]));
module.exports = { planCourse, planAr, changes };

async function main() {
  require('dotenv').config();
  const { prisma } = require('@orbit/db');
  const courses = await prisma.course.findMany({ where: { isPublished: true }, include: { faqs: true, courseTrainers: { include: { trainer: true } }, translations: { where: { locale: 'ar' } } } });
  const ops = []; const paths = [];
  for (const c of courses) {
    const d = changes(c, planCourse(c));
    if (Object.keys(d).length) { ops.push(prisma.course.update({ where: { id: c.id }, data: d })); paths.push(`/courses/${c.slug}`); }
    for (const f of c.faqs) { const answer = clean(f.answer); if (answer !== f.answer) ops.push(prisma.courseFaq.update({ where: { id: f.id }, data: { answer } })); }
    for (const t of c.translations) {
      const a = changes(t, planAr(t));
      if (Object.keys(a).length) { ops.push(prisma.courseTranslation.update({ where: { id: t.id }, data: a })); paths.push(`/ar/courses/${c.slug}`); }
    }
  }
  console.log(`${ops.length} records on ${paths.length} pages ${APPLY ? '(applying)' : '(dry run)'}`);
  if (APPLY && ops.length) {
    await prisma.$transaction(ops);
    const { revalidateTag, revalidatePath } = require('../src/lib/revalidate');
    await revalidateTag('courses');
    for (const x of paths) await revalidatePath(x);
    try { await require('../src/lib/indexnow').submitIndexNow(paths); } catch (e) { console.log('IndexNow:', e.message); }
    console.log('applied');
  }
  process.exit(0);
}
if (require.main === module) main().catch((e) => { console.error(e); process.exit(1); });
