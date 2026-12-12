/**
 * Pure HTML transforms used by the SEO content scripts. They edit stored HTML strings with
 * targeted regex/tag-split edits (never parse-and-reserialise), so markup the editor wrote is
 * left exactly as it was everywhere except the spot being fixed.
 */

const stripTags = (s) => (s || '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const tokens = (s) => (stripTags(s).toLowerCase().match(/[\p{L}\p{N}]+/gu) || []);
const HEADING_RE = /(<h([1-6])(\s[^>]*)?>)([\s\S]*?)(<\/h\2>)/gi;
const isQuestion = (t) => /\?|؟|^(what|why|how|who|which|when|where|is|can|does|do|should)\b/i.test(t);

/** Headings repeated across several HTML fields of one page: later copies get a distinct name. */
function renameDuplicateHeadings(fields, { reserved = [] } = {}) {
  const seen = new Set(reserved.map((t) => t.toLowerCase()));
  const log = [];
  const out = fields.map((html) => (html || '').replace(HEADING_RE, (all, open, lvl, attrs, inner, close) => {
    const text = stripTags(inner);
    const key = text.toLowerCase();
    if (!key) return all;
    if (!seen.has(key)) { seen.add(key); return all; }
    let next = null;
    let m;
    if ((m = text.match(/^What Is the (.+?) Course\?$/i))) next = `What Does the ${m[1]} Course Include?`;
    else if ((m = text.match(/^What Is (.+?)\?$/i))) next = `How Does ${m[1]} Work?`;
    else if ((m = text.match(/^What Are (.+?)\?$/i))) next = `How Do ${m[1]} Work?`;
    if (!next || seen.has(next.toLowerCase())) return all;
    seen.add(next.toLowerCase());
    log.push({ before: text, after: next });
    return `${open}${next}${close}`;
  }));
  return { fields: out, log };
}

// Pattern → question rewrites for article headings that are statements. Each produces a
// natural question with the same meaning; headings that match nothing are left alone.
const QUESTION_RULES = [
  [/^(?:Conclusion|Final Thoughts|Wrapping Up|In Summary|Summary|Key Takeaways)$/i, () => 'What Are the Key Takeaways?'],
  [/^Understanding the Importance of (.+)$/i, (m) => `Why Is ${m[1]} Important?`],
  [/^Understanding the Benefits of (.+)$/i, (m) => `What Are the Benefits of ${m[1]}?`],
  [/^Understanding the Role of (.+?) in (.+)$/i, (m) => `What Role Does ${m[1]} Play in ${m[2]}?`],
  [/^Understanding (?:the )?(.+?) vs\.? (.+)$/i, (m) => `What Is the Difference Between ${m[1]} and ${m[2]}?`],
  [/^(?:The )?Difference Between (.+)$/i, (m) => `What Is the Difference Between ${m[1]}?`],
  [/^(.{3,40}?) vs\.? (.{3,40})$/i, (m) => `${m[1]} vs ${m[2]}: Which Should You Choose?`],
  [/^(?:The )?Importance of (.+)$/i, (m) => `Why Is ${m[1]} Important?`],
  [/^(?:The )?(?:Key |Main |Top )?Benefits of (.+)$/i, (m) => `What Are the Benefits of ${m[1]}?`],
  [/^(?:The )?(?:Key |Main |Top )?Advantages of (.+)$/i, (m) => `What Are the Advantages of ${m[1]}?`],
  [/^(?:Common |Key |Main )?Challenges (?:Faced )?(?:in|of|with|for) (.+)$/i, (m) => `What Are the Main Challenges in ${m[1]}?`],
  [/^(?:The )?Role of (.+?) in (.+)$/i, (m) => `What Role Does ${m[1]} Play in ${m[2]}?`],
  [/^(?:The )?Impact of (.+?) on (.+)$/i, (m) => `How Does ${m[1]} Affect ${m[2]}?`],
  [/^(?:The )?(?:Key |Main |Top |Essential |New )?Features of (.+)$/i, (m) => `What Are the Key Features of ${m[1]}?`],
  [/^(?:The )?Future of (.+)$/i, (m) => `What Is the Future of ${m[1]}?`],
  [/^(?:The )?Evolution of (.+)$/i, (m) => `How Has ${m[1]} Evolved?`],
  [/^(?:Top |Best |Practical |Essential )?(?:Tips|Best Practices) for (.+)$/i, (m) => `What Are the Best Tips for ${m[1]}?`],
  [/^Strategies (?:to|for) (?:Optimi[sz]e|Improve) (.+)$/i, (m) => `How Can You Improve ${m[1]}?`],
  [/^Strategies for (.+)$/i, (m) => `What Are the Best Strategies for ${m[1]}?`],
  [/^Tools (?:and Technologies )?(?:for|to) (.+)$/i, (m) => `Which Tools Help With ${m[1]}?`],
  [/^Getting Started (?:with|With) (.+)$/i, (m) => `How Do You Get Started With ${m[1]}?`],
  [/^Choosing (?:the Right )?(.+)$/i, (m) => `How Do You Choose the Right ${m[1]}?`],
  [/^Preparing for (.+)$/i, (m) => `How Should You Prepare for ${m[1]}?`],
  [/^Why (.+?)\.?$/i, (m) => `Why ${m[1]}?`],
  [/^Is (.+?)\.?$/i, (m) => `Is ${m[1]}?`],
  [/^Can (.+?)\.?$/i, (m) => `Can ${m[1]}?`],
];

/** Article with no question headings: rewrite up to `max` pattern-matching H2/H3s as questions. */
function questionizeHeadings(html, { max = 2 } = {}) {
  const log = [];
  if (!html) return { html, log };
  const heads = [...html.matchAll(HEADING_RE)].map((m) => stripTags(m[4]));
  if (heads.some(isQuestion)) return { html, log };
  let left = max;
  const out = html.replace(HEADING_RE, (all, open, lvl, attrs, inner, close) => {
    if (left <= 0 || !['2', '3'].includes(lvl)) return all;
    // "Conclusion: The Impact of X on Y" is judged by what follows the label.
    const text = stripTags(inner).replace(/:\s*$/, '').replace(/^(?:Conclusion|Final Thoughts)\s*[:–—-]\s*(?=\S)/i, '');
    if (text.length > 90) return all;
    for (const [re, fn] of QUESTION_RULES) {
      const m = text.match(re);
      if (m) {
        const q = fn(m).replace(/\s+/g, ' ').replace(/\?\?$/, '?');
        left -= 1;
        log.push({ before: text, after: q });
        return `${open}${q}${close}`;
      }
    }
    return all;
  });
  return { html: out, log };
}

/** Removes empty-meaning headings such as a bare "Introduction" (the text below stays). */
function removeGenericHeadings(html) {
  const log = [];
  const out = (html || '').replace(HEADING_RE, (all, open, lvl, attrs, inner) => {
    const t = stripTags(inner);
    if (/^(introduction|intro|overview)$/i.test(t)) { log.push({ before: t, after: '(heading removed, text kept)' }); return ''; }
    return all;
  });
  return { html: out, log };
}

/**
 * Splits <p> paragraphs longer than `max` words at the sentence boundary closest to the middle
 * (only at boundaries outside inline tags), recursively. `firstMax` applies to the first
 * paragraph of the field so the opening stays short and quotable.
 */
function splitLongParagraphs(html, { max = 110, firstMax = null } = {}) {
  let count = 0;
  let first = true;
  const split = (inner, limit) => {
    if (tokens(inner).length <= limit) return [inner];
    const parts = inner.split(/(<[^>]+>)/);
    const cands = [];
    let depth = 0;
    let pos = 0;
    for (const part of parts) {
      if (part.startsWith('<')) {
        if (/^<\//.test(part)) depth = Math.max(0, depth - 1);
        else if (!/\/>$/.test(part) && !/^<(br|img|wbr)\b/i.test(part)) depth += 1;
      } else if (depth === 0) {
        const re = /[.!?]["”’)]?\s+(?=[A-Z“"‘(\d])/g;
        let m;
        while ((m = re.exec(part))) cands.push(pos + m.index + m[0].length);
      }
      pos += part.length;
    }
    if (!cands.length) return [inner];
    const total = tokens(inner).length;
    const best = cands.reduce((b, c) => (Math.abs(tokens(inner.slice(0, c)).length - total / 2) < Math.abs(tokens(inner.slice(0, b)).length - total / 2) ? c : b));
    const a = inner.slice(0, best).trim();
    const b = inner.slice(best).trim();
    if (!a || !b || tokens(a).length < 15 || tokens(b).length < 15) return [inner];
    return [...split(a, limit), ...split(b, limit)];
  };
  const out = (html || '').replace(/<p(\s[^>]*)?>([\s\S]*?)<\/p>/gi, (all, attrs = '', inner) => {
    const limit = first && firstMax && tokens(inner).length >= 12 ? firstMax : max;
    if (tokens(inner).length >= 12) first = false;
    if (/<(p|div|ul|ol|table|h[1-6])\b/i.test(inner)) return all;
    const pieces = split(inner, limit);
    if (pieces.length === 1) return all;
    count += pieces.length - 1;
    return pieces.map((p, i) => `<p${i === 0 ? attrs : ''}>${p}</p>`).join('');
  });
  return { html: out, splits: count };
}

/** Adds alt text to <img> tags that have none (or an empty one). */
function addMissingAlt(html, alt) {
  let count = 0;
  const safe = String(alt).replace(/"/g, '&quot;');
  const out = (html || '').replace(/<img\b([^>]*?)(\/?)>/gi, (all, attrs, slash) => {
    if (/\salt\s*=\s*"[^"]+"/i.test(attrs) || /\salt\s*=\s*'[^']+'/i.test(attrs)) return all;
    count += 1;
    const cleaned = attrs.replace(/\salt\s*=\s*("[^"]*"|'[^']*'|\S+)/i, '');
    return `<img${cleaned} alt="${safe}"${slash ? ' /' : ''}>`;
  });
  return { html: out, count };
}

/** Trims a meta description to ≤ max chars, ending on a sentence if possible, else a word. */
function trimMeta(text, max = 158) {
  const t = stripTags(text);
  if (t.length <= 170) return t;
  const cut = t.slice(0, max);
  const sentence = cut.match(/^(.*[.!?])\s/);
  if (sentence && sentence[1].length >= 110) return sentence[1];
  return `${cut.replace(/[\s,;:–-]+\S*$/, '')}…`;
}

/**
 * Imported news posts used bold one-line paragraphs as section titles (<p><strong>X</strong></p>).
 * Those are headings: they become <h2> (or <h3> when the post already has real H2s).
 */
function promotePseudoHeadings(html) {
  const log = [];
  if (!html) return { html, log };
  const level = /<h2[\s>]/i.test(html) ? 3 : 2;
  const out = html.replace(/<p(?:\s[^>]*)?>\s*<(strong|b)>([^<]{3,100})<\/\1>\s*<\/p>/gi, (all, tag, text) => {
    const t = text.replace(/\s+/g, ' ').trim();
    if (/[.,;]$/.test(t) || tokens(t).length > 14) return all;
    const clean = t.replace(/:$/, '');
    log.push({ before: `<p><${tag}>${t}</${tag}></p>`, after: `<h${level}>${clean}</h${level}>` });
    return `<h${level}>${clean}</h${level}>`;
  });
  return { html: out, log };
}

/**
 * Repairs a link whose closing quote was lost on import: the rest of the article ended up
 * HTML-escaped inside the href. The escaped text is the original markup, so decoding it
 * restores the article exactly.
 */
function repairEscapedHref(html) {
  if (!html) return { html, repaired: 0 };
  let repaired = 0;
  const out = html.replace(/href="(https?:\/\/[^"&\s]+?)&gt;([^"]*&lt;\/[a-z][^"]*)"/gi, (all, url, rest) => {
    repaired += 1;
    const decoded = rest.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;amp;/g, '&amp;');
    return `href="${url.replace(/^https?:\/\/(www\.)?orbittraining\.ae/, '')}">${decoded}"`;
  });
  return { html: out, repaired };
}

module.exports = { promotePseudoHeadings, repairEscapedHref,  stripTags, tokens, isQuestion, renameDuplicateHeadings, questionizeHeadings, removeGenericHeadings, splitLongParagraphs, addMissingAlt, trimMeta, QUESTION_RULES };
