// Some CMS text fields (FAQ answers, short descriptions, excerpts) hold HTML that was stored
// as text. Rendered as a React string, the tags show up on the page as literal "<p>…".
// These helpers turn that content into either safe, minimal HTML or plain paragraphs.

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'", rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', ndash: '–', mdash: '—', hellip: '…' };

export function decodeEntities(str) {
  return String(str || '')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
    .replace(/&([a-z0-9#]+);/gi, (m, name) => ENTITIES[name.toLowerCase()] ?? m);
}

export const hasHtml = (str) => /<\/?[a-z][^>]*>/i.test(str || '');

// Plain text: block-level tags become line breaks, every other tag is dropped.
export function toPlainText(str) {
  return decodeEntities(
    String(str || '')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|li|h[1-6]|ul|ol|tr)>/gi, '\n')
      .replace(/<li[^>]*>/gi, '• ')
      .replace(/<[^>]+>/g, ''),
  )
    .replace(/[ \t]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{2,}/g, '\n')
    .trim();
}

export const toParagraphs = (str) => toPlainText(str).split(/\n+/).map((s) => s.trim()).filter(Boolean);

const ALLOWED = new Set(['p', 'br', 'strong', 'b', 'em', 'i', 'ul', 'ol', 'li', 'a']);
const escapeAttr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

// Minimal allowlist sanitiser for short rich text: keeps paragraphs, lists, emphasis and links
// (href only, same-site paths or http(s)); every other tag and every attribute is removed.
export function safeInlineHtml(str) {
  const html = String(str || '').replace(/<(script|style|iframe)[\s\S]*?<\/\1>/gi, '');
  return html.replace(/<(\/?)([a-z0-9]+)([^>]*)>/gi, (m, close, tag, attrs) => {
    const t = tag.toLowerCase();
    if (!ALLOWED.has(t)) return '';
    if (close) return `</${t}>`;
    if (t === 'a') {
      const href = attrs.match(/href\s*=\s*["']([^"']*)["']/i)?.[1] || '';
      if (!/^(\/(?!\/)|https?:\/\/)/i.test(href)) return '<a>';
      return `<a href="${escapeAttr(href)}">`;
    }
    return `<${t}>`;
  });
}
