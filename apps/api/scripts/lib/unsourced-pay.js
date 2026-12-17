/* Removes pay figures that carry no published source from course HTML, in English and Arabic.
 * Tables keep their role columns and lose the pay column; sentences lose the pay clause when the rest
 * still reads as a sentence, otherwise the sentence goes. */
const N = '\\d+(?:,\\d{3})*(?:\\.\\d+)?[Kk]?(?![\\d]|,\\d)';
const DASH = '\\s*(?:–|—|-|to|and)\\s*';
const M = `(?:AED|Dhs?\\.?)\\s?${N}(?:${DASH}(?:AED\\s?)?${N})?\\+?(?:\\s*(?:or more|and above|or higher|plus))?(?:\\s*(?:per month|\\/\\s?month|monthly|a month|each month))?`;
const MONEY = /(?:AED|Dhs?\.?)\s?\d|[\d,]{4,}\s*[–-]\s*[\d,]{4,}\s*(?:per month|\/month|monthly)/i;
const MONEY_AR = /[\d٠-٩][\d٠-٩,.]*\s*(?:ألف\s*)?(?:درهم|د\.إ)/;
const NOT_PAY = /\b(?:b|m|tr)illion\b|مليار|مليون|تريليون|AED [\d.,]+ ?(?:bn|M)\b/i;
const PAY_WORD = /\bearn|salar|per month|\/month|monthly|\bpay\b|income|per deliverable|per project|retainer|day rate|per hour|راتب|رواتب|شهري|يكسب|دخل|أجر|يتقاض/i;
const COST_WORD = /\bexam\b|fee\b|fees\b|\bcosts?\b|fine\b|penalt|\bVAT\b|turnover|threshold|licen[cs]e|subscription|(?:^|\s)(?:ال)?رسوم(?=\s|$)|تكلف/i;
const VAGUE = /salar|\bpay\b|\bearnings?\b|\bearns?\b|راتب|رواتب/i;
const VAGUE_CLAIM = /\d+\s?[–-]?\s?\d*\s?%|strongest|highest|higher salar|significant(?:ly)? (?:higher|increase)|premium (?:salar|pay|rates)|(?:salary|pay) premium|well[- ]paid|top-paying|tax-free|competitive|salary (?:band|data|range|jump|premium|boost|figure|expectation)|salary-boost|upward pressure|salaries in|stronger salar|strong relative|salary uplift|structured salar|راتب متميز|أعلى/i;

const isPay = (s) => {
  const t = s.replace(/<[^>]+>/g, '');
  if (MONEY.test(t) || MONEY_AR.test(t)) {
    if (NOT_PAY.test(t) && !/\bearn|salar|per month|شهري|راتب/i.test(t)) return false;
    if (COST_WORD.test(t) && !PAY_WORD.test(t) && !/AED\s?[\d,]+\s?[–-]\s?[\d,]+/.test(t)) return false;
    return true;
  }
  return VAGUE.test(t) && VAGUE_CLAIM.test(t);
};

const TRIM = [
  [new RegExp(`\\s*\\((?:[^()]*?)${M}[^()]*\\)`, 'gi'), ''],
  [new RegExp(`(,| —| –)? (?:and |each |often |typically |usually |generally |commonly |both |all )*(?:earning|commanding|making|paying|with (?:typical |starting |average |monthly )*(?:salar(?:y|ies)|pay|earnings)(?: (?:typically|often|usually|generally))?(?: (?:of|from|at|between|around|ranging from|ranging between|starting at|starting from|reaching|in the range of))?)(?: (?:typically|often|usually|approximately|around|roughly|about|between|from|up to|upwards of|somewhat more at))*\\s+${M}(?:,? (?:depending on|reflecting|based on|given|according to)[^.;]*)?(?=([.,;:]|\\s*$)| (?:and (?!AED)|while|as|are|at|in|but|since|because|across|for)\\b| —| –)( and(?= \\w+ing\\b))?`, 'gi'),
    (m, lead, _e, andIng, off, whole) => {
      const clause = whole.slice(0, off).replace(/<[^>]+>/g, '').split(/[,;:—–.]/).pop();
      if (!lead && /\b(?:with|can|could|from)\b/i.test(clause) && !/\b(?:role|position|manager|engineer|specialist)s?\s*$/i.test(clause)) return m;
      return andIng ? ',' : '';
    }],
];
TRIM.push(
  [new RegExp(`,? (?:typically |generally |often )?in the ${M} range(?: in Dubai)?(?: depending on[^.;]*)?`, 'gi'), ''],
  [new RegExp(`(\\b(?:roles?|positions?|leadership)(?: \\([^)]*\\))?) (?:at|paying) ${M}`, 'gi'), '$1'],
);
const tidy = (s) => s.replace(/\s+([.,;:])/g, '$1').replace(/,\s*\./g, '.').replace(/,{2,}/g, ',').replace(/ {2,}/g, ' ').replace(/(?:,| —| –)\s*$/, '.');

function cleanSentence(s) {
  if (!isPay(s)) return s;
  let t = s.replace(/ and (?:best|highest)-paid/g, '').replace(/ and financially rewarding/g, '').replace(/, generally the higher-paid track[^.]*/g, '').replace(/ — fintech entry salaries[^.]*/g, '').replace(/highest-paid design track/g, 'most specialised design track');
  for (const [re, to] of TRIM) t = t.replace(re, to);
  t = tidy(t)
    .replace(/,? with (?:typical |typically |commonly )*(?:project |freelance )?(?:salaries|rates)(?: commonly| typically)?\.$/i, '.');
  if (/\b(?:commonly|typically|generally fall|usually|around|between|ranging|salaries)\.$/i.test(t)) return '';
  if (t !== s && !isPay(t) && t.replace(/<[^>]+>/g, '').trim().split(/\s+/).length >= 7) return t;
  // Keep the half before "and/while" when only the second half is about pay (never the reverse).
  return '';
}
const split = (text) => text.split(/(?<=[.!?؟](?:<\/(?:strong|em|b|a|span)>)?["”’)]?)\s+(?=(?:<[^/][^>]*>)?["“‘(]?[A-Z0-9\u0600-\u06ff])/);
const balanced = (s) => ['strong', 'em', 'b', 'a', 'span', 'i'].every((t) => (s.match(new RegExp(`<${t}[\\s>]`, 'g')) || []).length === (s.match(new RegExp(`</${t}>`, 'g')) || []).length);

function cleanText(text, log) {
  if (!text) return text;
  const parts = split(text);
  const out = parts.map((s) => {
    const c = cleanSentence(s);
    if (c !== s && !balanced(c) !== !balanced(s)) { log && log('UNBALANCED', s, c); }
    if (c !== s && log) log(c ? 'TRIM' : 'DROP', s, c);
    return c;
  });
  if (out.every((s, i) => s === parts[i])) return text;
  // A sentence that leans on a removed one ("These figures…") goes with it.
  for (let i = 1; i < out.length; i += 1) {
    const t = out[i].replace(/<[^>]+>/g, '');
    if (out[i] && parts[i - 1] && !out[i - 1] && /^(?:These (?:figures|ranges|salaries|numbers|rates)|This (?:range|figure|salary|premium|pay)|Those (?:figures|salaries)|Salary data|Figures|With (?:experience|progression), (?:this|these|that) )|^(?:هذه الأرقام|هذا الراتب)/i.test(t)) {
      if (log) log('DROP-DEP', out[i], ''); out[i] = '';
    } else if (out[i] && !out[i - 1] && /^(?:This|These|Those|That|They|It|Both|Such|From there|Beyond that|هذا|هذه)\b/.test(t) && log) log('CHECK', `${parts[i - 1]} ## ${out[i]}`, '');
  }
  return out.filter(Boolean).join(' ');
}

const PAY_HEAD = /AED|salar|راتب|درهم|\bearn|monthly range/i;
function cleanTables(html) {
  return html.replace(/<table[^]*?<\/table>/g, (whole) => {
    // Comparison tables keep pay in a row of its own: that row goes.
    const table = whole.replace(/\s*<tr[^>]*>\s*<t[hd][^>]*>([^<]*)<\/t[hd]>((?:(?!<\/tr>)[^])*)<\/tr>/g, (r, first, rest) => (/salar|راتب|رواتب|monthly pay/i.test(first) && MONEY.test(rest) ? '' : r));
    const rows = table.match(/<tr[^]*?<\/tr>/g) || [];
    if (!rows.length) return table;
    const cells = (r) => r.match(/<t[hd][^>]*>[^]*?<\/t[hd]>/g) || [];
    const head = cells(rows[0]);
    let idx = head.map((c, i) => (PAY_HEAD.test(c.replace(/<[^>]+>/g, '')) && !/skill/i.test(c.replace(/<[^>]+>/g, '')) ? i : -1)).filter((i) => i >= 0);
    if (!idx.length) idx = [...new Set(rows.slice(1).flatMap((r) => cells(r).map((c, i) => (/class="salary"/.test(c) ? i : -1)).filter((i) => i >= 0)))];
    if (!idx.length) return table;
    return table.replace(/<tr[^]*?<\/tr>/g, (r) => { let i = -1; return r.replace(/\s*<t[hd][^>]*>[^]*?<\/t[hd]>/g, (c) => { i += 1; return idx.includes(i) ? '' : c; }); });
  });
}
const heads = (s) => s
  .replace(/Career (Paths?|Outcomes?|Opportunities|Progression) (?:and|&amp;|&) (?:Expected |Typical )?(?:Salary|Salaries|Salary Ranges?|Earnings)( Guide| Expectations| Ranges?| Outlook| Growth)?/gi, 'Career $1')
  .replace(/(?:Salary|Pay) (?:Structure|Ranges?|Guide|Table|Overview) (for|of|by) /gi, 'Job Roles $1 ')
  .replace(/المسار المهني والر(?:اتب|واتب)/g, 'المسار المهني')
  .replace(/هيكل رواتب/g, 'الأدوار الوظيفية لـ')
  .replace(/الأدوار الوظيفية لـ /g, 'الأدوار الوظيفية لدى ');

const NOTE = {
  en: 'Pay for these roles in the UAE depends on the employer, experience and projects. Check current job listings for specific ranges.',
  ar: 'تختلف رواتب هذه الوظائف في الإمارات حسب جهة العمل والخبرة والمشاريع؛ راجع إعلانات الوظائف الحالية لمعرفة النطاقات المحددة.',
};

function cleanHtml(html, loc, log, state = { noted: false }) {
  if (!html) return html;
  let h = cleanTables(html);
  h = h.replace(/<(h[1-6]|div class="table-title")([^>]*)>([^]*?)<\/(h[1-6]|div)>/g, (m, t, a, inner, e) => { const n = heads(inner); if (n === inner && log && VAGUE.test(inner)) log('HEAD?', inner.slice(0, 200), ''); return `<${t}${a}>${n}</${e}>`; });
  h = h.replace(/\s*<p class="salary-source">[^]*?<\/p>/g, () => { if (state.noted) return ''; state.noted = true; return `\n<p>${NOTE[loc]}</p>`; });
  h = h.replace(/<(p|li)((?:\s[^>]*)?)>([^]*?)<\/\1>/g, (m, t, a, inner) => {
    if (/<(?:ul|ol|p|table)\b/.test(inner)) return m;
    const c = cleanText(inner, log);
    if (c === inner) return m;
    return c.replace(/<[^>]+>/g, '').trim().length < 4 ? '' : `<${t}${a}>${c}</${t}>`;
  });
  // Text that sits outside p/li (old pages with bare text and <br>).
  h = h.replace(/(^|>)([^<>]{30,})(?=<|$)/g, (m, a, t) => (split(t).some(isPay) && !t.includes(NOTE[loc].slice(0, 40)) ? `${a}${t.match(/^\s*/)[0]}${cleanText(t.trim(), log)}${t.match(/\s*$/)[0]}` : m));
  return h;
}
module.exports = { cleanHtml, cleanText, isPay, heads, NOTE, MONEY, MONEY_AR };
