function escapeHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function isHeaderLine(line) {
  return /:$/.test(line) && line.split(' ').length <= 6;
}

/**
 * The migrated WP job postings store their body as a leading heading tag followed by
 * plain, newline-separated text (no real <p>/<ul> markup) — rendered raw, it collapses
 * into one unreadable wall of text. This reconstructs paragraphs and bullet lists from
 * the blank-line/short-header-line pattern WP authors used ("Key Responsibilities:"
 * followed by one line per bullet), so the real content renders properly without
 * dropping or hiding any of it from readers or crawlers.
 */
export function formatJobDescription(raw) {
  if (!raw) return '';

  const headingMatch = raw.match(/^\s*(<h[1-6][^>]*>.*?<\/h[1-6]>)/i);
  const heading = headingMatch ? headingMatch[1] : '';
  const body = headingMatch ? raw.slice(headingMatch[0].length) : raw;

  // Some postings mix real tags into the plain lines ("<h3>Key Responsibilities:</h3>",
  // "<li>…</li>"). Unwrap those so every line is plain text before it is escaped below;
  // otherwise the tags were escaped and shown on the page as literal text.
  const lines = body.split(/\r?\n/).map((l) => l
    .replace(/^<h[1-6][^>]*>(.*?)<\/h[1-6]>$/i, (_, t) => (/:$/.test(t.trim()) ? t.trim() : `${t.trim()}:`))
    .replace(/<\/?(li|ul|ol|p|strong|b|em|span)[^>]*>/gi, '')
    .replace(/&amp;/g, '&')
    .trim());

  let html = heading;
  let paragraphBuffer = [];
  let listItems = [];
  let inList = false;

  const flushParagraph = () => {
    if (paragraphBuffer.length) {
      html += `<p>${escapeHtml(paragraphBuffer.join(' '))}</p>`;
      paragraphBuffer = [];
    }
  };
  const flushList = () => {
    if (listItems.length) {
      html += `<ul>${listItems.map((it) => `<li>${escapeHtml(it)}</li>`).join('')}</ul>`;
      listItems = [];
    }
  };

  // Once a short "Label:" line is seen, every following line is a bullet (one per
  // line, no literal bullet characters) until the next such label — a blank line in
  // between (WP's spacing after the label / between sections) never ends the list.
  for (const line of lines) {
    if (!line) {
      flushParagraph();
      continue;
    }
    if (isHeaderLine(line)) {
      flushParagraph();
      flushList();
      html += `<h4>${escapeHtml(line)}</h4>`;
      inList = true;
      continue;
    }
    if (inList) {
      listItems.push(line);
    } else {
      paragraphBuffer.push(line);
    }
  }
  flushParagraph();
  flushList();
  return html;
}
