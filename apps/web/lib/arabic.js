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

// Arabic name and one-line description for each trainer, keyed by trainer slug. Arabic course
// pages take WHO teaches from the English course (course.trainers), so the two languages can
// never name different people; only the wording comes from here. Facts are from each bio.
export const TRAINER_AR = {
  'karthikayan-balamurugan': { name: 'كارثيكايان بالاموروجان', desc: 'مدرب CAD وBIM والتصوّر ثلاثي الأبعاد بخبرة تتجاوز 15 عاماً في 8 دول.' },
  'mukesh-raiya': { name: 'موكيش رايا', desc: 'مدرب BIM ونظم المعلومات الجغرافية والتصميم الإنشائي بخبرة تدريبية 11 عاماً، درّب أكثر من 1,000 متدرب في أوربت.' },
  'nishank-kumar': { name: 'نيشانك كومار', desc: 'مدرب CAD وBIM وMEP بخبرة تزيد على 6 سنوات.' },
  'shabeer-ismail': { name: 'شبير إسماعيل', desc: 'رئيس قسم تقنية المعلومات والهندسة في أوربت، بخبرة تزيد على 15 عاماً، درّب أكثر من 1,000 متدرب.' },
  'n-kumar': { name: 'إن كومار', desc: 'مدرب تطوير الويب بخبرة 6 سنوات في تطوير الواجهات الأمامية والخلفية والتطبيقات المتكاملة.' },
  'ahmed-ali': { name: 'أحمد علي', desc: 'مدرب التسويق الرقمي والذكاء الاصطناعي والتصميم الإبداعي بخبرة 8 سنوات.' },
  'satayam-jangid': { name: 'ساتيام جانجيد', desc: 'مدرب تصميم CAD الميكانيكي بخبرة 7 سنوات في التصميم البارامتري ثلاثي الأبعاد.' },
  'k-balamurugan': { name: 'ك. بالاموروجان', desc: 'مدرب تحليل البيانات وباور بي آي وإكسل بخبرة 8 سنوات.' },
  'p-kumari': { name: 'بي كوماري', desc: 'مدربة برامج المحاسبة بخبرة 3 سنوات في Tally وQuickBooks وOdoo.' },
};
export const trainerAr = (t) => ({ ...t, nameAr: TRAINER_AR[t.slug]?.name || t.name, descAr: TRAINER_AR[t.slug]?.desc || '' });
