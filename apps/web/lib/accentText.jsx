// Renders CMS-edited copy that marks accent-colored words with {{double braces}}.
// e.g. "Upgrade your {{Skills}}" -> "Upgrade your " + <span className="text-accent">Skills</span>
export function renderAccent(text) {
  if (!text) return null;
  const parts = String(text).split(/\{\{(.+?)\}\}/g);
  return parts.map((part, i) =>
    i % 2 === 1 ? <span key={i} className="text-accent">{part}</span> : part
  );
}
