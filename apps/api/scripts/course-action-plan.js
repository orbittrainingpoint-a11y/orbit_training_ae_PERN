/* Content changes from the 15 Dec 2026 course-page action plan (Orbit_Course_Page_Action_Plan.docx).
 *  1. Unsourced pay figures removed (lib/unsourced-pay.js).
 *  2. Head counts in trainer copy, superlatives and unnamed "leading companies" claims removed.
 *  3. G+4 villa -> G+1 villa; exact exam names.
 *  4. Titles, meta descriptions and missing FAQs from data/course-action-plan.json.
 * Not touched: class times, opening hours, job-assistance wording (owner decisions).
 * Usage: node scripts/course-action-plan.js [--apply]        (idempotent)
 *        node scripts/course-action-plan.js --file dump.json (offline preview)
 */
const { cleanHtml, cleanText, isPay, NOTE } = require('./lib/unsourced-pay');
const PLAN = require('./data/course-action-plan.json');

const APPLY = process.argv.includes('--apply');
const FILE = process.argv.includes('--file') ? process.argv[process.argv.indexOf('--file') + 1] : null;

const NUM = '(?:over |more than |around )?(?:500|1,?000|2,?000)\\+?';
const PPL = '(?:professionals|candidates|students|learners)';
const x = (s, f = 'gi') => new RegExp(s.replace(/@N/g, NUM).replace(/@P/g, PPL), f);
const COUNT = [
  [x(',? and @N @P trained (?:at Orbit Training Center(?=\\.)|across (?:Dubai|UAE firms))'), ''],
  [x(' and having trained @N @P across'), ' across'],
  [x(' with (\\d+ years of hands-on experience) and @N @P trained at'), ' with $1, teaching at'],
  [x('(\\d+ years of training experience), @N @P trained at Orbit in'), '$1 in'],
  [x('Over 1,000 candidates have been certified through Orbit\'s programs, and you receive'), 'You receive'],
  [x(' — (\\d+ years(?: of)?  ?(?:UAE )?training experience|\\d+ years UAE training experience), @N @P trained(?= —| across)'), ' — $1'],
  [x(',? (?:and|with) (?:has trained )?@N @P trained(?=[ ,.—;])'), ''],
  [x(',? and having trained @N @P(?= across)'), ' across training'],
  [x(', @N @P trained(?=[ ,.—;])'), ''],
  [x(',? (?:who|and) has trained @N @P(?: at Orbit(?: Training Cent(?:er|re))?)?(?=\\s*(?:[,.—;]|$))'), ''],
  [x('He has trained @N @P at Orbit Training Cent(?:er|re) and delivered'), 'He has delivered'],
  [x('He has trained @N @P in courses'), 'He has taught courses'],
  [x('He has successfully trained @N @P across'), 'He has trained professionals across'],
  [x('(trained|guided|coached) @N (@P)'), '$1 $2'],
  [x(', @N @P trained (?=in )'), ', training professionals '],
];
const CLAIMS = [
  [/corporate training for (?:various |major )?leading companies in the UAE/g, 'corporate training for companies in the UAE'],
  [/(?:,| —) (including|with) corporate training (?:delivered )?(?:directly )?(?:for|to) (?:leading|major) UAE (?:corporate clients|engineering and construction firms|companies|firms)/g, ', $1 corporate training for UAE companies'],
  [/corporate delivery for leading UAE engineering and construction firms/g, 'corporate training for UAE engineering and construction firms'],
  [/His training includes corporate training/g, 'His work includes corporate training'],
  [/Freelance opportunities in real estate, hospitality, and retail branding often match or exceed agency salaries\./g, 'There is freelance work in real estate, hospitality, and retail branding.'],
  [/, where project-based rates often match or exceed agency salaries for designers with/g, ' for designers with'],
  [/ hold stronger hiring prospects and command better salaries\./g, ' have a broader set of skills to show employers.'],
  [/increases both role scope and salary ceiling(?: meaningfully)?/g, 'opens more senior roles'],
  [/increasing both role scope and (?:salary|earning) (?:ceiling|potential)/g, 'opening more senior roles'],
  [/ tend to command genuinely premium freelance and consulting rates well beyond what[^.]*\./g, ' are in a stronger position for freelance and consulting work.'],
  [/ — professionals who continue investing in Cisco certifications after CCNA typically see the steepest salary growth in this career path, since each additional certification level narrows the pool of qualified competitors for the roles it unlocks/g, ''],
  [/The salary gap between professionals with Revit certification and those without it has widened as project teams must now/g, 'Revit skills matter more now because project teams must'],
  [/, keeping salaries and hiring activity strong across experience levels/g, ''],
  [/, and Dubai employers increasingly price that productivity difference into salary offers rather than treating advanced Excel as a baseline expectation with no additional compensation attached/g, ''],
  [/^Beyond salary, the practical advantage/g, 'The practical advantage'],
  [/(<p>|\s)Beyond salary, the practical advantage/g, '$1The practical advantage'],
  [/ for major UAE corporate clients and construction companies/g, ', including corporate training in the UAE'],
  [/world-class certification expertise/g, 'certification expertise'],
  [/^Why is Orbit(?: Training Center)? the best place to learn (.+?) in Dubai\?$/, 'Why learn $1 at Orbit Training Center in Dubai?'],
  [/ is the (?:top|best) choice for mastering /g, ' focuses on '],
  [/(?:discover|see) why our course is the top choice for aspiring ([^.]*?)(?: (?:in|across) the UAE)?\./g, 'see how the course works for aspiring $1.'],
  [/ is Dubai[’']s top ((?:[\w&]+ )*)training, /g, ' is a hands-on $1programme, '],
  [/Our Odoo Development course is Dubai[’']s top choice due to expert trainers, practical project-based learning, and modern facilities\./g, 'It is project-based: you build working Odoo modules in class with a trainer, and you can attend a free demo session before you enrol.'],
  [/^What makes your course the best\?$/, 'What is the Odoo Development course like?'],
  [/Join Dubai[’']s best (?=[A-Z])/gi, 'Join our '],
  [/After completing Dubai[’']s Best /g, 'After completing our '],
  [/Learn with Dubai[’']s leading media training center/gi, 'learn at Orbit Training Center'],
  [/experience the difference of learning with Dubai[’']s leading media training center/g, 'learn by editing real projects'],
  [/Join Dubai[’']s (?:premier|leading) (V-Ray training program)/g, 'Join our $1'],
  [/Master V-Ray rendering with Dubai[’']s leading professional training program\./g, 'Learn V-Ray rendering with hands-on training in Dubai.'],
  [/As Dubai[’']s premier (.+?) training provider, we/g, 'Our $1 training course'],
  [/Our (ArcGIS|Creo Parametric) training course prepare /g, 'Our $1 training course prepares '],
  [/in Dubai[’']s leading organi[sz]ations/g, 'in UAE organizations'],
  [/at Dubai[’']s leading design consultancies and developers/g, 'at design consultancies and developers in Dubai'],
  [/(Transform your design career) with Dubai[’']s leading Autodesk Inventor training program\./g, '$1 with our Autodesk Inventor training program.'],
  [/with Dubai[’']s premier training program\./g, 'at Orbit Training Center in Dubai.'],
  [/Master Autodesk Inventor with Dubai[’']s leading CAD training program\./g, 'Learn Autodesk Inventor with hands-on CAD training in Dubai.'],
  [/with Dubai[’']s premier Fintech Development Course/g, 'with our Fintech Development Course in Dubai'],
  [/, making this the best course for aspiring fintech developers/g, ''],
  [/with Dubai[’']s top-rated AI Prompt Engineering Course/g, 'with our AI Prompt Engineering Course in Dubai'],
  [/Orbit Training Center, Dubai[’']s leading Camtasia training provider, offers expert-led Camtasia Courses/g, 'Orbit Training Center offers trainer-led Camtasia courses in Dubai'],
  [/As a leading (Camtasia|BIM) training provider, we empower/g, 'We train'],
  [/Orbit training center, a leading BIM training provider in Dubai, offers expert-led/gi, 'Orbit Training Center in Dubai offers trainer-led'],
  [/Trust Orbit Digital for industry-leading BIM training in Dubai\./g, 'Book a free demo class to see how the BIM Manager training works.'],
  [/Welcome to the premier AI Web Development course in Dubai!/g, 'Welcome to our AI Web Development course in Dubai.'],
  [/Join the best AI web development course for industry success!/g, 'Join our AI web development course in Dubai.'],
  [/with our industry-leading course in Dubai/g, 'with our course in Dubai'],
  [/with our industry-leading course/g, 'with our hands-on course'],
  [/stands out as the premier professional training program in Dubai, offering unparalleled learning experiences tailored/g, 'is a professional training program in Dubai, with practical projects tailored'],
  [/Certification from Dubai[’']s Premier Training Center/g, 'KHDA-Approved Certificate from Orbit Training Center'],
  [/Dubai[’']s Best AI Marketing Program/g, 'AI Marketing Training in Dubai'],
  [/Expert trainers with industry-leading experience/g, 'Experienced trainers'],
  [/Learn from industry-leading trainers with years of experience/g, 'Learn from experienced trainers'],
  [/Learn from UAE[’']s leading motion graphics professionals/g, 'Learn from an experienced motion graphics trainer'],
  [/Learn from one of the best (.+?) trainers in the UAE/g, 'Learn from an experienced $1 trainer'],
  [/,? recogni[sz]ed as (?:one|some) of the best in the UAE,?/g, ''],
  [/Our trainers are among the best in the UAE, (bringing|with)/g, 'Our trainers have hands-on experience, $1'],
  [/Our trainers have hands-on experience, with years of industry experience\./g, 'Our trainers have years of industry experience.'],
  [/provides top-notch facilities, ensuring students get the best learning experience/g, 'is set up for hands-on practice'],
  [/, the same accreditation standard (?:the )?leading Dubai training institutes use/g, ''],
  [/ — the same accreditation standard (?:the )?leading Dubai training institutes use — and/g, ', and'],
  [/ — the same accreditation standard (?:the )?leading Dubai training institutes use/g, ''],
  [/Professionals from organisations including leading UAE construction, finance, and technology firms have completed courses at Orbit Training Center\./g, ''],
  [/We(?:'|’)ve successfully trained staff from leading construction companies across the UAE, helping them improve estimation accuracy and project outcomes\./g, 'We also deliver corporate estimation training for construction teams in the UAE.'],
  // Named clients nobody has confirmed.
  [/We(?:'|’)ve trained engineers from leading UAE companies including Emirates Engineering, Dubai Electricity and Water Authority, and DMCC\./g, ''],
  [/, and Orbit has trained engineers from leading UAE companies including Emirates Engineering, Dubai Electricity and Water Authority, and DMCC/g, ''],
  [/the exact workflows used by leading companies/g, 'workflows used in UAE companies'],
  [/InDesign is used in leading companies across Dubai and the globe/g, 'InDesign is used by companies in Dubai and worldwide'],
  [/expected by leading developers and design consultancies/g, 'expected by developers and design consultancies'],
  [/work in the leading design agencies/g, 'work in design agencies'],
  [/G\+4 residential villa/g, 'G+1 residential villa'],
  [/G\+5 villa tower/g, 'G+5 residential building'],
  // Exact exam names.
  [/Microsoft Certified: Data Analyst Associate/g, 'Microsoft Certified: Power BI Data Analyst Associate'],
  [/PL-300 Data Analyst Associate/g, 'PL-300 Power BI Data Analyst Associate'],
  [/The CCNA exam fee in the UAE is approximately AED 1,100\./g, 'Cisco sets the CCNA exam fee; check the current price on Cisco\'s website when you book.'],
  [/, with a UAE exam fee of approximately AED 1,100/g, ''],
];
const AR = [
  [/درّب ((?:<a[^>]*>)?كارثيكايان بالاموروجان(?:<\/a>)?) أكثر من 2,000 محترف/g, 'درّب $1 محترفين'],
  [/يرفع نطاق الدور وسقف الراتب/g, 'يفتح أدواراً أعلى'],
  [/يتراوح عمل الرسوم المتحركة المستقل عادة بين 4,000 و15,000 درهم أو أكثر حسب التعقيد\./g, ''],  [/،?\s?وأكثر من (?:500|1,000|2,000) محترف مدرَّب/g, ''],
  [/ ودرّب أكثر من (?:500|1,000|2,000) (?:محترف|متدرب|متخصص)(?= في برامج)/g, ''],
  [/،? ?ودرّب أكثر من (?:500|1,000|2,000) (?:محترف|متدرب|متخصص)(?:اً)?(?: في أوربت)?/g, ''],
  [/تدرّب أكثر من (?:500|1,000|2,000) محترف في (?:مركز )?أوربت[^.]*\.\s?/g, ''],
  [/،? درّب (?:خلالها )?أكثر من (?:500|1,000|2,000) (?:محترف|متدرب|متخصص)(?: في أوربت)?(?=\s*(?:[.،]|—|$))/g, ''],
  [/درّب (خلالها )?أكثر من (?:500|1,000|2,000) (محترف|متدرب|متخصص)/g, 'درّب $1$2ين'],
  [/أرشد أكثر من (?:500|1,000|2,000) محترف/g, 'أرشد محترفين'],
  [/ساعد أكثر من (?:500|1,000|2,000) محترف/g, 'ساعد محترفين'],
  [/ لأكثر من (?:500|1,000|2,000) متخصص/g, ''],
  [/لشركات هندسة وإنشاءات رائدة في (الدولة|الإمارات)/g, 'لشركات هندسة وإنشاءات في $1'],
  [/^لماذا يُعد (?:مركز )?أوربت(?: للتدريب)? أفضل مكان لتعلم (.+?) في دبي؟$/, 'لماذا تتعلم $1 في مركز أوربت للتدريب بدبي؟'],
  [/منصة تصميم الواجهات الرائدة عالمياً/g, 'منصة Figma لتصميم الواجهات'],
  [/مع دورتنا الرائدة في دبي/g, 'مع دورتنا في دبي'],
  [/Microsoft Certified: Data Analyst Associate/g, 'Microsoft Certified: Power BI Data Analyst Associate'],
  [/PL-300 Data Analyst Associate/g, 'PL-300 Power BI Data Analyst Associate'],
  [/يتسع لـ600 مصلٍّ\.7 مليار درهم للمنتجات الطبية المطبوعة ثلاثياً بحلول 2025/g, 'يتسع لـ600 مصلٍّ. كما حددت هيئة الصحة بدبي هدفاً بقيمة 1.7 مليار درهم للمنتجات الطبية المطبوعة ثلاثياً'],
];

const fix = (text, loc) => {
  if (!text) return text;
  let t = text;
  for (const [re, to] of loc === 'ar' ? [...COUNT, ...AR, ...CLAIMS] : [...COUNT, ...CLAIMS]) t = t.replace(re, to);
  return t === text ? text : t.replace(/ {2,}/g, ' ').replace(/ +([,.،])/g, '$1').replace(/<(p|li)>\s*<\/\1>\s*/g, '');
};
const strip = (s) => (s || '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').trim();

// Job titles from the page's own career table, for the answer to its salary question.
function roles(html) {
  for (const table of (html || '').match(/<table[^]*?<\/table>/g) || []) {
    const rows = (table.match(/<tr[^]*?<\/tr>/g) || []).map((r) => (r.match(/<t[hd][^>]*>[^]*?<\/t[hd]>/g) || []).map(strip));
    const i = (rows[0] || []).findIndex((h) => /job title|^role|job role|role in|position|دور|المسمى/i.test(h));
    if (i < 0) continue;
    const list = [...new Set(rows.slice(1).map((r) => r[i]).filter((r) => r && r.length < 60))].slice(0, 4);
    if (list.length > 1) return list;
  }
  return null;
}
const listing = (l) => (l.length > 2 ? `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}` : l.join(' and '));
const SALARY_Q = /\bsalar(?:y|ies)\b|\bearn\b|راتب/i;

function page(rec, loc, plan) {
  const out = {};
  const state = { noted: [rec.fullDescription1, rec.fullDescription2].some((h) => (h || '').includes(NOTE[loc])) };
  for (const f of ['heroDescription', 'mobileDescription', 'webDescription', 'metaDescription']) if (rec[f]) out[f] = fix(cleanText(rec[f]), loc);
  for (const f of ['fullDescription1', 'fullDescription2']) if (rec[f]) out[f] = fix(cleanHtml(rec[f], loc, null, state), loc);
  // A career heading whose whole text was pay figures gets the page's own job titles, or goes.
  const all = `${out.fullDescription1 || ''}${out.fullDescription2 || ''}`;
  for (const f of ['fullDescription1', 'fullDescription2']) {
    if (!out[f] || out[f] === rec[f]) continue;
    out[f] = out[f].replace(/(<h([2-4])[^>]*>(?:(?!<\/h)[^])*(?:Career Path|المسار|المسارات)(?:(?!<\/h)[^])*<\/h\2>)\s*(?=<h([2-4])|$)/g, (m, h, lv, nx) => {
      if (nx && nx > lv) return m;
      const r = roles(all);
      if (!r) return '';
      return `${h}\n<p>${loc === 'ar' ? `من الوظائف المرتبطة بهذه الدورة: ${r.join('، ')}.` : `Roles this training is relevant to include ${listing(r)}.`} ${state.noted ? '' : NOTE[loc]}</p>\n`.replace(' </p>', '</p>');
    });
  }
  const body = `${out.fullDescription1 || ''}${out.fullDescription2 || ''}`;
  const faqs = (rec.faqs || []).map((q) => {
    const question = fix(q.question, loc);
    if (SALARY_Q.test(question) && loc === 'en' && isPay(q.answer)) {
      const r = roles(body);
      return { question, answer: `${r ? `Roles this course is relevant to include ${listing(r)}. ` : ''}Pay depends on the employer, your experience and the projects you can show, so we don't quote a figure. Check current UAE job listings for ${r ? 'those titles' : 'these roles'} to see the ranges employers offer today.` };
    }
    return { question, answer: fix(cleanText(q.answer), loc) };
  }).filter((q) => strip(q.answer));
  if (loc === 'en' && plan) {
    const have = faqs.map((f) => f.question).join('\n');
    for (const f of plan.faqs || []) {
      if (faqs.some((q) => q.question === f.question) || (f.covered && new RegExp(f.covered, 'i').test(have))) continue;
      faqs.push(f.covered ? { question: f.question, answer: f.answer } : f);
    }
  }
  out.faqs = faqs;
  out.curriculum = ((loc === 'en' ? rec.curriculumItems : rec.curriculum) || []).map((c) => fix(c.text, loc));
  if (plan?.title) out.metaTitle = plan.title;
  if (plan?.meta) out.metaDescription = plan.meta;
  return out;
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function diff(rec, loc, plan) {
  const n = page(rec, loc, plan);
  const d = {};
  for (const f of ['heroDescription', 'mobileDescription', 'webDescription', 'fullDescription1', 'fullDescription2', 'metaTitle', 'metaDescription']) if (n[f] !== undefined && n[f] !== rec[f]) d[f] = n[f];
  if (!same(n.faqs.map((f) => [f.question, f.answer]), (rec.faqs || []).map((f) => [f.question, f.answer]))) d.faqs = n.faqs;
  if (!same(n.curriculum, ((loc === 'en' ? rec.curriculumItems : rec.curriculum) || []).map((c) => c.text))) d.curriculum = n.curriculum;
  return d;
}
const trainerFix = (t) => {
  const d = {};
  for (const f of ['bio', 'credentials']) {
    const v = fix(t[f], 'en')?.replace(/, trained (professionals in)/, ', training $1');
    if (v !== (t[f] ?? undefined) && t[f]) d[f] = v;
  }
  return d;
};

async function main() {
  let courses; let trainers; let prisma;
  if (FILE) ({ courses, trainers } = JSON.parse(require('fs').readFileSync(FILE, 'utf8')));
  else {
    require('dotenv').config();
    ({ prisma } = require('@orbit/db'));
    const ord = { orderBy: { position: 'asc' } };
    courses = await prisma.course.findMany({ include: { faqs: ord, curriculumItems: ord, translations: { where: { locale: 'ar' } } } });
    trainers = await prisma.trainer.findMany();
  }
  courses = courses.filter((c) => c.isPublished);
  const work = [];
  for (const c of courses) {
    const d = diff(c, 'en', PLAN.en[c.slug]);
    if (Object.keys(d).length) work.push(['en', c, c, d]);
    for (const t of c.translations) { const a = diff(t, 'ar', PLAN.ar[c.slug]); if (Object.keys(a).length) work.push(['ar', c, t, a]); }
  }
  const tw = trainers.map((t) => [t, trainerFix(t)]).filter(([, d]) => Object.keys(d).length);
  console.log(`${work.length} course records, ${tw.length} trainers to change`);
  if (FILE) return { work, tw, courses };
  if (APPLY) {
    for (const [loc, c, rec, d] of work) {
      const { faqs, curriculum, ...data } = d;
      const ops = [];
      if (loc === 'ar') {
        if (faqs) data.faqs = faqs.map(({ question, answer }) => ({ question, answer }));
        if (curriculum) data.curriculum = curriculum.map((text) => ({ text }));
        ops.push(prisma.courseTranslation.update({ where: { id: rec.id }, data }));
      } else {
        if (Object.keys(data).length) ops.push(prisma.course.update({ where: { id: c.id }, data }));
        if (faqs) ops.push(prisma.courseFaq.deleteMany({ where: { courseId: c.id } }), prisma.courseFaq.createMany({ data: faqs.map(({ question, answer }, position) => ({ courseId: c.id, position, question, answer })) }));
        if (curriculum) c.curriculumItems.forEach((it, i) => { if (it.text !== curriculum[i]) ops.push(prisma.courseCurriculumItem.update({ where: { id: it.id }, data: { text: curriculum[i] } })); });
      }
      await prisma.$transaction(ops);
    }
    for (const [t, data] of tw) await prisma.trainer.update({ where: { id: t.id }, data });
    console.log('applied');
    const { revalidateTag, revalidatePath } = require('../src/lib/revalidate');
    await revalidateTag('courses');
    const paths = [...courses.flatMap((c) => [`/courses/${c.slug}`, ...(c.translations.length ? [`/ar/courses/${c.slug}`] : [])]), ...tw.map(([t]) => `/trainers/${t.slug}`)];
    for (const p of paths) await revalidatePath(p);
    console.log('revalidated', paths.length, 'pages');
    const changed = [...new Set(work.map(([loc, c]) => `${loc === 'ar' ? '/ar' : ''}/courses/${c.slug}`))];
    try { await require('../src/lib/indexnow').submitIndexNow(changed); } catch (e) { console.log('IndexNow:', e.message); }
  }
  process.exit(0);
}
module.exports = { main, diff, page, trainerFix };
if (require.main === module) main().catch((e) => { console.error(e); process.exit(1); });
