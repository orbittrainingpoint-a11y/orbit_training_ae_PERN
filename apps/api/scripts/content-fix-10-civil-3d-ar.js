/**
 * Arabic Civil 3D course page (/ar/courses/autocad-civil-3d-training-course-in-dubai), 18 Dec 2026.
 * Same changes as content-fix-09-civil-3d.js on the English page:
 *  - New sections: the four practice projects, a Civil 3D vs AutoCAD table, the Autodesk
 *    certification path (facts from autodesk.com).
 *  - FAQs: a concrete AutoCAD vs Civil 3D answer, plus questions on the projects and the exam.
 *  - Unverified claims softened (BIM above AED 100 million, named developers on tenders,
 *    "most students book within the same week").
 * Arabic-only clean-up: the 761bn paragraph and the trainer introduction each appeared twice
 * (with two spellings of the trainer's name); the first copy of each is removed.
 * Title, H1 and URL are not touched.
 *
 *   node scripts/content-fix-10-civil-3d-ar.js            # dry run
 *   node scripts/content-fix-10-civil-3d-ar.js --apply
 * Nothing is written if any anchor is missing. Safe to re-run.
 */
require('dotenv').config();
const { prisma } = require('@orbit/db');

const APPLY = process.argv.includes('--apply');
const SLUG = 'autocad-civil-3d-training-course-in-dubai';
const EXAM = 'https://www.autodesk.com/certification/all-certifications/civil-3d-infrastructure-design-professional';

const PROJECTS = `<h3>المشاريع التي ستنفذها</h3>
<p>كل وحدة في الدورة تصب في واحد من أربعة مشاريع تطبيقية، فتنهي الدورة ومعك رسومات ونماذج يمكنك عرضها على صاحب العمل.</p>
<ol>
<li><strong>سطح الأرض الطبيعية من بيانات المساحة.</strong> تستورد ملف نقاط مساحة، وتنظمه بمجموعات النقاط (Point Groups) ومفاتيح الوصف (Description Keys)، وتضيف خطوط الانكسار (Breaklines)، ثم تبني سطحاً مع خطوط الكنتور وتحليل الميول والمناسيب.</li>
<li><strong>ممر طريق مع لوحات المسقط والمقطع الطولي.</strong> تصمم محوراً أفقياً ومقطعاً طولياً، وتبني ممر طريق مزدوج من التجميعات (Assemblies)، وتستخرج المقاطع العرضية، وتحسب كميات الحفر والردم، وتُنتج لوحات المسقط والمقطع الطولي والمقاطع العرضية.</li>
<li><strong>تسوية قطعة أرض وأعمال ترابية.</strong> تسوّي موقعاً إلى المناسيب المطلوبة باستخدام كائنات التسوية (Grading)، وتوازن الحفر والردم، وتقسم قطع الأراضي (Parcels) مع تقارير المساحات.</li>
<li><strong>شبكة تصريف أمطار وصرف صحي.</strong> تصمم شبكات مواسير بالجاذبية مع المنشآت، وتتحقق من الميول ومناسيب القاع في المقطع الطولي، وتضيف شبكة مواسير ضغط (Pressure Network) لإمداد المياه.</li>
</ol>
<p>تُربط المشاريع ببعضها عبر اختصارات البيانات (Data Shortcuts)، بالطريقة نفسها التي يتقاسم بها فريق التصميم نموذج بنية تحتية واحداً بين عدة مهندسين.</p>

`;

const VERSUS = `<h3>سيفيل 3D مقابل أوتوكاد: ما الذي يتغير؟</h3>
<p>يتضمن سيفيل 3D أدوات أوتوكاد كاملة، فكل ما تعرفه في أوتوكاد يبقى صالحاً. والجديد هو كائنات تصميم مترابطة فيما بينها:</p>
<table>
<thead><tr><th>المهمة</th><th>أوتوكاد</th><th>سيفيل 3D</th></tr></thead>
<tbody>
<tr><td>الكائنات المرسومة</td><td>خطوط وأقواس وخطوط متعددة (Polylines)</td><td>أسطح ومحاور ومقاطع طولية وممرات وشبكات مواسير</td></tr>
<tr><td>بيانات المساحة</td><td>نقاط تُرسم أو تُدرج يدوياً</td><td>ملفات نقاط تُستورد مع مجموعات النقاط ومفاتيح الوصف</td></tr>
<tr><td>تعديلات التصميم</td><td>يُعاد رسم العناصر المتأثرة يدوياً</td><td>تتحدث المقاطع الطولية والممرات والمقاطع المرتبطة تلقائياً</td></tr>
<tr><td>كميات الأعمال الترابية</td><td>تُحسب خارج الرسم</td><td>مقارنة الأسطح وتقارير الكميات داخل النموذج</td></tr>
<tr><td>لوحات الرسم</td><td>تُرسم كل لوحة على حدة</td><td>لوحات المسقط والمقطع الطولي والمقاطع تُولَّد من النموذج</td></tr>
</tbody>
</table>
<p>إذا كان عملك رسماً عاماً فأوتوكاد يكفي. أما إذا كنت تصمم الطرق أو التصريف أو التسوية أو تطوير الأراضي، فسيفيل 3D ينجز هذا العمل بخطوات أقل بكثير.</p>

`;

const CERT = `<h3>مسار شهادة أوتوديسك</h3>
<p>الامتحان المهني من أوتوديسك لهذا البرنامج هو <a href="${EXAM}" target="_blank" rel="noopener" hreflang="en">Autodesk Certified Professional: Civil 3D for Infrastructure Design</a>. ووفق أوتوديسك، مدته 120 دقيقة ويضم من 45 إلى 60 سؤالاً تغطي النقاط وبيانات المساحة، والأسطح والتسوية، والمحاور والمقاطع الطولية والعرضية، والممرات، وشبكات المواسير والضغط، وإدارة البيانات، وتبقى الشهادة صالحة ثلاث سنوات.</p>
<p>يغطي منهج الدورة كل هذه المواضيع. وتوصي أوتوديسك أيضاً بنحو 400 إلى 1,200 ساعة من الخبرة العملية في سيفيل 3D قبل التقدم للامتحان، لذلك اعتبر هذه الدورة البالغة 46 ساعة نقطة البداية: معظم المتدربين يتقدمون للامتحان بعد بضعة أشهر من العمل على المشاريع. والامتحان منفصل عن دورتنا ويُحجز عبر أوتوديسك؛ أما الشهادة التي تحصل عليها منا فهي شهادة إتمام من مركز أوربت للتدريب معتمدة من KHDA.</p>

`;

// [find, replace] in fullDescription1; each `find` must match exactly once. Empty replace = delete.
const BODY = [
  ['يجب أن تتبع جميع تصاميم الطرق والصرف المقدَّمة لبلدية دبي معايير رسم محددة — وينتج Civil 3D المخرجات المتوافقة التي تتطلبها هذه التقديمات.',
    'ويجب أن تتبع رسومات الطرق والصرف المقدَّمة لبلدية دبي وهيئة الطرق والمواصلات معايير الرسم المعتمدة لديهما، ويستطيع Civil 3D إنتاج هذه المخرجات مباشرة من نموذج التصميم.'],
  ['هو ما يجعل سيفيل 3D الأداة القياسية لتصميم الطرق', 'هو ما يجعل سيفيل 3D من أكثر الأدوات استخداماً في تصميم الطرق'],
  // First of two 761bn paragraphs; it also carried the "BIM above AED 100 million" claim.
  ['<p>وفق بيانات دائرة الأراضي والأملاك بدبي، بلغ خط أنابيب الإنشاءات في دبي رقماً قياسياً بـ761 مليار درهم من المعاملات عام 2024، مع توسع مستمر عبر شبكات الطرق وممرات المرافق ومناطق تطوير الأراضي في إطار مخطط دبي الحضري 2040. تُلزم بلدية دبي بتوثيق متوافق مع BIM للمشاريع فوق 100 مليون درهم، وCivil 3D الأداة الأساسية لتقديمات BIM للبنية التحتية.</p>\n', ''],
  ['كما دفع اشتراط بلدية دبي لوثائق متوافقة مع BIM في المشاريع التي تتجاوز 100 مليون درهم إجادة سيفيل 3D من "ميزة إضافية" إلى متطلب أساسي في المناقصات النشطة لهيئة الطرق والمواصلات ونخيل وإعمار للبنية التحتية ودبي الجنوب.',
    'ومع تسليم مزيد من المشاريع بنظام BIM، تُدرج المكاتب الاستشارية ومقاولو البنية التحتية سيفيل 3D بشكل متزايد ضمن المهارات التي يوظفون على أساسها.'],
  // First of two trainer introductions (the second one is longer and links the trainer page).
  ['<p>يقدّم الدورة <strong>مُكيش رايا</strong>، مدرب CAD وBIM بخبرة 11 عاماً في الإمارات، درّب محترفين عبر AutoCAD وRevit وSTAAD Pro وتخصصات الهندسة المدنية في مركز أوربت. التدريب قائم على المشاريع من الجلسة الأولى — تعمل على سيناريوهات تصميم حقيقية مستخدمة في مشاريع البنية التحتية الإماراتية. يشمل الدعم بعد التدريب وصولاً لمدة 30 يوماً للمواد وتواصلاً مباشراً مع المرشد وإرشاداً حول اختبارات شهادة Autodesk.</p>\n', ''],
  ['وبالنظر إلى مدى ثبات اشتراط بلدية دبي وهيئة الطرق والمواصلات لإجادة سيفيل 3D في مناقصات البنية التحتية، فإن حجز هذه الجلسة طريقة قليلة الالتزام لترى بالضبط ما يفصل مهارات سيفيل 3D الجاهزة لسوق العمل عن الفهم الذاتي على مستوى الدروس التعليمية، ومعظم الطلاب الذين يحضرونها يحجزون المجموعة المفضلة لديهم — حضورياً أو عبر الإنترنت — خلال الأسبوع نفسه.',
    'وحجز هذه الجلسة طريقة قليلة الالتزام لترى الفرق بين مهارات سيفيل 3D الجاهزة لسوق العمل والفهم على مستوى الدروس التعليمية، قبل أن تختار مجموعة حضورية أو عبر الإنترنت.'],
  ['\n\n<h3>لمن هذه الدورة؟</h3>', `\n\n${PROJECTS}<h3>لمن هذه الدورة؟</h3>`],
  ['\n\n<h3>المسارات المهنية</h3>', `\n\n${VERSUS}<h3>المسارات المهنية</h3>`],
  ['\n\n<h3>لماذا تتدرب في أوربت؟</h3>', `\n\n${CERT}<h3>لماذا تتدرب في أوربت؟</h3>`],
];

const VS_Q = 'الأوتوكاد Civil 3D أم الأوتوكاد العادي — أيهما أفضل لمشاريع الطرق والمساحة والبنية التحتية؟';
const VS_A = 'يتضمن سيفيل 3D أدوات أوتوكاد كاملة، ويضيف كائنات تصميم مخصصة للبنية التحتية: أسطح تُبنى من نقاط المساحة، ومحاور، ومقاطع طولية، وممرات، وشبكات مواسير. وهذه الكائنات مترابطة، فعند تعديل نقطة مساحة أو منسوب تصميم تتحدث المقاطع والممرات والكميات المبنية عليها تلقائياً، بينما في أوتوكاد العادي يُعاد رسم هذه العناصر يدوياً. لذلك يكفي أوتوكاد للرسم العام، أما لمشاريع الطرق والمساحة والبنية التحتية فسيفيل 3D هو الأنسب.';
const FAQS_NEW = [
  { question: 'ما المشاريع التي سأنفذها في دورة سيفيل 3D؟', answer: 'أربعة مشاريع تطبيقية: سطح أرض طبيعية من بيانات المساحة؛ وممر طريق مع لوحات المسقط والمقطع الطولي والمقاطع العرضية وكميات الحفر والردم؛ وتسوية موقع وأعمال ترابية مع تقسيم قطع الأراضي؛ وشبكة تصريف أمطار وصرف صحي مع شبكة مواسير ضغط لإمداد المياه.' },
  { question: 'هل تؤهلني الدورة لامتحان شهادة أوتوديسك في سيفيل 3D؟', answer: 'تغطي الدورة كل مواضيع امتحان Autodesk Certified Professional: Civil 3D for Infrastructure Design: بيانات المساحة، والأسطح والتسوية، والمحاور، والمقاطع الطولية، والممرات، وشبكات المواسير، وإدارة البيانات. وتوصي أوتوديسك بنحو 400 إلى 1,200 ساعة من الخبرة العملية قبل الامتحان، لذلك يتقدم له معظم المتدربين بعد بضعة أشهر من العمل. ويُحجز الامتحان بشكل منفصل عبر أوتوديسك، أما شهادتنا فهي شهادة إتمام معتمدة من KHDA.' },
];

const count = (text, find) => text.split(find).length - 1;

(async () => {
  const c = await prisma.course.findUnique({ where: { slug: SLUG }, include: { translations: { where: { locale: 'ar' } } } });
  const t = c && c.translations[0];
  if (!t) throw new Error('Arabic translation not found');
  let html = t.fullDescription1;
  const problems = [];
  let edits = 0;
  for (const [find, to] of BODY) {
    const n = count(html, find);
    if (to ? html.includes(to.trim().slice(0, 60)) : n === 0) continue; // already applied
    if (n !== 1) { problems.push(`body anchor found ${n}x: ${find.slice(0, 70)}`); continue; }
    html = html.replace(find, () => to); edits++;
  }
  const faqs = (Array.isArray(t.faqs) ? t.faqs : []).map((f) => ({ ...f }));
  const vs = faqs.find((f) => f.question === VS_Q);
  if (!vs) problems.push('AutoCAD vs Civil 3D FAQ not found');
  else if (vs.answer !== VS_A) { vs.answer = VS_A; edits++; }
  const missing = FAQS_NEW.filter((n) => !faqs.some((f) => f.question === n.question));
  if (missing.length) {
    const at = faqs.findIndex((f) => f.question === 'ما هي شروط الالتحاق بدورة الأوتوكاد Civil 3D؟');
    if (at < 0) problems.push('prerequisites FAQ not found');
    else { faqs.splice(at + 1, 0, ...missing); edits += missing.length; }
  }
  // The summary above the Read More spells the trainer's name differently from the body (موكيش, linked).
  let web = t.webDescription || '';
  if (web.includes('مُكيش رايا')) { web = web.split('مُكيش رايا').join('موكيش رايا'); edits++; }
  if (problems.length) { console.log('STOP, nothing written:\n ' + problems.join('\n ')); process.exitCode = 1; return prisma.$disconnect(); }
  const words = (s) => s.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
  console.log(`${edits} edits; Read More ${words(t.fullDescription1)} -> ${words(html)} words; FAQs ${(t.faqs || []).length} -> ${faqs.length}`);
  console.log((html.match(/<h3>[^<]*<\/h3>/g) || []).join('\n'));
  console.log('761bn mentions:', count(html, '761'), '| trainer intros:', count(html, 'بخبرة 11 عاماً'), '| "100 مليون":', count(html, '100 مليون'));
  if (APPLY && edits) {
    await prisma.courseTranslation.update({ where: { id: t.id }, data: { fullDescription1: html, faqs, ...(web !== (t.webDescription || '') ? { webDescription: web } : {}) } });
    const { revalidateTag, revalidatePath } = require('../src/lib/revalidate');
    await revalidateTag('courses');
    await revalidatePath(`/ar/courses/${SLUG}`);
    try { await require('../src/lib/indexnow').submitIndexNow([`/ar/courses/${SLUG}`]); } catch (e) { console.log('IndexNow:', e.message); }
    console.log('applied');
  }
  await prisma.$disconnect();
})();
