/**
 * Content fixes from the 14 Dec 2026 SEO audit (seo-audit.md). One pass over the live data:
 *
 *  1  Arabic course text that names a different trainer from the English page
 *  2  internal links to dead root-level course URLs (/x-course-in-dubai -> /courses/x-…)
 *  3  internal links that go through a redirect (rewritten to the final URL, no trailing slash)
 *  4  HTML stored in plain-text course fields (hero / short descriptions) -> plain paragraphs
 *  5  inconsistent facts (Karthikayan "13+ years", Shabeer's trained count, page copy figures)
 *  6  certificate labels: one "KHDA Approved Certificate in <subject>" per course
 *  7  trainer titles that contradicted their own bios
 *  8  duplicate / cannibalising posts: unpublished and 301-redirected to the strongest post
 *  10 course meta titles over 60 chars / mixed suffixes; blog meta descriptions over 160 chars;
 *     "&amp;" in post titles
 *  11 FAQs for the three courses that had none
 *  12 "Orbit Training Centre" -> "Orbit Training Center"
 *
 *   node scripts/seo-audit-fixes.js            # dry run, writes /root/seo-audit-fixes-report.json
 *   node scripts/seo-audit-fixes.js --apply
 * Safe to re-run: a second run finds nothing left to change.
 */
require('dotenv').config();
const fs = require('fs');
const { prisma } = require('@orbit/db');
const { revalidateTag } = require('../src/lib/revalidate');

const APPLY = process.argv.includes('--apply');
const REPORT = process.env.REPORT || '/root/seo-audit-fixes-report.json';
const report = { changes: [], problems: [] };
const note = (kind, where, before, after) => report.changes.push({ kind, where, before: String(before ?? '').slice(0, 300), after: String(after ?? '').slice(0, 300) });

// ---------------------------------------------------------------------------------------------
// 1. Arabic trainer sentences. [slug, field, from, to]; to '' deletes the sentence.
const AR = {
  mukesh: 'موكيش رايا، مدرب BIM ونظم المعلومات الجغرافية والتصميم الإنشائي بخبرة تدريبية 11 عاماً، درّب أكثر من 1,000 متدرب في أوربت',
  shabeer: 'شبير إسماعيل، رئيس قسم تقنية المعلومات والهندسة في أوربت، بخبرة تزيد على 15 عاماً، درّب أكثر من 1,000 متدرب',
  nkumar: 'إن كومار، مدرب تطوير الويب بخبرة 6 سنوات',
  nkumarLong: 'إن كومار، مدرب تطوير الويب بخبرة 6 سنوات في تطوير الواجهات الأمامية والخلفية والتطبيقات المتكاملة',
  ahmed: 'أحمد علي، مدرب التسويق الرقمي والذكاء الاصطناعي والتصميم الإبداعي بخبرة 8 سنوات',
  kbala: 'ك. بالاموروجان، مدرب تحليل البيانات وباور بي آي وإكسل بخبرة 8 سنوات',
};
const strongName = (s) => s.replace(/^([^،]+)،/, '<strong>$1</strong>،');
const SHORT = ['mobileDescription', 'webDescription'];
const AR_EDITS = [
  ['figma-ui-ux-course-in-dubai', SHORT, 'بإشراف جورايج ف. يو. — خبرة 6 أعوام وأكثر من 500 محترف مدرَّب — تعمل', 'بإشراف إن كومار — مدرب تطوير الويب بخبرة 6 سنوات — تعمل'],
  ['digital-marketing-course', SHORT, 'يقدّم الدورة جورايج ف. يو.، بخبرة 6 أعوام تدريب في الإمارات، وتمنحك', `يقدّم الدورة ${AR.ahmed}، وتمنحك`],
  ['digital-marketing-course', ['fullDescription2'], 'درّب <strong>جورايج ف. يو.</strong>، بخبرة 6 أعوام، أكثر من 500 محترف عبر تخصصات تقنية وتسويقية في مركز أوربت. ', ''],
  ['esri-arcgis-course', ['fullDescription2'], 'يقدّم الدورة <strong>أرجون مينون</strong>، مدرب GIS وبيانات مكانية بخبرة تفوق 10 أعوام في مشاريع دبي عبر التخطيط الحضري والبنية التحتية للمرافق والعمل البيئي.', `يقدّم الدورة ${strongName(AR.mukesh)}.`],
  ['social-media-marketing-course', ['fullDescription2'], 'تُقدَّم الدورة بواسطة <strong>أنانيا ماثور</strong>، مدربة تسويق رقمي بخبرة 8 أعوام درّبت أكثر من 700 محترف عبر تخصصات وسائل التواصل وSEO وتسويق التجارة الإلكترونية في مركز أوربت.', `يقدّم الدورة ${strongName(AR.ahmed)}.`],
  ['e-commerce-marketing', ['fullDescription2'], 'تقدّم الدورة <strong>أنانيا ماثور</strong>، مدربة تسويق رقمي بخبرة 8 أعوام درّبت أكثر من 700 محترف في التجارة الإلكترونية والسوشيال ميديا وSEO.', `يقدّم الدورة ${strongName(AR.ahmed)}.`],
  ['canva-course-in-dubai', ['fullDescription2'], 'تُقدَّم دورة Canva بواسطة <strong>أنانيا ماثور</strong>، مدربة تسويق رقمي وتصميم محتوى بخبرة 8 أعوام، درّبت أكثر من 700 محترف عبر تخصصات وسائل التواصل وتصميم المحتوى والتسويق الرقمي في مركز أوربت.', `يقدّم دورة Canva ${strongName(AR.ahmed)}.`],
  ['python-course-in-dubai', SHORT, 'يوجّهك المدرب جورايج ف. يو.، بخبرة 6 أعوام وأكثر من 500 محترف مدرَّب، عبر', `يوجّهك المدرب ${AR.nkumar}، عبر`],
  ['python-course-in-dubai', ['fullDescription2'], 'يقدّم الدورة <strong>جورايج ف. يو.</strong>، مدرب بخبرة 6 أعوام وأكثر من 500 محترف مدرَّب عبر البرمجيات وPython والتخصصات التقنية في مركز أوربت. ', ''],
  ['website-development-course', SHORT, 'يقدّم البرنامج جورايج ف. يو.، مدرب بخبرة 6 أعوام، ويغطي', `يقدّم البرنامج ${AR.nkumar}، ويغطي`],
  ['website-development-course', ['fullDescription2'], 'درّب <strong>جورايج ف. يو.</strong> أكثر من 500 محترف في تخصصات البرمجيات والتطوير التقني عبر الإمارات.', `يقدّم البرنامج ${strongName(AR.nkumarLong)}.`],
  ['microsoft-office-advance-course', SHORT, 'يقدّم الدورة جورايج ف. يو. بخبرة 6 أعوام ودرّب أكثر من 500 محترف، وتمنح', `يقدّم الدورة ${AR.kbala}، وتمنح`],
  ['microsoft-office-advance-course', ['fullDescription2'], 'يقدّم الدورة <strong>جورايج ف. يو.</strong>، مدرب بخبرة 6 أعوام درّب أكثر من 500 محترف في المهارات التقنية والحاسوبية بأوربت. ', ''],
  ['fortinet-fortigate-firewall-course-in-dubai', ['fullDescription2'], 'يقدّم الدورة <strong>جورايج ف. يو.</strong>، مدرب أنظمة وبرمجيات تقنية بخبرة 6 أعوام، درّب أكثر من 500 محترف عبر تخصصات الشبكات والسحابة وأمن تقنية المعلومات في مركز أوربت.', `يقدّم الدورة ${strongName(AR.shabeer)}.`],
  ['ai-prompt-engineering-course', ['fullDescription2'], 'تقدّم الدورة <strong>جورايج ف. يو.</strong>، مدرب بخبرة 6 أعوام درّب أكثر من 500 محترف في التخصصات البرمجية والتقنية بأوربت.', `يقدّم الدورة ${strongName(AR.ahmed)}.`],
  ['game-development-course-in-dubai', ['fullDescription2'], 'تقدّم الدورة <strong>جورايج ف. يو.</strong>، مدرب بخبرة 6 أعوام درّب أكثر من 500 محترف في تطوير البرمجيات والبرمجة والهندسة بأوربت، بنفس النهج المنظّم القائم على المشاريع.', `يقدّم الدورة ${strongName(AR.nkumar)}، بنفس النهج المنظّم القائم على المشاريع.`],
  ['mern-stack-course-in-dubai', SHORT, 'يقدّم الدورة جورايج ف. يو.، بخبرة 6 أعوام وأكثر من 500 محترف مدرَّب، وتمنح', `يقدّم الدورة ${AR.nkumar}، وتمنح`],
  ['mern-stack-course-in-dubai', ['fullDescription2'], 'يقدّم الدورة <strong>جورايج ف. يو.</strong>، مدرب بخبرة 6 أعوام درّب أكثر من 500 محترف عبر تخصصات تطوير البرمجيات في مركز أوربت.', `يقدّم الدورة ${strongName(AR.nkumarLong)}.`],
  ['power-bi-course', SHORT, 'تقدّم الدورة جورايج ف. يو.، مدرب بخبرة 6 أعوام درّب أكثر من 500 محترف في ذكاء الأعمال وتحليل البيانات.', `يقدّم الدورة ${AR.kbala}.`],
  ['power-bi-course', ['fullDescription2'], 'تقدّم الدورة <strong>جورايج ف. يو.</strong>، مدربة بخبرة 6 أعوام درّبت أكثر من 500 محترف في ذكاء الأعمال وتحليل البيانات. ', ''],
  ['vibe-coding-course', SHORT, 'يقدّم الدورة جورايج ف. يو.، بخبرة 6 أعوام درّب خلالها أكثر من 500 محترف، وتغطي', `يقدّم الدورة ${AR.ahmed}، وتغطي`],
  ['vibe-coding-course', ['fullDescription2'], 'يقدّم الدورة <strong>جورايج ف. يو.</strong>، مدرب بخبرة 6 أعوام درّب أكثر من 500 محترف عبر Python وPHP وتخصصات برمجية لشركات إماراتية رائدة.', `يقدّم الدورة ${strongName(AR.ahmed)}.`],
  ['data-analytics-training-course', SHORT, 'يقدّم الدورة جورايج ف. يو.، مدرب بيانات وبرمجيات بخبرة 6 أعوام، وتغطي', `يقدّم الدورة ${AR.kbala}، وتغطي`],
  ['data-analytics-training-course', ['fullDescription2'], 'يقدّم الدورة <strong>جورايج ف. يو.</strong>، درّب أكثر من 500 محترف عبر البرمجة والبيانات والبرمجيات في مركز أوربت خلال 6 أعوام من الممارسة الإماراتية. ', ''],
];
// Arabic instructor fields now mirror the English assignment (the page itself reads it from there).
const TRAINER_AR = {
  'karthikayan-balamurugan': ['كارثيكايان بالاموروجان', 'مدرب CAD وBIM والتصوّر ثلاثي الأبعاد بخبرة تتجاوز 15 عاماً في 8 دول.'],
  'mukesh-raiya': ['موكيش رايا', 'مدرب BIM ونظم المعلومات الجغرافية والتصميم الإنشائي بخبرة تدريبية 11 عاماً، درّب أكثر من 1,000 متدرب في أوربت.'],
  'nishank-kumar': ['نيشانك كومار', 'مدرب CAD وBIM وMEP بخبرة تزيد على 6 سنوات.'],
  'shabeer-ismail': ['شبير إسماعيل', 'رئيس قسم تقنية المعلومات والهندسة في أوربت، بخبرة تزيد على 15 عاماً، درّب أكثر من 1,000 متدرب.'],
  'n-kumar': ['إن كومار', 'مدرب تطوير الويب بخبرة 6 سنوات في تطوير الواجهات الأمامية والخلفية والتطبيقات المتكاملة.'],
  'ahmed-ali': ['أحمد علي', 'مدرب التسويق الرقمي والذكاء الاصطناعي والتصميم الإبداعي بخبرة 8 سنوات.'],
  'satayam-jangid': ['ساتيام جانجيد', 'مدرب تصميم CAD الميكانيكي بخبرة 7 سنوات في التصميم البارامتري ثلاثي الأبعاد.'],
  'k-balamurugan': ['ك. بالاموروجان', 'مدرب تحليل البيانات وباور بي آي وإكسل بخبرة 8 سنوات.'],
  'p-kumari': ['بي كوماري', 'مدربة برامج المحاسبة بخبرة 3 سنوات في Tally وQuickBooks وOdoo.'],
};

// ---------------------------------------------------------------------------------------------
// 2/3. Links. Old root-level slugs with no redirect of their own.
const OLD_SLUGS = {
  '/3ds-max-training-dubai': '/courses/3ds-max-training-course-in-dubai',
  '/autocad-training-dubai': '/courses/autocad-training-course-in-dubai-4',
  '/inventor-training-dubai': '/courses/autodesk-inventor-course',
};

// ---------------------------------------------------------------------------------------------
// 6. Certificate subject per course; everything else comes from the course name.
const CERT_SUBJECT = {
  'autocad-electrical-course': 'AutoCAD Electrical',
  'html-web-development-course': 'Frontend Development',
  'vibe-coding-course': 'Vibe Coding',
  'revit-bim-training-course': 'Revit BIM',
  'revit-architecture-training-course-dubai': 'Revit Architecture',
  'revit-courses': 'Revit',
  'wordpress-development-training': 'WordPress Development',
  'search-engine-optimization-training': 'SEO',
  'vray-training-course-in-dubai': 'V-Ray',
  'chat-gpt-course-in-dubai': 'ChatGPT',
  'cisco-certification-training': 'Cisco Networking',
  'graphic-design-training-in-dubai': 'Graphic Design',
  '3d-printing-course': '3D Printing',
  'social-media-optimization-course': 'Social Media Optimization',
  'esri-arcgis-course': 'ESRI ArcGIS',
};
// Exam-prep and vendor-track labels are left as they are.
const CERT_KEEP = new Set(['ccna-course-in-dubai', 'ccnp-course-in-dubai', 'ccna-200-301-exam-preparation-course-dubai', 'ccnp-encor-350-401-preparation-course-dubai']);
const certSubject = (c) => CERT_SUBJECT[c.slug] || c.name.replace(/\(.*?\)/g, '').replace(/\b(course|training|program)\b/gi, '').replace(/\s+/g, ' ').trim();

// 7. Titles that now match each trainer's own bio and meta description.
const TRAINER_TITLES = {
  'ahmed-ali': 'Digital Marketing, AI and Creative Design Trainer',
  'k-balamurugan': 'Data Analytics, Power BI and Excel Trainer',
  'n-kumar': 'Web Development Trainer',
  'satayam-jangid': 'Mechanical CAD Design Trainer',
};

// 8. Duplicate / same-intent posts -> the strongest post of each cluster (path form).
const MERGE = {
  '/blog/how-does-javascript-improve-websites-2': '/blog/how-does-javascript-improve-websites',
  '/computer_and_ai/unraveling-the-hype-how-popular-is-javascript-today': '/blog/the-future-of-javascript-is-it-being-phased-out',
  '/software/is-javascript-obsolete': '/blog/the-future-of-javascript-is-it-being-phased-out',
  '/computer_and_ai/is-javascript-dead': '/blog/the-future-of-javascript-is-it-being-phased-out',
  '/computer_and_ai/is-javascript-outdated': '/blog/the-future-of-javascript-is-it-being-phased-out',
  '/software/is-javascript-still-relevant': '/blog/the-future-of-javascript-is-it-being-phased-out',
  '/software/is-javascript-still-used': '/blog/the-future-of-javascript-is-it-being-phased-out',
  '/computer_and_ai/is-python-necessary-for-ai': '/computer_and_ai/is-python-essential-for-ai',
  '/software/better-building-insights-is-revit-and-bim-the-same': '/blog/understanding-the-relationship-between-bim-and-revit',
  '/software/discover-what-is-the-difference-between-bim-and-revit': '/blog/understanding-the-relationship-between-bim-and-revit',
  '/software/unveiling-the-connection-what-is-bim-and-revit-explained-in-2026': '/blog/understanding-the-relationship-between-bim-and-revit',
  '/software/is-bim-and-revit-the-same-debunking-the-most-common-industry-myth': '/blog/understanding-the-relationship-between-bim-and-revit',
};

// 11. FAQs written from each page's own content.
const SHABEER_LINE = 'Shabeer Ismail, Head of Department – IT & Engineering at Orbit, with over 15 years of experience and more than 1,000 professionals trained';
const NEW_FAQS = {
  'ccna-200-301-exam-preparation-course-dubai': [
    ['How long is the CCNA 200-301 exam preparation course?', 'The course runs for 30 hours across 15 exam-mapped modules, in person at our Dubai centre or live online. Candidates with some networking exposure typically need four to six weeks of preparation; complete beginners should expect eight to twelve weeks.'],
    ['Is the Cisco exam fee included in the course fee?', 'No. Cisco charges USD 300 for the CCNA 200-301 exam, paid to Pearson VUE when you book your test date. The course fee covers the preparation: blueprint-mapped modules, timed practice exams, lab and simulation access, and a personal score-report review.'],
    ['Who should take this course instead of the full CCNA course?', 'It suits candidates who already have some networking exposure and want a structured, exam-dated path, and candidates who attempted CCNA 200-301 before and did not pass. If you have never worked with networking, start with our <a href="/courses/ccna-course-in-dubai">CCNA course in Dubai</a>, which spends more time on the foundations.'],
    ['What does the CCNA 200-301 exam cover?', 'Six domains in one 120-minute exam: Network Fundamentals (20%), Network Access (20%), IP Connectivity (25%), IP Services (10%), Security Fundamentals (15%) and Automation and Programmability (10%). Lab time in the course is weighted the same way.'],
    ['How long is the CCNA certification valid?', 'Three years from the date you pass. It is renewed through Cisco continuing education credits or by passing a current qualifying exam, such as ENCOR 350-401 for CCNP Enterprise.'],
    ['Who teaches the course?', `The course is taught by ${SHABEER_LINE}, in small batches with feedback on every lab and practice exam.`],
  ],
  'ccnp-encor-350-401-preparation-course-dubai': [
    ['How long is the ENCOR 350-401 preparation course?', 'The course runs for 35 hours across 15 exam-mapped modules, in person at our Dubai centre or live online. CCNA-certified candidates typically need six to eight weeks of focused preparation.'],
    ['Is the ENCOR exam fee included in the course fee?', 'No. Cisco charges USD 400 for the ENCOR 350-401 exam, paid to Pearson VUE when you book. The course fee covers the blueprint-weighted modules, SD-WAN, Cisco DNA Center and routing labs, timed practice exams and a personal score-report review.'],
    ['Does passing ENCOR give me the CCNP Enterprise certification?', 'Not on its own. CCNP Enterprise needs ENCOR plus one concentration exam: ENARSI 300-410, ENWLSI 300-425, ENSDWI 300-415 or ENAUTO 300-435. Passing ENCOR alone earns the Cisco Certified Specialist – Enterprise Core certification, and ENCOR is also the qualifying exam for CCIE Enterprise.'],
    ['Who should take this course?', 'CCNA-certified professionals, or engineers with equivalent hands-on experience, who are ready for professional-level Cisco certification. If you need the foundations first, see our <a href="/courses/ccna-200-301-exam-preparation-course-dubai">CCNA 200-301 exam preparation course</a>.'],
    ['What does the ENCOR 350-401 exam cover?', 'Six domains in one 120-minute exam: Architecture (15%), Virtualization (10%), Infrastructure (30%), Network Assurance (10%), Security (20%) and Automation (15%). Infrastructure gets the largest share of lab time in the course.'],
    ['Who teaches the course?', `The course is taught by ${SHABEER_LINE}, in small batches with direct feedback on SD-WAN labs, automation exercises and practice exams.`],
  ],
  'revit-courses': [
    ['Which Revit course should I start with?', 'If you already work in one discipline, choose the course that matches it. If you are new to construction BIM, start with <a href="/courses/revit-architecture-training-course-dubai">Revit Architecture</a>: it covers the Revit interface, parametric families and the documentation workflow that every other Revit course builds on.'],
    ['Which Revit courses does Orbit offer?', 'Seven: <a href="/courses/revit-architecture-training-course-dubai">Revit Architecture</a>, <a href="/courses/revit-structure-training-in-dubai">Revit Structure</a>, <a href="/courses/revit-mep-training-course-in-dubai">Revit MEP</a>, <a href="/courses/revit-infrastructure-training-course-in-dubai">Revit Infrastructure</a>, <a href="/courses/revit-facade-design-training-course-in-dubai">Revit Facade Design</a>, <a href="/courses/revit-bim-training-course">Revit BIM (multi-discipline)</a> and <a href="/courses/revit-infrastructure-course-in-dubai-2">Infrastructure BIM</a>.'],
    ['How are Revit classes run?', 'Sessions run for 2 hours each, in small batches of 5–8 students or one-to-one, in person at our Al Barsha centre or live online, on weekdays or weekends.'],
    ['How much do Revit courses cost in Dubai?', 'Fees depend on the specialisation, the format (group, live online or one-to-one) and the batch size, so each course is quoted after a short needs assessment. The free demo session includes a clear breakdown of fees and payment options. Companies training several staff receive per-seat pricing.'],
    ['What do Revit professionals earn in Dubai?', 'Typical monthly ranges are AED 5,000–8,000 for a Revit drafter or junior BIM modeller, AED 8,000–13,000 for a BIM modeller, AED 14,000–22,000 for a BIM coordinator and AED 20,000–35,000+ for a BIM manager.'],
  ],
};

// ---------------------------------------------------------------------------------------------
const htmlToText = (s) => String(s || '')
  .replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|li|h[1-6])>/gi, '\n').replace(/<li[^>]*>/gi, '• ')
  .replace(/<[^>]+>/g, '')
  .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
  .replace(/&(amp|nbsp|quot|#39|rsquo|lsquo|rdquo|ldquo|mdash|ndash|hellip);/g, (_, e) => ({ amp: '&', nbsp: ' ', quot: '"', '#39': '’', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', mdash: '—', ndash: '–', hellip: '…' })[e])
  .replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{2,}/g, '\n').trim();

const BRAND_FIX = (s) => (s && /Orbit Training Centre/.test(s) ? s.replace(/Orbit Training Centre/g, 'Orbit Training Center') : s);

function courseMetaTitle(t) {
  if (!t) return t;
  const core = t.replace(/\s*[|–—-]\s*(Orbit[^|]*|Training (&|and) Certification|Training Center|Dubai)\s*$/i, '').trim();
  // One brand suffix wherever it fits in 60 characters; the short form only when the full one does not.
  const head = core.split(' | ')[0].trim();
  for (const base of [core, head]) {
    for (const brand of [' | Orbit Training Center', ' | Orbit Training']) if ((base + brand).length <= 60) return base + brand;
  }
  return core.length <= 60 ? core : head;
}

function shortenDescription(d) {
  if (!d || d.length <= 160) return d;
  for (const sep of [' — ', '; ', ': ', ' – ']) {
    const i = d.lastIndexOf(sep, 159);
    if (i >= 100) return `${d.slice(0, i).replace(/[,;:]$/, '')}.`;
  }
  const end = d.slice(0, 160).match(/^(.*[.!?])\s/);
  if (end && end[1].length >= 100) return end[1];
  const comma = d.lastIndexOf(', ', 158);
  if (comma >= 100) return `${d.slice(0, comma)}.`;
  return `${d.slice(0, 157).replace(/\s+\S*$/, '')}…`;
}

(async () => {
  const [courses, posts, trainers, jobs, redirects, pages] = await Promise.all([
    prisma.course.findMany({ include: { faqs: true, translations: true, courseTrainers: { include: { trainer: true } } } }),
    prisma.blogPost.findMany(),
    prisma.trainer.findMany(),
    prisma.job.findMany(),
    prisma.redirect.findMany(),
    prisma.page.findMany(),
  ]);

  // ---- URL resolver over the live data --------------------------------------------------------
  const live = new Set(['/', '/about-us', '/blog', '/career', '/computer-and-it-training', '/computer_and_ai', '/contact-us', '/courses', '/engineering-courses', '/for-corporate', '/news', '/privacy-policy', '/search', '/software', '/technology', '/thank-you', '/trainers', '/ar/courses']);
  const mergedAway = new Set(Object.keys(MERGE));
  courses.filter((c) => c.isPublished).forEach((c) => {
    live.add(`/courses/${c.slug}`);
    if (c.translations.some((t) => t.locale === 'ar' && t.isPublished)) live.add(`/ar/courses/${c.slug}`);
  });
  posts.filter((p) => p.isPublished).forEach((p) => { const path = `/${p.section || 'blog'}/${p.slug}`; if (!mergedAway.has(path)) live.add(path); });
  trainers.forEach((t) => live.add(`/trainers/${t.slug}`));
  jobs.filter((j) => j.isPublished).forEach((j) => live.add(`/career/${j.slug}`));
  const red = Object.fromEntries(redirects.map((r) => [r.fromPath, r.toPath]));
  Object.assign(red, MERGE);
  const courseSlugs = new Set(courses.filter((c) => c.isPublished).map((c) => c.slug));
  const newRedirects = {};
  const resolve = (path) => {
    let p = path.replace(/\/+$/, '') || '/';
    if (/^\/computerandai(\/|$)/.test(p)) p = p.replace('/computerandai', '/computer_and_ai');
    const seen = new Set();
    while (red[p] && !seen.has(p)) { seen.add(p); p = red[p].replace(/\/+$/, '') || '/'; }
    if (live.has(p)) return p;
    if (OLD_SLUGS[p]) { newRedirects[p] = OLD_SLUGS[p]; return OLD_SLUGS[p]; }
    const m = p.match(/^\/([^/]+)$/);
    if (m && courseSlugs.has(m[1])) { newRedirects[p] = `/courses/${m[1]}`; return `/courses/${m[1]}`; }
    return null;
  };
  const SKIP = /^\/(wp-content|_next|api)\/|\.(png|jpe?g|gif|pdf|webp|svg|txt|xml|md)$/i;
  const fixLinks = (html, where) => {
    if (!html || !/href=/.test(html)) return html;
    return html.replace(/href=(["'])((?:https?:)?\/\/(?:www\.)?orbittraining\.ae)?(\/[^"'#?]*?)(?:&quot;)?([?#][^"']*)?\1/gi, (m, q, host, path, rest) => {
      if (SKIP.test(path)) return m;
      const target = resolve(path);
      if (!target) { report.problems.push(`${where}: dead link ${path}`); return m; }
      const out = `href=${q}${target}${rest || ''}${q}`;
      if (out !== m) note('link', where, m, out);
      return out;
    });
  };

  const updates = { course: new Map(), faq: new Map(), tr: new Map(), post: new Map(), trainer: new Map(), page: new Map() };
  const set = (bucket, id, field, before, after, kind, where) => {
    if (after === before || after === undefined) return;
    const row = bucket.get(id) || {};
    row[field] = after;
    bucket.set(id, row);
    if (kind) note(kind, where, before, after);
  };
  const cur = (bucket, id, field, row) => (bucket.get(id)?.[field] ?? row[field]);

  // ---- Courses (English) ------------------------------------------------------------------------
  for (const c of courses) {
    const W = `/courses/${c.slug}`;
    for (const f of ['heroDescription', 'mobileDescription', 'webDescription']) {
      const v = c[f];
      if (v && /<\/?[a-z][^>]*>/i.test(v)) set(updates.course, c.id, f, v, htmlToText(v), 'html-to-text', `${W} ${f}`);
    }
    for (const f of ['heroDescription', 'mobileDescription', 'webDescription', 'fullDescription1', 'fullDescription2', 'metaTitle', 'metaDescription']) {
      let v = cur(updates.course, c.id, f, c);
      const before = v;
      v = BRAND_FIX(v);
      v = v && v.replace(/Shabeer, an instructor with 15\+ years of (hands-on )?UAE networking experience who has personally trained over 2,000 professionals/g, 'Shabeer Ismail, Head of Department – IT & Engineering, with over 15 years of experience and more than 1,000 professionals trained');
      if (f.startsWith('full') || f.endsWith('Description')) v = fixLinks(v, `${W} ${f}`);
      if (f === 'metaTitle' && c.isPublished) v = courseMetaTitle(v);
      set(updates.course, c.id, f, before, v, f === 'metaTitle' ? 'meta-title' : null, `${W} ${f}`);
    }
    // Only labels that are missing, cut off ("KHDA"), name the wrong subject or are badly cased.
    const certNeedsFix = !c.certificateType || c.certificateType === 'KHDA' || CERT_SUBJECT[c.slug] || /designing$|printing$/.test(c.certificateType);
    if (c.isPublished && !CERT_KEEP.has(c.slug) && certNeedsFix) {
      const want = `KHDA Approved Certificate in ${certSubject(c)}`;
      if (c.certificateType !== want) set(updates.course, c.id, 'certificateType', c.certificateType, want, 'certificate', W);
    }
    for (const q of c.faqs) {
      const a = fixLinks(BRAND_FIX(q.answer), `${W} faq`);
      const qq = BRAND_FIX(q.question);
      if (a !== q.answer) set(updates.faq, q.id, 'answer', q.answer, a);
      if (qq !== q.question) set(updates.faq, q.id, 'question', q.question, qq);
    }
  }

  // ---- Arabic translations ----------------------------------------------------------------------
  const bySlug = Object.fromEntries(courses.map((c) => [c.slug, c]));
  for (const [slug, fields, from, to] of AR_EDITS) {
    const t = bySlug[slug]?.translations.find((x) => x.locale === 'ar');
    if (!t) { report.problems.push(`${slug}: no Arabic translation`); continue; }
    for (const f of fields) {
      const v = cur(updates.tr, t.id, f, t) || '';
      const n = v.split(from).length - 1;
      if (n === 1) set(updates.tr, t.id, f, v, v.replace(from, to), 'arabic-trainer', `/ar/courses/${slug} ${f}`);
      else if (n > 1) report.problems.push(`${slug}.${f}: Arabic sentence found ${n} times`);
      else if (!to || v.includes(to)) { /* already done */ } else report.problems.push(`${slug}.${f}: Arabic sentence not found`);
    }
  }
  for (const c of courses) {
    for (const t of c.translations) {
      const W = `/ar/courses/${c.slug}`;
      const first = c.courseTrainers[0]?.trainer;
      if (first && TRAINER_AR[first.slug]) {
        const [name, desc] = TRAINER_AR[first.slug];
        set(updates.tr, t.id, 'instructorName', t.instructorName, name, 'arabic-instructor', W);
        set(updates.tr, t.id, 'instructorCredentials', t.instructorCredentials, desc);
      }
      for (const f of ['heroDescription', 'mobileDescription', 'webDescription', 'fullDescription1', 'fullDescription2']) {
        const v = cur(updates.tr, t.id, f, t);
        set(updates.tr, t.id, f, v, fixLinks(v, `${W} ${f}`));
      }
      const faqs = Array.isArray(t.faqs) ? t.faqs : [];
      const fixed = faqs.map((q) => ({ ...q, answer: fixLinks(q.answer, `${W} faq`) }));
      if (JSON.stringify(fixed) !== JSON.stringify(faqs)) set(updates.tr, t.id, 'faqs', faqs, fixed);
      const left = JSON.stringify({ ...t, ...updates.tr.get(t.id) }).match(/جورا[يى]ج|أنانيا|أرجون مينون|فريق مدربي أوربت/g);
      if (left) report.problems.push(`${W}: still names ${[...new Set(left)].join(', ')}`);
    }
  }

  // ---- Posts ------------------------------------------------------------------------------------
  for (const p of posts) {
    const W = `/${p.section || 'blog'}/${p.slug}`;
    const body = fixLinks(BRAND_FIX(p.bodyHtml), W);
    set(updates.post, p.id, 'bodyHtml', p.bodyHtml, body);
    for (const f of ['title', 'metaTitle']) {
      const v = p[f] && p[f].replace(/&amp;/g, '&');
      set(updates.post, p.id, f, p[f], BRAND_FIX(v), v !== p[f] ? 'title-entity' : null, W);
    }
    const ex = p.excerpt && BRAND_FIX(htmlToText(p.excerpt).replace(/\n+/g, ' '));
    if (p.excerpt && ex !== p.excerpt) set(updates.post, p.id, 'excerpt', p.excerpt, ex, /</.test(p.excerpt) ? 'excerpt-html' : null, W);
    if (p.isPublished) {
      const md = shortenDescription(BRAND_FIX(p.metaDescription));
      set(updates.post, p.id, 'metaDescription', p.metaDescription, md, md !== p.metaDescription ? 'meta-description' : null, W);
    }
    if (MERGE[W] && p.isPublished) {
      set(updates.post, p.id, 'isPublished', true, false, 'merge-unpublish', `${W} -> ${MERGE[W]}`);
      newRedirects[W] = MERGE[W];
    }
  }

  // ---- Trainers ---------------------------------------------------------------------------------
  for (const t of trainers) {
    const W = `/trainers/${t.slug}`;
    let bio = fixLinks(BRAND_FIX(t.bio), W);
    if (t.slug === 'karthikayan-balamurugan') bio = bio && bio.replace('BIM professional with 13+ years of experience spanning 8 countries', 'BIM professional with over 15 years of experience spanning 8 countries');
    set(updates.trainer, t.id, 'bio', t.bio, bio, bio !== t.bio ? 'trainer-bio' : null, W);
    if (TRAINER_TITLES[t.slug]) set(updates.trainer, t.id, 'title', t.title, TRAINER_TITLES[t.slug], 'trainer-title', W);
    if (t.slug === 'shabeer-ismail' && t.credentials) {
      set(updates.trainer, t.id, 'credentials', t.credentials, t.credentials.replace('15+ years of UAE experience, trained over 2,000 professionals in Networking and Solar', 'Over 15 years of experience, more than 1,000 professionals trained in networking, security and solar.'), 'trainer-credentials', W);
    }
  }

  // ---- Static page copy (admin-editable sections) -----------------------------------------------
  for (const pg of pages) {
    const before = JSON.stringify(pg.sections);
    const after = before
      .replace(/We offer 50\+ certificate programs and have successfully trained over 400 students from diverse backgrounds\./g, 'We offer 130+ certificate courses and have trained 5,000+ professionals from diverse backgrounds.')
      .replace(/provides a variety of over 60\+ professional certification courses/g, 'provides 130+ professional certification courses')
      .replace(/\{"value":"60\+","label":"Certified courses"\}/g, '{"value":"130+","label":"Certified courses"}')
      .replace(/Orbit Training Centre/g, 'Orbit Training Center');
    if (after !== before) set(updates.page, pg.id, 'sections', pg.sections, JSON.parse(after), 'page-copy', `/${pg.slug}`);
    if (/\b(60\+|400 students|50\+ certificate)/.test(after)) report.problems.push(`page ${pg.slug}: still has an old figure`);
  }

  // ---- New FAQs ---------------------------------------------------------------------------------
  const faqCreates = [];
  for (const [slug, list] of Object.entries(NEW_FAQS)) {
    const c = bySlug[slug];
    if (!c) { report.problems.push(`${slug}: course missing`); continue; }
    if (c.faqs.length) continue; // already has FAQs
    list.forEach(([question, answer], i) => faqCreates.push({ courseId: c.id, position: i, question, answer }));
    note('faq-added', `/courses/${slug}`, '', `${list.length} FAQs`);
  }

  // ---- Redirects --------------------------------------------------------------------------------
  newRedirects['/ar'] = '/ar/courses';
  const existing = new Set(redirects.map((r) => r.fromPath));
  const redirectCreates = Object.entries(newRedirects).filter(([from]) => !existing.has(from)).map(([fromPath, toPath]) => ({ fromPath, toPath, statusCode: 301 }));
  // Redirects that point into a merged post now point straight at the post it was merged into.
  const redirectRetargets = redirects.filter((r) => MERGE[r.toPath]).map((r) => ({ id: r.id, toPath: MERGE[r.toPath] }));
  redirectCreates.forEach((r) => note('redirect', r.fromPath, '', r.toPath));

  // ---- Summary ----------------------------------------------------------------------------------
  const counts = {};
  report.changes.forEach((c) => { counts[c.kind] = (counts[c.kind] || 0) + 1; });
  report.counts = counts;
  report.rows = Object.fromEntries(Object.entries(updates).map(([k, m]) => [k, m.size]));
  report.faqCreates = faqCreates.length;
  report.redirectCreates = redirectCreates.length;
  report.redirectRetargets = redirectRetargets.length;
  fs.writeFileSync(REPORT, JSON.stringify(report, null, 1));
  console.log(`${APPLY ? 'APPLY' : 'DRY RUN'}`, JSON.stringify({ counts, rows: report.rows, faqCreates: faqCreates.length, redirectCreates: redirectCreates.length, redirectRetargets: redirectRetargets.length, problems: report.problems.length }));
  report.problems.slice(0, 40).forEach((p) => console.log('  !', p));

  if (APPLY) {
    if (report.problems.some((p) => /Arabic|still names|old figure|course missing/.test(p))) {
      console.log('Not applying: fix the problems above first.');
      process.exit(1);
    }
    await prisma.$transaction([
      ...[...updates.course].map(([id, data]) => prisma.course.update({ where: { id }, data })),
      ...[...updates.faq].map(([id, data]) => prisma.courseFaq.update({ where: { id }, data })),
      ...[...updates.tr].map(([id, data]) => prisma.courseTranslation.update({ where: { id }, data })),
      ...[...updates.post].map(([id, data]) => prisma.blogPost.update({ where: { id }, data })),
      ...[...updates.trainer].map(([id, data]) => prisma.trainer.update({ where: { id }, data })),
      ...[...updates.page].map(([id, data]) => prisma.page.update({ where: { id }, data })),
      ...faqCreates.map((data) => prisma.courseFaq.create({ data })),
      ...redirectCreates.map((data) => prisma.redirect.create({ data })),
      ...redirectRetargets.map(({ id, toPath }) => prisma.redirect.update({ where: { id }, data: { toPath } })),
    ], { timeout: 120000 });
    for (const tag of ['courses', 'blog-posts', 'trainers', 'redirects', 'pages']) console.log('revalidate', tag, await revalidateTag(tag));
  }
  await prisma.$disconnect();
})().catch((e) => { console.error(e); process.exit(1); });
