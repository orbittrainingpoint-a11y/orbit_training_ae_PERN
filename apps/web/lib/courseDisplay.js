// Course names in the CMS are stored short ("ArchiCAD", "3D Printing"). Pages display a
// fuller "X Course in Dubai" form — but some names already carry a natural suffix word
// ("After Effects Course", "BIM Manager Training"), so blindly appending produces
// duplicates like "After Effects Course Course in Dubai". Only append when the name
// doesn't already read like a complete course title.
export function courseDisplayName(name) {
  const trimmed = (name || '').trim();
  if (/\b(courses?|training|program)\b/i.test(trimmed)) return /dubai/i.test(trimmed) ? trimmed : `${trimmed} in Dubai`;
  return `${trimmed} Course in Dubai`;
}

// Categories that have a real, indexable hub page at their old WordPress URL. Links point
// there (a crawlable, static URL) instead of the /courses?category= filter view.
// Categories without a hub of their own open their section on the hub that lists them.
export const CATEGORY_HUBS = {
  'engineering-courses': '/engineering-courses',
  'bim-programs': '/engineering-courses#bim-programs',
  'architecture-and-engineering': '/engineering-courses#architecture-and-engineering',
  'computer-and-it': '/computer-and-it-training',
  'designing-and-modelling': '/computer-and-it-training#designing-and-modelling',
  'professional-development': '/computer-and-it-training#professional-development',
};
export function categoryHref(slug) {
  return CATEGORY_HUBS[slug] || `/courses?category=${slug}`;
}

// Same idea without the "in Dubai" suffix, for headings like "X Course Outlines"
// or "X Course Detailed Description" where only the word "Course" is needed.
export function courseWithWord(name) {
  const trimmed = (name || '').trim();
  if (/\b(courses?|training|program)\b/i.test(trimmed)) return trimmed;
  return `${trimmed} Course`;
}
