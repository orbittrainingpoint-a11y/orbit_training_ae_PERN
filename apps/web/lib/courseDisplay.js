// Course names in the CMS are stored short ("ArchiCAD", "3D Printing"). Pages display a
// fuller "X Course in Dubai" form — but some names already carry a natural suffix word
// ("After Effects Course", "BIM Manager Training"), so blindly appending produces
// duplicates like "After Effects Course Course in Dubai". Only append when the name
// doesn't already read like a complete course title.
export function courseDisplayName(name) {
  const trimmed = (name || '').trim();
  if (/\b(course|training|program)\b/i.test(trimmed)) return trimmed;
  return `${trimmed} Course in Dubai`;
}

// Same idea without the "in Dubai" suffix, for headings like "X Course Outlines"
// or "X Course Detailed Description" where only the word "Course" is needed.
export function courseWithWord(name) {
  const trimmed = (name || '').trim();
  if (/\b(course|training|program)\b/i.test(trimmed)) return trimmed;
  return `${trimmed} Course`;
}
