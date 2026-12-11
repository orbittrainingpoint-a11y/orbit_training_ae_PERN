// Shallow-merges a static page's default `sections` with whatever the CMS `Page` row
// has saved, one level deep, so an admin can override just `hero.title` without having
// to also carry over `hero.subtitle` in the JSON they're editing.
export function mergeSections(defaults, overrides) {
  if (!overrides) return defaults;
  const out = { ...defaults };
  for (const key of Object.keys(defaults)) {
    if (overrides[key] === undefined) continue;
    const def = defaults[key];
    const ov = overrides[key];
    if (def && typeof def === 'object' && !Array.isArray(def) && ov && typeof ov === 'object' && !Array.isArray(ov)) {
      out[key] = { ...def, ...ov };
    } else {
      out[key] = ov;
    }
  }
  return out;
}
