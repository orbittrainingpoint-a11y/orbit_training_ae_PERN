/**
 * Arabic half of reassign-trainers.js: the Arabic course translations name trainers in
 * Arabic script, so they are rewritten here sentence by sentence, from each new trainer's
 * own bio facts. Every `from` must be found exactly once in its field, or nothing is written.
 *
 *   node scripts/reassign-trainers-ar.js            # dry run
 *   node scripts/reassign-trainers-ar.js --apply
 * Safe to re-run: once applied, every row reports "already done".
 */
require('dotenv').config();
const { prisma } = require('@orbit/db');
const { revalidateTag, revalidatePath } = require('../src/lib/revalidate');

const APPLY = process.argv.includes('--apply');

const AR = {
  karth: { name: 'كارثيكايان بالاموروجان', desc: 'مدرب CAD وBIM والتصوّر ثلاثي الأبعاد بخبرة تتجاوز 15 عاماً في 8 دول' },
  mukesh: { name: 'موكيش رايا', desc: 'مدرب BIM ونظم المعلومات الجغرافية والتصميم الإنشائي بخبرة تدريبية 11 عاماً، درّب أكثر من 1,000 متدرب في أوربت' },
  nishank: { name: 'نيشانك كومار', desc: 'مدرب CAD وBIM وMEP بخبرة تزيد على 6 سنوات' },
  nkumar: { name: 'إن كومار', desc: 'مدرب تطوير الويب بخبرة 6 سنوات في تطوير الواجهات الأمامية والخلفية والتطبيقات المتكاملة' },
  ahmed: { name: 'أحمد علي', desc: 'مدرب التسويق الرقمي والذكاء الاصطناعي والتصميم الإبداعي بخبرة 8 سنوات' },
  satayam: { name: 'ساتيام جانجيد', desc: 'مدرب تصميم CAD الميكانيكي بخبرة 7 سنوات في التصميم البارامتري ثلاثي الأبعاد' },
  kbala: { name: 'ك. بالاموروجان', desc: 'مدرب تحليل البيانات وباور بي آي وإكسل بخبرة 8 سنوات' },
};
const SHORT = ['mobileDescription', 'webDescription'];

// [course slug, fields, from, to]
const EDITS = [
  ['revit-bim-training-course', ['fullDescription2'],
    '<p>درّب موكيش رايا، مدرب CAD وBIM بخبرة 11 عاماً في الإمارات، أكثر من 1,000 متخصص في مركز أوربت للتدريب في أوتوكاد وريفيت معماري وريفيت إنشائي وريفيت MEP ونافيسوركس وتخصصات تنسيق BIM — أي',
    `<p>يقدّم الدورة ${AR.karth.name}، ${AR.karth.desc} — أي`],

  ['revit-facade-design-training-course-in-dubai', SHORT,
    'يقدّم الدورة كارثيكايان بالاموروجان بخبرة 15 عاماً ودرّب أكثر من 2,000 محترف، وتغطي',
    `يقدّم الدورة ${AR.nishank.name}، ${AR.nishank.desc}، وتغطي`],
  ['revit-facade-design-training-course-in-dubai', ['fullDescription2'],
    '<p>يقدّم الدورة <strong>كارثيكايان بالاموروجان</strong>، مدرب CAD وBIM بخبرة 15 عاماً، درّب أكثر من 2,000 محترف عبر الأوتوكاد وريفيت وSTAAD Pro وتخصصات BIM الإنشائية والمعمارية.',
    `<p>يقدّم الدورة <strong>${AR.nishank.name}</strong>، ${AR.nishank.desc} في التدريب والعمل الهندسي العملي.`],

  ['digital-marketing-course', ['fullDescription2'],
    '<p>يقدّم دورة التسويق الرقمي في أوربت المدرب جريج في يو، مدرب بخبرة 6 سنوات درّب أكثر من 500 متخصص في مركز أوربت للتدريب في التخصصات التقنية والتسويقية.',
    `<p>يقدّم دورة التسويق الرقمي في أوربت المدرب ${AR.ahmed.name}، ${AR.ahmed.desc}.`],

  ['wordpress-development-training', SHORT,
    'يقود الدورة مُكيش رايا — خبرة 11 عاماً في الإمارات وأكثر من 1,000 محترف مدرَّب — وتغطي',
    `يقود الدورة ${AR.nkumar.name}، مدرب تطوير الويب بخبرة 6 سنوات، وتغطي`],
  ['wordpress-development-training', ['fullDescription2'],
    '<p>يقدّم الدورة <strong>مُكيش رايا</strong>، مدرب CAD وبرمجيات رقمية بخبرة 11 عاماً في الإمارات، درّب أكثر من 1,000 محترف عبر التخصصات التقنية والويب في مركز أوربت.',
    `<p>يقدّم الدورة <strong>${AR.nkumar.name}</strong>، ${AR.nkumar.desc}.`],

  ['data-analytics-training-course', ['fullDescription2'],
    '<p>يقدّم دورة محلل البيانات في أوربت المدرب جريج في يو، الذي درّب أكثر من 500 متخصص في البرمجة والبيانات والأدوات البرمجية في مركز أوربت للتدريب خلال 6 سنوات من الممارسة في الإمارات، وقد أكمل',
    `<p>يقدّم دورة محلل البيانات في أوربت المدرب ${AR.kbala.name}، ${AR.kbala.desc}، وقد أكمل`],
  ['data-analytics-training-course', ['fullDescription2'], 'أسئلة وأجوبة مع جريج في يو حول', `أسئلة وأجوبة مع ${AR.kbala.name} حول`],
  ['data-analytics-training-course', ['fullDescription2'], 'يبقى خلالها جريج في يو متاحاً', `يبقى خلالها ${AR.kbala.name} متاحاً`],

  ['primavera-course-in-dubai-2', SHORT,
    'يقدّم الدورة نيشانك كومار، مدرب برامج CAD وإدارة المشاريع بخبرة 6 أعوام واعتماد أكثر من 1,000 محترف في المنطقة.',
    `يقدّم الدورة ${AR.karth.name}، ${AR.karth.desc}.`],
  ['primavera-course-in-dubai-2', ['fullDescription2'],
    '<p>يقدّم الدورة <strong>نيشانك كومار</strong>، مدرب برامج CAD وBIM بخبرة 6 أعوام في الإمارات، درّب أكثر من 500 محترف عبر الأوتوكاد وريفيت وPrimavera P6 وSTAAD Pro.',
    `<p>يقدّم الدورة <strong>${AR.karth.name}</strong>، ${AR.karth.desc}.`],
  ['primavera-course-in-dubai-2', ['fullDescription2'],
    '<p>يقدّم دورة بريمافيرا P6 في أوربت المدرب نيشانك كومار، مدرب برامج CAD وBIM بخبرة 6 سنوات في الإمارات، درّب أكثر من 500 متخصص في أوتوكاد وريفيت وبريمافيرا P6 وSTAAD Pro وتخصصات التصميم الإنشائي في مركز أوربت للتدريب.',
    `<p>تُعقد كل حصص دورة بريمافيرا P6 بإشراف ${AR.karth.name} في مجموعات صغيرة وتطبيقية.`],

  ['microsoft-office-advance-course', ['fullDescription2'],
    '<p>يقدّم دورة مايكروسوفت أوفيس في أوربت المدرب جريج في يو، مدرب بخبرة 6 سنوات درّب أكثر من 500 متخصص في التخصصات التقنية ومهارات الحاسوب في مركز أوربت للتدريب.',
    `<p>يقدّم دورة مايكروسوفت أوفيس في أوربت المدرب ${AR.kbala.name}، ${AR.kbala.desc}.`],
  ['power-bi-course', ['fullDescription2'],
    '<p>يقدّم دورة باور بي آي في أوربت المدرب جريج في يو، مدرب في مركز أوربت للتدريب بخبرة 6 سنوات، درّب أكثر من 500 متخصص في ذكاء الأعمال وتحليل البيانات والتخصصات التقنية.',
    `<p>يقدّم دورة باور بي آي في أوربت المدرب ${AR.kbala.name}، ${AR.kbala.desc}.`],

  ['revit-architecture-training-course-dubai', ['fullDescription2'],
    '<p>يدرّس دورة ريفيت معماري في أوربت المدرب موكيش رايا، مدرب كاد ونمذجة معلومات البناء بخبرة 11 عاماً في الإمارات، درّب أكثر من 1,000 متخصص في الأوتوكاد وريفيت وSTAAD Pro والتصميم الإنشائي، بمن فيهم موظفون من شركات هندسة وإنشاءات رائدة في الإمارات.</p>',
    `<p>تُعقد كل حصص دورة ريفيت معماري بإشراف ${AR.karth.name} في مجموعات صغيرة وتطبيقية.</p>`],

  ['python-course-in-dubai', ['fullDescription2'],
    '<p>يقدّم دورة بايثون في أوربت المدرب <a href="/trainers/juraij-v-u" hreflang="en">جريج في يو</a>، مدرب بخبرة 6 سنوات درّب أكثر من 500 متخصص في البرمجيات وبايثون والتخصصات التقنية، ويطبق على بايثون الأسلوب المنظم نفسه الذي يستخدمه في جميع الدورات التقنية في أوربت — المفاهيم أولاً، ثم التطبيق العملي، ثم المراجعة.',
    `<p>يقدّم دورة بايثون في أوربت المدرب <a href="/trainers/n-kumar" hreflang="en">${AR.nkumar.name}</a>، مدرب تطوير الويب بخبرة 6 سنوات، وتسير الدورة بأسلوب منظم — المفاهيم أولاً، ثم التطبيق العملي، ثم المراجعة.`],

  ['planswift-course', SHORT,
    'يقدّم الدورة مُكيش رايا بخبرة 11 عاماً ودرّب أكثر من 1,000 محترف في برامج CAD والإنشاءات بدبي.',
    `يقدّم الدورة ${AR.karth.name}، ${AR.karth.desc}.`],
  ['planswift-course', ['fullDescription2'],
    '<p>يقدّم الدورة <strong>مُكيش رايا</strong>، مدرب برامج CAD والإنشاءات بخبرة 11 عاماً في الإمارات، درّب أكثر من 1,000 محترف عبر الأوتوكاد وريفيت وSTAAD Pro وتخصصات التقدير.',
    `<p>يقدّم الدورة <strong>${AR.karth.name}</strong>، ${AR.karth.desc}.`],
  // A quote credited to Mukesh: it can't move to another trainer, so it becomes a plain statement.
  ['planswift-course', ['fullDescription2'],
    'يقول رايا: "المحترفون الذين يتعلمون PlanSwift في أوربت يغادرون بسير عمل يمكنهم تطبيقه في مشروعهم القادم مباشرة، لا مجرد فهم لما يفعله البرنامج."',
    'يغادر المحترفون الذين يتعلمون PlanSwift في أوربت بسير عمل يمكنهم تطبيقه في مشروعهم القادم مباشرة، لا مجرد فهم لما يفعله البرنامج.'],

  ['cost-x-training-course-in-dubai', SHORT,
    'يقدّم الدورة مُكيش رايا بخبرة 11 عاماً ودرّب أكثر من 1,000 محترف، وتمنح',
    `يقدّم الدورة ${AR.nishank.name}، ${AR.nishank.desc}، وتمنح`],
  ['cost-x-training-course-in-dubai', ['fullDescription2'],
    '<p>يقدّم الدورة <strong>مُكيش رايا</strong>، مدرب بخبرة 11 عاماً درّب أكثر من 1,000 محترف في تخصصات CAD وBIM بالإمارات، وتُبنى',
    `<p>يقدّم الدورة <strong>${AR.nishank.name}</strong>، ${AR.nishank.desc}، وتُبنى`],

  ['dynamo-course', SHORT,
    'يقدّم الدورة كارثيكايان بالاموروجان بخبرة 15 عاماً ودرّب أكثر من 2,000 محترف، وتغطي',
    `يقدّم الدورة ${AR.mukesh.name} بخبرة تدريبية 11 عاماً ودرّب أكثر من 1,000 متدرب في أوربت، وتغطي`],
  ['dynamo-course', ['fullDescription2'],
    '<p>يقدّم الدورة <strong>كارثيكايان بالاموروجان</strong>، مدرب CAD وBIM بخبرة 15 عاماً، درّب أكثر من 2,000 محترف عبر الأوتوكاد وريفيت وSTAAD Pro.',
    `<p>يقدّم الدورة <strong>${AR.mukesh.name}</strong>، ${AR.mukesh.desc}.`],

  ['solidworks-course-dubai', SHORT,
    'يقدّم الدورة نيشانك كومار، مدرب CAD وتصميم ميكانيكي بخبرة 6 أعوام درّب أكثر من 1,000 محترف عبر الإمارات.',
    `يقدّم الدورة ${AR.satayam.name}، ${AR.satayam.desc}.`],
  ['solidworks-course-dubai', ['fullDescription2'],
    '<p>يقدّم الدورة <strong>نيشانك كومار</strong>، مدرب CAD وتصميم ميكانيكي بخبرة 6 أعوام، درّب أكثر من 1,000 محترف في التصميم الميكانيكي وبرمجيات CAD عبر الإمارات.',
    `<p>يقدّم الدورة <strong>${AR.satayam.name}</strong>، ${AR.satayam.desc}.`],

  ['figma-ui-ux-course-in-dubai', ['fullDescription2'],
    '<p>يقدّم الدورة <strong>كارثيكايان بالاموروجان</strong>، مدرب CAD وبرمجيات بخبرة 15 عاماً في الإمارات، درّب أكثر من 2,000 محترف عبر تخصصات التصميم والتقنية والبرمجيات في مركز أوربت.',
    `<p>يقدّم الدورة <strong>${AR.nkumar.name}</strong>، ${AR.nkumar.desc}.`],

  ['etabs-structure-course-training-in-dubai', SHORT,
    'يقدّم الدورة نيشانك كومار، مدرب برمجيات CAD وإنشائية بخبرة 6 أعوام، وتغطي',
    `يقدّم الدورة ${AR.mukesh.name}، مدرب BIM ونظم المعلومات الجغرافية والتصميم الإنشائي بخبرة تدريبية 11 عاماً، وتغطي`],
  ['etabs-structure-course-training-in-dubai', ['fullDescription2'],
    '<p>يقدّم الدورة <strong>نيشانك كومار</strong>، مدرب برمجيات CAD وإنشائية بخبرة 6 أعوام، درّب أكثر من 500 محترف عبر AutoCAD وRevit وSTAAD Pro وETABS وتخصصات التصميم الإنشائي في مركز أوربت، بمن فيهم مهندسون من استشاريات ومقاولين إماراتيين رائدين.',
    `<p>يقدّم الدورة <strong>${AR.mukesh.name}</strong>، ${AR.mukesh.desc} على AutoCAD وRevit وSTAAD Pro وETABS.`],

  ['revit-infrastructure-course-in-dubai-2', ['fullDescription2'],
    '<p>يقدّم الدورة <strong>نيشانك كومار</strong>، مدرب CAD وBIM بخبرة 6 أعوام، درّب محترفين عبر AutoCAD وRevit وSTAAD Pro وتخصصات التصميم الإنشائي والمدني في مركز أوربت.',
    `<p>يقدّم الدورة <strong>${AR.mukesh.name}</strong>، ${AR.mukesh.desc}.`],
];

// The instructor name each Arabic page shows (and puts in its Course schema).
const INSTRUCTOR = {
  'revit-facade-design-training-course-in-dubai': AR.nishank.name,
  'wordpress-development-training': AR.nkumar.name,
  'primavera-course-in-dubai-2': AR.karth.name,
  'planswift-course': AR.karth.name,
  'cost-x-training-course-in-dubai': AR.nishank.name,
  'dynamo-course': AR.mukesh.name,
  'solidworks-course-dubai': AR.satayam.name,
  'figma-ui-ux-course-in-dubai': AR.nkumar.name,
  'etabs-structure-course-training-in-dubai': AR.mukesh.name,
  'revit-infrastructure-course-in-dubai-2': AR.mukesh.name,
};

(async () => {
  const slugs = [...new Set([...EDITS.map((e) => e[0]), ...Object.keys(INSTRUCTOR)])];
  const rows = await prisma.courseTranslation.findMany({ where: { locale: 'ar', course: { slug: { in: slugs } } }, include: { course: { select: { slug: true } } } });
  const bySlug = Object.fromEntries(rows.map((r) => [r.course.slug, { row: r, data: {} }]));
  const problems = [];
  let edits = 0;
  let done = 0;

  for (const [slug, fields, from, to] of EDITS) {
    const t = bySlug[slug];
    if (!t) { problems.push(`${slug}: no Arabic translation`); continue; }
    for (const f of fields) {
      const cur = t.data[f] ?? t.row[f] ?? '';
      const n = cur.split(from).length - 1;
      if (n === 1) { t.data[f] = cur.replace(from, to); edits++; } else if (n === 0 && cur.includes(to)) done++;
      else problems.push(`${slug}.${f}: found ${n} times`);
    }
  }
  for (const [slug, name] of Object.entries(INSTRUCTOR)) {
    const t = bySlug[slug];
    if (!t) { problems.push(`${slug}: no Arabic translation`); continue; }
    if (t.row.instructorName === name) done++;
    else { t.data.instructorName = name; edits++; }
  }

  console.log(`${APPLY ? 'APPLY' : 'DRY RUN'}: ${edits} edits, ${done} already done, ${problems.length} problems`);
  problems.forEach((p) => console.log('  !', p));
  if (problems.length) { await prisma.$disconnect(); process.exit(1); }

  if (APPLY) {
    for (const { row, data } of Object.values(bySlug)) {
      if (Object.keys(data).length) await prisma.courseTranslation.update({ where: { id: row.id }, data });
    }
    console.log('revalidate:', await revalidateTag('courses'));
    for (const s of slugs) await revalidatePath(`/ar/courses/${s}`);
  }
  await prisma.$disconnect();
})().catch((e) => { console.error(e); process.exit(1); });
