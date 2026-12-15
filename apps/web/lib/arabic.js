// Shared Arabic labels for the /ar pages.
export const CATEGORY_AR = {
  'engineering-courses': 'الدورات الهندسية',
  'architecture-and-engineering': 'العمارة والتصميم الداخلي',
  'bim-programs': 'برامج نمذجة معلومات البناء (BIM)',
  'designing-and-modelling': 'التصميم الجرافيكي والوسائط المتعددة',
  'computer-and-it': 'الحاسوب وتقنية المعلومات',
  'professional-development': 'الأعمال والمحاسبة والتسويق',
  technology: 'التكنولوجيا',
};

// Arabic course pages grouped by their English course's category (stable order, 'other' last).
export function groupArabicCourses(rows, courses) {
  const categoryBySlug = Object.fromEntries((courses || []).map((c) => [c.slug, c.category]));
  const groups = new Map();
  for (const r of rows || []) {
    const cat = categoryBySlug[r.slug];
    const key = cat?.slug && CATEGORY_AR[cat.slug] ? cat.slug : 'other';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(r);
  }
  return [...Object.keys(CATEGORY_AR), 'other'].filter((k) => groups.has(k)).map((k) => ({ key: k, label: k === 'other' ? 'دورات أخرى' : CATEGORY_AR[k], items: groups.get(k) }));
}

// The English twin of an Arabic URL (/ar/courses/x -> /courses/x).
export const englishPath = (pathname) => (pathname || '').replace(/^\/ar(?=\/|$)/, '') || '/';

// Arabic name and short bio for each trainer, keyed by trainer slug. Arabic course
// pages take WHO teaches from the English course (course.trainers), so the two languages can
// never name different people; only the wording comes from here. Facts are from each bio.
export const TRAINER_AR = {
  'karthikayan-balamurugan': { name: 'كارثيكايان بالاموروجان', desc: 'مدرب CAD وBIM والتصوّر ثلاثي الأبعاد بخبرة تتجاوز 15 عاماً في 8 دول. بدأ مسيرته عام 2011 رسّاماً بنظام CAD، وعمل سابقاً مع Pearson VUE وCADD Centre Training Services. درّب أكثر من 2,000 متدرب على Revit وAutoCAD وBIM.' },
  'mukesh-raiya': { name: 'موكيش رايا', desc: 'مدرب BIM ونظم المعلومات الجغرافية والتصميم الإنشائي بخبرة تدريبية 11 عاماً، درّب أكثر من 1,000 متدرب في أوربت. يعمل في أوربت منذ سبتمبر 2023، ولديه خبرة عملية كمهندس مدني. قدّم ورش عمل للشركات في الإمارات والهند على STAAD Pro وRevit وMicrosoft Project وPrimavera P6.' },
  'nishank-kumar': { name: 'نيشانك كومار', desc: 'مدرب CAD وBIM وMEP بخبرة تزيد على 6 سنوات. يعمل في أوربت منذ فبراير 2024، ودرّب أكثر من 500 متدرب على AutoCAD وSolidWorks وRevit MEP. يجمع بين خبرته في الهندسة الميكانيكية وأنظمة MEP والتدريب العملي.' },
  'shabeer-ismail': { name: 'شبير إسماعيل', desc: 'رئيس قسم تقنية المعلومات والهندسة في أوربت، بخبرة تزيد على 15 عاماً، درّب أكثر من 1,000 متدرب. يعمل في أوربت منذ فبراير 2024، ويدرّب على Cisco CCNA/CCNP وFortinet NSE وAzure والشبكات والأنظمة الأمنية والطاقة المتجددة.' },
  'n-kumar': { name: 'إن كومار', desc: 'مدرب تطوير الويب بخبرة 6 سنوات في تطوير الواجهات الأمامية والخلفية والتطبيقات المتكاملة. تشمل الدورات HTML وCSS وJavaScript وReact وNode.js وPython وWordPress وغيرها. حصصه عملية: يكتب المتدربون الكود في كل حصة ويبنون مشاريع متكاملة خطوة بخطوة.' },
  'ahmed-ali': { name: 'أحمد علي', desc: 'مدرب التسويق الرقمي والذكاء الاصطناعي والتصميم الإبداعي بخبرة 8 سنوات. تشمل الدورات التسويق الرقمي وSEO وChatGPT وهندسة الأوامر وCanva وPremiere Pro وAdobe XD. الحصص عملية وتقوم على مهام واقعية مثل تخطيط حملة أو كتابة أوامر فعّالة.' },
  'satayam-jangid': { name: 'ساتيام جانجيد', desc: 'مدرب تصميم CAD الميكانيكي بخبرة 7 سنوات في التصميم البارامتري ثلاثي الأبعاد. تشمل الدورات SolidWorks وCATIA وCreo Parametric وAutodesk Inventor. يصمم المتدربون قطعاً وتجميعات عملية في كل حصة ويحصلون على ملاحظات على تصاميمهم.' },
  'k-balamurugan': { name: 'ك. بالاموروجان', desc: 'مدرب تحليل البيانات وباور بي آي وإكسل بخبرة 8 سنوات. تشمل الدورات Microsoft Office وإكسل المتقدم وتحليل البيانات وPower BI. يعمل المتدربون على بيانات عملية في كل حصة.' },
  'p-kumari': { name: 'بي كوماري', desc: 'مدربة برامج المحاسبة بخبرة 3 سنوات في Tally وQuickBooks وOdoo. يركّز التدريب على العمل اليومي لفريق الحسابات: يُدخل المتدربون قيوداً على بيانات شركة تجريبية في كل حصة ويتابعون أثرها في التقارير.' },
};
export const trainerAr = (t) => ({ ...t, nameAr: TRAINER_AR[t.slug]?.name || t.name, descAr: TRAINER_AR[t.slug]?.desc || '' });
