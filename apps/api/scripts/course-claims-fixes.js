/* Claim fixes asked for on 15 Dec 2026: the centre-wide "trained" counts, employer-recognition and
 * "international-level" certificate claims, NSE 4 wording on the Fortinet page, payment plans and the
 * Arabic employer-introduction promise.
 *
 * Trainers' own "trained over N professionals" figures stay: they describe the trainer, not the centre.
 * Usage: node scripts/course-claims-fixes.js [--apply]         (idempotent)
 *        node scripts/course-claims-fixes.js --file dump.json  (offline: prints every change, writes nothing)
 */
const APPLY = process.argv.includes('--apply');
const FILE = process.argv.includes('--file') ? process.argv[process.argv.indexOf('--file') + 1] : null;

const CERT = 'KHDA-approved certificate from Orbit Training Center';
const FULL = `You receive a ${CERT}.`;
const REC = '(?:(?:genuinely|widely|officially|equally|highly|also|independently|both) )*(?:recogni[sz]ed|accepted|valued)(?: and (?:recogni[sz]ed|accepted|valued))?';
const OBJ = '(?: (?:by|across|throughout|in|as|for)\\b|\\s*$)[^.!?;<]*?';
const END = '(?=[.!?;]|\\s*$| — | – | -- |, (?:with (?:post|the)|and (?:post|the (?!wider|UAE|Gulf|broader)|because|it |Orbit|training|offers|prepares|positions|is the)|this course|includes|reflecting|giving|positioning|qualifying|plus|built|alongside)| and (?:positions|prepares|aligned|can be)|, which)';
const r = (s, f = 'gi') => new RegExp(s.replace(/@REC/g, REC).replace(/@OBJ/g, OBJ).replace(/@END/g, END), f);

// The sentence says something about who accepts or recognises Orbit's certificate.
const CLAIM = /recogni[sz](?:ed|e|es)\b|\baccepted\b|\baccept\b|\bvalued\b(?! at)|holds? (?:real |genuine |identical )?weight|recogni[sz]ed weight|certificates carry weight|carries weight|international-level|^International certification/i;
const ABOUT = /certif|credential|KHDA/i;
// Qualifications and standards that really are recognised by someone else, or unrelated uses of the word.
const SKIP = /\bGED\b|high[- ]school|secondary|US-recogni|missing|relocation|IGCSE|ACI 318|BS 8110|IEC \d|internationally recogni[sz]ed|CompTIA|globally standardised|Vectorworks Core|most recogni[sz]|landmark|CCNP (?:is|certification)|Cisco's certification track|Cisco Certified|validate existing skills|entry-level IT roles|IT foundation|on-the-job skills|particularly recogni[sz]ed|recogni[sz]e (?:which|when|what)|Composition API|regulatory dimension|industry standards recogni|informal or freelance|formalise your skills|comparing total|DEWA-recogni|In the UAE, solar certification|practical value of this cert|recognised as one of|CCNA is vendor|Online courses|architecture firm responsible|variations are valued|degree carries|more weight|recogni[sz]ed (?:measurement )?standards|vendor certification, which|Adobe XD is recogni|RICS|your lab configurations/i;

const EN = [
  [/exam, which is Nemetschek's recogni[sz]ed credential/g, "exam, which is Nemetschek's own credential"],
  [/exam, Nemetschek's recogni[sz]ed credential/g, "exam, Nemetschek's own credential"],
  [/you’ll receive a Professional E-Commerce Marketing Certification, which is recogni[sz]ed globally/g, 'you’ll receive a KHDA-approved certificate in e-commerce marketing'],
  [/in 2D drafting and 3D modeling to international and UAE-recogni[sz]ed certification standard/g, 'in 2D drafting and 3D modeling and ends with a KHDA-approved certificate'],
  [/, with Orbit's certification recogni[sz]ed by UAE employers and aligned with KHDA quality standards/g, ', and Orbit issues a KHDA-approved course certificate'],
  [/both are recogni[sz]ed equally, since they/g, 'both lead to the same certificate, since they'],
  [/combines a recogni[sz]ed certificate/g, 'combines a KHDA-approved certificate'],
  [/, so your qualification holds identical weight with UAE employers[^.]*/g, ''],
  [/, making it a recogni[sz]ed credential[^.]*/g, ''],
  [/(?:,| —) giving your (?:completion )?certificate (?:recogni[sz]ed standing|genuine weight)[^.,]*(?:, whether you're[^.]*)?/g, ''],
  [/ that attests to your competence and act as a ticket[^.]*/g, ''],
  [/^Many Dubai tech companies specifically ask for KHDA-recogni[sz]ed certifications when hiring\./g, ''],
  [/ — a real, practical distinction Dubai hiring managers[^.]*/g, ''],
  [/, meaning it is a certificate that works in your application — not just on your shelf/g, ''],
  [/ with a certificate UAE employers recogni[sz]e/g, ' with a KHDA-approved certificate'],
  [/ that (?:UAE employers|employers throughout Dubai) (?:accept|recogni[sz]e)(?: and value)?/g, ''],
  [/, making it recogni[sz]ed by[^.]*|, making it genuinely recogni[sz]ed by[^.]*/g, ''],
  [r('KHDA-approved with a certificate @REC@OBJ(?=[.]|, built)'), 'KHDA-approved'],
  [/^(Orbit Training Center) is KHDA-approved, (?:and|meaning) .*certifi.*(?:recogni[sz]ed|accepted)[^]*$/i, '$1 is KHDA-approved, and you receive its KHDA-approved certificate when you complete the course.'],
  [/^Certification (?:that is )?recogni[sz]ed (?:by|in)[^.]*$/i, `${CERT[0].toUpperCase()}${CERT.slice(1)}`],
  [r('\\b(a|our Training Center|gain|Training Center) certification,?(?: that.s| that is| which is)? @REC(?: (?:by|in|throughout|across)\\b)[^.;]*?@END'), (m, a) => (/gain/i.test(a) ? 'gain a KHDA-approved certificate' : 'a KHDA-approved certificate')],
  // Questions.
  [/^What (?:is|are) (?:an? )?(.*?certifi\w*), and is (.*?certificate) recogni[sz]ed[^?]*\?/i, 'What is a $1, and is $2 KHDA-approved?'],
  [/^What is an? (.*?) course and is the certification recogni[sz]ed[^?]*\?/i, 'What is a $1 course, and is the certificate KHDA-approved?'],
  [/^Is the CCNA certificate recogni[sz]ed[^?]*\?/i, "Is Orbit's CCNA course certificate KHDA-approved?"],
  [/^Is an? (.*?certif\w*)(?: genuinely)? recogni[sz]ed[^?]*\?/i, "Is Orbit's $1 KHDA-approved?"],
  [/^Is ((?!the |this |Orbit)[\w.+ ]+?) certification recogni[sz]ed[^?]*\?/, "Is Orbit's $1 certificate KHDA-approved?"],
  [/^Is (.*?certif\w*.*?)(?: genuinely)? recogni[sz]ed[^?]*\?/i, 'Is $1 KHDA-approved?'],
  // Autodesk/Microsoft credentials: keep the exam, drop the reach claim.
  [/,? which is recogni[sz]ed globally(?: rather than only (?:within|in) the UAE)?/gi, ', issued by the software vendor'],
  [/ exam, which carries global recognition/gi, ' exam'],
  [/a vendor credential recogni[sz]ed well beyond[^.,<]*/gi, 'a credential issued by Autodesk'],
  [/internationally portable credential/gi, 'vendor-issued credential'],
  [/industry-recogni[sz]ed (BIM certifications|credentials)/gi, 'vendor $1'],
  [/industry-recogni[sz]ed expertise and certification/gi, `new skills and a ${CERT}`],
  // Adjectives.
  [/(?:an |a )?(?:UAE|industry|employer|Dubai|KHDA)-recogni[sz]ed (?:and KHDA-approved|, KHDA-approved)/gi, 'KHDA-approved'],
  [/KHDA-approved, UAE-recogni[sz]ed/gi, 'KHDA-approved'],
  [/\ban (industry|employer)-recogni[sz]ed/gi, 'a KHDA-approved'],
  [/Gain industry-recogni[sz]ed Cisco certification/g, 'Prepare for Cisco certification exams'],
  [/(?:UAE|industry|employer|Dubai|KHDA)-recogni[sz]ed/gi, 'KHDA-approved'],
  [/\ban? (?:industry )?recogni[sz]ed ((?:digital marketing |Odoo developer |training )?(?:certificat\w*))/gi, 'a KHDA-approved $1'],
  [/(identical|same) recogni[sz]ed/gi, '$1 KHDA-approved'],
  [/\b(?:an )?international-level (Microsoft training )?certificat(?:e|ion)/gi, 'a KHDA-approved $1certificate'],
  [/(course delivers|awards|earn) an? a KHDA/gi, '$1 a KHDA'],
  // Whole clauses.
  [r('an Orbit Training Center certificate @REC@OBJ@END'), `a ${CERT}`],
  [r('(?:,| —) (?:and |with |meaning )?(?:the |your |our |its )?(?:[\\w.+-]+ ){0,5}?certificat\\w+(?: you receive)? (?:is|are) (?:also )?@REC@OBJ@END'), ''],
  [r('(KHDA-approved(?: curriculum)?(?: \\([^)]*\\))?),? (?:and(?: is| it is)?|which means it is|meaning (?:it is|it.s|they are|the certificate(?: issued)? is|your (?:completion |course )?certificate is)|making it) @REC@OBJ@END'), '$1'],
  [r('(KHDA-approved curriculum|KHDA-approved|KHDA standards|KHDA training standards|KHDA quality standards)(?:,| —)? (?:and |which means |meaning )?(?:is |are )?@REC@OBJ@END'), '$1'],
  [r('KHDA-approved, (?:meaning|which means) (?:that )?UAE employers[^.]*?@END'), 'KHDA-approved'],
  [r(', (?:meaning|which) UAE employers recogni[sz]e[^.]*?@END'), ''],
  [r(', @REC@OBJ@END'), ''],
  [r('(certificat(?:e|es|ion))(?: that.s| that is| that are)?,? (?:which is |that is )?@REC@OBJ@END'), '$1'],
];

const ONE = {
  'react-js-course-in-dubai': [[' This is recognised by UAE private sector companies, free zone employers, and government digital agencies.', '']],
  'navisworks-course': [[' It is accepted by consultancies, contractors, and project owners including firms working on Dubai Municipality-mandated BIM projects.', '']],
  'linux-server-course-in-dubai': [['Advanced technical skills recognized by UAE employers', 'Practical Linux server administration skills']],
  'windows-server-course-in-dubai': [['Recognized across industries', 'KHDA-approved certificate']],
  'interior-design-certified-diploma-course-dubai': [['want a recognised certificate', 'want a KHDA-approved certificate'], ['combines a recognised certificate', 'combines a KHDA-approved certificate']],
  'fintech-development-course-in-dubai': [['Is this course recognized in the UAE job market?', 'Do I receive a certificate for this course?']],
  'solar-professional-course': [['What solar certification is recognized in the UAE?', 'What solar certification does this course give?']],
  'fortinet-fortigate-firewall-course-in-dubai': [
    ['Perfect for beginners and professionals seeking Fortinet NSE 4 certification and career growth in network security.', 'For beginners and professionals preparing for the Fortinet NSE 4 exam and network security roles.'],
    ['Whether you’re exploring FortiGate essentials or aiming for NSE 7 Network Security Architect roles, our course equips you with in-demand skills and an NSE 4 certification.', 'The course builds practical FortiGate skills and prepares you for Fortinet’s NSE 4 (FortiOS Administrator) exam, which you book with Pearson and pass separately. Fortinet issues the NSE 4 certification; Orbit Training Center issues a KHDA-approved course certificate.'],
    ['With an NSE 4 certification, you’ll stand out in job applications, whether working on FortiGate configuration or NSE 7 projects.', 'If you go on to pass Fortinet’s NSE 4 exam, you can add that certification to your CV alongside your Orbit certificate.'],
    ['>NSE 4 certification<', '>KHDA-approved course certificate; prepares you for the Fortinet NSE 4 exam (taken separately)<'],
    ['aiming for Fortinet NSE 4 certification', 'preparing for the Fortinet NSE 4 exam'],
    ['Whether you’re starting fresh or seeking NSE 4 certification, this course fits your goals.', 'It suits both complete beginners and people preparing for the NSE 4 exam.'],
    ['Earn an NSE 4 certification to boost your career in Dubai’s tech world.', 'The course also prepares you for Fortinet’s NSE 4 exam, which you book and pass separately.'],
    ['You’ll gain skills in FortiGate configuration and earn an NSE 4 certification.', 'You’ll gain skills in FortiGate configuration and prepare for Fortinet’s NSE 4 exam, which you book and pass separately.'],
    ['you’ll excel in job markets, including NSE 7 Network Security Architect roles.', 'you’ll have a base for Fortinet’s higher levels, NSE 5 to NSE 7.'],
    ['preparing you for real network security roles and Fortinet NSE certification alongside the practical skills themselves', 'preparing you for network security roles and for Fortinet’s NSE 4 exam'],
  ],
};
const ONE_AR = {
  'fortinet-fortigate-firewall-course-in-dubai': [
    ['بنهاية الدورة، ستحصل على شهادة Fortinet NSE 4، جاهزاً', 'تؤهلك الدورة لامتحان Fortinet NSE 4، الذي تحجزه وتجتازه بشكل منفصل، وتكون جاهزاً'],
    ['الساعين لشهادة Fortinet NSE 4', 'الذين يستعدون لامتحان Fortinet NSE 4'],
  ],
};

const COUNTS = [
  [/(?:Over|More than) [\d,]+\+? professionals have (?:been trained|trained|completed (?:their )?training) at Orbit(?: Training Center)?[^.]*?, and every learner/g, 'Every learner'],
  [/Orbit(?: Training Center)? has trained (?:over|more than) [\d,]+\+? professionals[^.]*?, and every graduate/g, 'Every graduate'],
  [/\s*(?:Over|More than) [\d,]+\+? professionals have (?:been trained|trained|completed (?:their )?training) at Orbit(?: Training Center)?[^.<]*\./g, ''],
  [/\s*Orbit(?: Training Center)? has trained (?:over|more than) [\d,]+\+? professionals[^.<]*\./g, ''],
];
// Statements about how employers treat a KHDA-approved certificate, with nothing to back them.
const IMPLIED = [
  [/KHDA-approved, meaning it.s recogni[sz]ed by contracting firms, consultancies, and developers across the UAE/g, 'KHDA-approved'],
  [/BIM compliance requirements recogni[sz]ed by UAE employers/g, 'BIM compliance requirements'],
  [/,? and KHDA recognition is the standard UAE employers use to verify training credentials/g, ''],
  [/ ?Employers in the UAE, particularly in IT and engineering roles, treat KHDA-approved certificates as[^.<]*\./g, ''],
  [/ ?Employers treat KHDA-approved certificates as evidence of structured, assessed training rather than self-study\./g, ''],
  [/, which adds local validation for UAE employers/g, ''],
  [/ — the same standard UAE employers check when reviewing technical certificates/g, ''],
  [/, (?:meaning your certificate carries|meaning it carries|carrying) the Knowledge and Human Development Authority mark that (?:UAE|Dubai) employers use to verify[^.<]*/g, ''],
  [/ ?For roles in DIFC, JAFZA, or Dubai Internet City, a KHDA-approved certificate meets[^.<]*\./g, ''],
  [/, and KHDA alignment means UAE employers in architecture, engineering, and construction treat the certificate as a verified qualification/g, ''],
  [/ and meets Dubai Municipality professional standards/g, ''],
  [/The curriculum is aligned with Dubai Municipality drawing submission standards and KHDA-recogni[sz]ed[^.<]*\./g, `The curriculum is aligned with Dubai Municipality drawing submission standards. ${FULL}`],
  [/In the UAE, solar certification recogni[sz]ed by employers and DEWA-registered contractors includes training aligned with the DEWA Shams Dubai framework and IEC 62446 standards\./g, 'The training is aligned with the DEWA Shams Dubai framework and IEC 62446 standards.'],
  [/Yes, our course follows Dubai and UAE fintech regulations, and our certification is highly valued by[^.<]*\./g, `Yes. ${FULL} The course content follows Dubai and UAE fintech regulations.`],
];
const PAY = [
  [/ ?Payment plans and group rates are available on request\./g, ' Contact us for the current fee and group rates.'],
  [/ ?Flexible payment plans are also available, with fee instal?lments[^.<]*\./g, ''],
];

// ---------- Arabic ----------
const AR = [
  [/(?:يوفر|يقدّم) مركز أوربت مساعدة فعلية للطلاب عبر (مراجعة [^.<]*?) وربطهم بفرص(?: عمل)? لدى[^.<]*\./g, 'يقدّم مركز أوربت دعماً للمتدربين في البحث عن عمل يشمل $1.'],
  [/ ومعترف بها لدى أصحاب العمل الإماراتيين، بما فيهم أقسام هندسة بلدية دبي[^.<]*/g, ''],
  [/(شهادة معتمدة من KHDA) ومعترف بها في الإمارات/g, '$1'],
  [/، أي أنها شهادة تؤدي دورها فعلاً في طلب التوظيف[^.<]*/g, ''],
  [/ وتلبي المعايير المهنية لبلدية دبي/g, ''],
  [/غير مضمون تعاقدياً/g, 'غير مضمون'],
  [/تدرّب أكثر من 1,000 محترف في مركز أوربت، حاصلين على شهادات معتمدة من KHDA ومقبولة لدى أصحاب العمل في الإمارات/g, 'تحصل عند إتمام الدورة على شهادة معتمدة من KHDA من مركز أوربت'],
  [/شهادة تدريب Microsoft دولية المستوى معترف بها لدى أصحاب العمل[^.<]*/g, 'شهادة تدريب معتمدة من KHDA'],
  [/شهادة معتمدة ومعترف بها في الإمارات/g, 'شهادة معتمدة من KHDA'],
  [/شهادة معتمدة من مركزنا التدريبي معترف بها على نطاق واسع[^.<]*/g, 'شهادة معتمدة من KHDA من مركز أوربت'],
  [/وشهادتنا معترف بها لدى[^.<]*/g, 'وشهادة معتمدة من KHDA من مركز أوربت'],
  [/الشهادة معترف بها (?:لدى|في)[^.<]*/g, 'الشهادة معتمدة من KHDA'],
  [/يُعترف بحاملي الشهادة لدى[^.<]*/g, 'يحصل المتدرب على شهادة معتمدة من KHDA'],
  [/على شهادة معترف بها لدى[^.<]*/g, 'على شهادة معتمدة من KHDA'],
  [/وشهادة معترف بها من الشرك[^.،<]*/g, 'وشهادة معتمدة من KHDA'],
  [/، ما يعني اعتراف أصحاب العمل[^.<]*/g, ''],
  [/، ما يجعلها اعتماداً معترفاً به[^.<]*/g, ''],
  [/، م(?:ا|ما) يجعلها معترفاً بها[^.<]*/g, ''],
  [/، لذا تحمل الشهادة وزناً معترفاً به[^.<]*/g, ''],
  [/اعتمادات معترف بها في سوق دبي التنافسي/g, 'شهادات BIM من الجهات المصدرة لها'],
  [/، أي أن الشهادة الصادرة معترف بها[^.<]*/g, ''],
  [/، أي أن الهيئة تعترف بها دليلاً[^.<]*/g, ''],
  [/، أي (?:أنها معترف بها لدى|يعترف بها أصحاب العمل)[^.،—<]*?(?:دليلاً[^.،<]*)?(?= —|[.،<]|$)/g, ''],
  [/،? ?و?(?:يعترف|تعترف) بها أصحاب العمل[^.،—<]*?(?= —|[.،<]|$)/g, ''],
  [/،? ?و?(?:معترف(?:اً)? بها|مقبولة|معترف بها ومقبولة) (?:لدى|من قبل)[^.،—<]*?(?= —|[.،<]|$)/g, ''],
  [/وهل (شهادة [^؟]*?|الشهادة) معترف بها (?:خارج|في)[^؟]*؟/g, 'وهل $1 معتمدة من KHDA؟'],
  [/ ?المعترف(?:ة)? به(?:ا)? عالمياً(?: لا داخل الإمارات فقط)?/g, ''],
  [/\s*ويحرص فريق التوظيف بالمركز على متابعة دورية مع الخريجين[^.<]*\.?/g, ''],
  [/يوفر مركز أوربت مساعدة فعلية للطلاب عبر (مراجعة .*?) وربطهم بفرص لدى[^.<]*\./g, 'يقدّم مركز أوربت دعماً للمتدربين في البحث عن عمل يشمل $1.'],
  [/يقدّم مركز أوربت مساعدة فعلية للطلاب عبر (مراجعة .*?) وربطهم بفرص لدى[^.<]*\./g, 'يقدّم مركز أوربت دعماً للمتدربين في البحث عن عمل يشمل $1.'],
];

const run = (t, rules) => rules.reduce((o, [f, x]) => (typeof f === 'string' ? o.split(f).join(x) : o.replace(f, x)), t);
const fallbacks = [];
function sentence(s, slug) {
  if (!CLAIM.test(s) || !ABOUT.test(s) || SKIP.test(s)) return s;
  const lead = s.match(/^\s*/)[0]; let t = s.slice(lead.length);
  const tail = t.match(/\s*$/)[0]; t = t.slice(0, t.length - tail.length);
  let o = run(t, EN);
  if (CLAIM.test(o) && ABOUT.test(o) && !SKIP.test(o)) {
    o = /[.!]$/.test(t) ? FULL : /\?$/.test(t) ? o : `${CERT[0].toUpperCase()}${CERT.slice(1)}`;
    fallbacks.push([slug, t, o]);
  }
  return lead + o + tail;
}
function english(t, slug) {
  if (typeof t !== 'string' || !t) return t;
  let o = run(t, [...(ONE[slug] || []), ...COUNTS, ...IMPLIED, ...PAY]);
  if (slug === 'esri-arcgis-course') o = o.replace(/Yes, we offer flexible payment plans\.[^<]*/, 'Contact our admissions team for the current fee and how it can be paid.');
  o = o.split(/(<[^>]+>)/).map((x) => (x.startsWith('<') ? x : x.split(/(?<=[.!?])(?=\s)/).map((s) => sentence(s, slug)).join(''))).join('');
  // Two sentences reduced to the same statement: keep the first.
  const i = o.indexOf(FULL);
  if (i >= 0 && t.split(FULL).length < 3) o = o.slice(0, i + FULL.length) + o.slice(i + FULL.length).split(` ${FULL}`).join('').split(`<li>${FULL}</li>`).join('').split(`<p>${FULL}</p>`).join('');
  return o === t ? t : o.replace(/^ +/, '');
}
const arabic = (t, slug) => (typeof t === 'string' && t ? run(t, [...(ONE_AR[slug] || []), ...AR]) : t);
const deep = (v, fn) => (typeof v === 'string' ? fn(v) : Array.isArray(v) ? v.map((x) => deep(x, fn))
  : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deep(x, fn)])) : v);

const FIELDS = ['heroDescription', 'mobileDescription', 'webDescription', 'fullDescription1', 'fullDescription2', 'metaDescription'];
function plan(c) {
  const ops = [];
  const pick = (o, keys, fn) => { const d = {}; for (const k of keys) { const v = fn(o[k]); if (v !== o[k]) d[k] = v; } return d; };
  const push = (model, o, d) => Object.keys(d).length && ops.push({ model, id: o.id, data: d, old: o });
  push('course', c, pick(c, FIELDS, (t) => english(t, c.slug)));
  for (const q of c.faqs) push('courseFaq', q, pick(q, ['question', 'answer'], (t) => english(t, c.slug)));
  for (const i of c.curriculumItems) push('courseCurriculumItem', i, pick(i, ['text'], (t) => english(t, c.slug)));
  for (const t of c.translations) {
    const d = pick(t, FIELDS, (x) => arabic(x, c.slug));
    for (const k of ['faqs', 'curriculum']) { const v = deep(t[k], (x) => arabic(x, c.slug)); if (JSON.stringify(v) !== JSON.stringify(t[k])) d[k] = v; }
    push('courseTranslation', t, d);
  }
  return ops;
}
module.exports = { plan, fallbacks, english };

async function main() {
  let prisma; let courses;
  if (FILE) courses = JSON.parse(require('fs').readFileSync(FILE, 'utf8')).courses;
  else {
    require('dotenv').config();
    ({ prisma } = require('@orbit/db'));
    courses = await prisma.course.findMany({ include: { faqs: true, curriculumItems: true, translations: true } });
  }
  const planned = courses.map((c) => [c, plan(c)]).filter(([, o]) => o.length);
  const ops = planned.flatMap(([, o]) => o);
  console.log(`${ops.length} records, ${planned.length} courses ${APPLY ? '(applying)' : '(dry run)'}`);
  if (APPLY && prisma) {
    if (ops.length) {
      await prisma.$transaction(ops.map((o) => prisma[o.model].update({ where: { id: o.id }, data: o.data })));
      try { await require('../src/lib/indexnow').submitIndexNow(planned.map(([c]) => `/courses/${c.slug}`)); } catch (e) { console.log('IndexNow:', e.message); }
      console.log('applied');
    }
    const { revalidateTag, revalidatePath } = require('../src/lib/revalidate');
    await revalidateTag('courses');
    const paths = courses.flatMap((c) => [`/courses/${c.slug}`, ...(c.translations.length ? [`/ar/courses/${c.slug}`] : [])]);
    for (const p of paths) await revalidatePath(p);
    console.log('revalidated', paths.length, 'course pages');
  }
  process.exit(0);
}
if (require.main === module) main().catch((e) => { console.error(e); process.exit(1); });
