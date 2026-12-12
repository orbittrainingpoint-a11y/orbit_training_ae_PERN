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
