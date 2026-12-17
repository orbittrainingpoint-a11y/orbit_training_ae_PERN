/* One short heading per topic. Sections that repeat a topic are merged under its first heading;
 * identical sentences are kept once, everything else is kept. */
const strip = (h) => (h || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/&rsquo;|&#8217;/g, '’').replace(/\s+/g, ' ').trim();

// First match wins.
const EN = [
  ['drop', /^keywords focus/i],
  ['other', /^what is included$/i],
  ['orbit', /^what makes orbit/i],
  ['guide', /complete guide/i],
  ['related', /\brelated\b.*\bcourses?\b|courses related|continue your .* path/i],
  ['compare', /comparison|\bvs\b.*(alternatives|mep$)|choosing the right|which revit course/i],
  ['projects', /^example projects?\b(?! \d)|project-based training: what/i],
  ['who', /^who (should|is|can)\b/i],
  ['who', /prerequisite/i],
  ['challenges', /\b(mistakes?|challenges|pitfalls|failures|problems)\b/i],
  ['learn', /what (will )?you([’']ll| will| gain) ?(learn|from)?|\bcovers\b|we will cover|module|curriculum|course content|topics|skills covered|covered in this course/i],
  ['orbit', /getting started|^join (the|our)|unlock your future|how to enroll in a|advantages?\b|special|highlights|stands out with|benefits|unique|what sets|our commitment|training methodology|key features|professional development features|practical training content|facilities|professional standards|project-based|project based/i],
  ['careers', /career|job roles|growing your|grow with/i],
  ['orbit', /why (choose|join|orbit|train)|right choice|taught in dubai/i],
  ['careers', /certification and why|certification: what to look|certificate & course|certification options/i],
  ['corporate', /corporate/i],
  ['market', /in (high )?demand|skills matter|importance (in|of)|skills help|^why (learn|odoo|.* skills)/i],
  ['used', /used for/i],
  ['market', /important in the UAE|crucial in the UAE|important$/i],
  ['how', /^how does .* work/i],
  ['what', /^what (is|are)\b/i],
];
const AR = [
  ['guide', /الدليل الكامل/],
  ['related', /دورات .*(مرتبطة|صلة)/],
  ['compare', /مقارنة/],
  ['projects', /مشاريع/],
  ['who', /^لمن/],
  ['challenges', /تحديات|أخطاء|أعطال|مشكلات/],
  ['careers', /المسار|مسار|مسير|فرص|شهادة.*(تبحث|تستحق)/],
  ['orbit', /لماذا تدرس|مركز أوربت .*الخيار|كيف تبدأ|في مركز أوربت/],
  ['learn', /ماذا ستتعلم|ما المهارات|منهج|الوحدات/],
  ['market', /^لماذا|كيف تخدم|الأهمية|^أهمية/],
  ['used', /فيمَ|استخدامات/],
  ['how', /^كيف (يعمل|تعمل)/],
  ['what', /^ما (هو|هي)/],
];
const ORDER = ['what', 'used', 'learn', 'projects', 'who', 'other', 'market', 'compare', 'careers', 'challenges', 'corporate', 'orbit', 'related'];
const LABEL = {
  en: {
    what: (n) => `What Is ${n}?`, used: () => 'What It Is Used For', learn: () => 'Course Content in Detail',
    projects: () => 'Projects You Will Build', who: (n) => `Who This ${n} Training Is For`, market: () => 'Where It Is Used in the UAE',
    compare: () => 'How It Compares', careers: () => 'Career Paths', challenges: () => 'Common Mistakes You Will Avoid',
    corporate: () => 'Training for Companies', orbit: () => 'Why Train at Orbit',
  },
  ar: {
    used: () => 'مجالات الاستخدام', learn: () => 'محتوى الدورة بالتفصيل', projects: () => 'المشاريع التي ستنفذها', who: () => 'لمن هذه الدورة؟',
    market: () => 'الأهمية في سوق العمل بالإمارات', compare: () => 'المقارنة مع البدائل', careers: () => 'المسارات المهنية',
    challenges: () => 'الأخطاء الشائعة التي ستتجنبها', orbit: () => 'لماذا تتدرب في أوربت؟', what: (n) => `ما هي ${n}؟`,
  },
};
// Headings with a subject of their own stay, in a shorter form.
const SHORT = [
  [/^.*aligned with ISO 19650.*$/i, 'ISO 19650 and UAE Municipality Standards'],
  [/^AutoCAD Drawing Standards:.*$/, 'Dubai and Abu Dhabi Drawing Standards'],
  [/^Example Project (\d): (.*?) \(Training Exercise\)$/, 'Example Project $1: $2'],
  [/^How This Course Prepares You for DEWA-Compliant.*$/, 'Preparing for DEWA-Compliant Installation'],
  [/^How This Course Prepares You for (?:Higher-Paying )?(.*)$/, 'Preparing for $1'],
  [/^Revit .*What's the Difference.*$/i, 'Course or Training: What Is the Difference?'],
  [/^(CCNA) 200-301 vs the Retired.*$/, '$1 200-301 and the Retired Exams'],
  [/^Creo Parametric Certification and.*$/, 'Certification and AI-Assisted Design Tools'],
  [/^Maintaining Your (\w+) Certification.*$/, 'Maintaining Your $1 Certification'],
  [/^كيف تُعدّك هذه الدورة لوظائف ELV.*$/, 'الاستعداد لوظائف ELV والامتثال'],
  [/^(?:دورة ريفيت .*|الدورة )متوافقة? مع ISO.*$|^(?:دورة ريفيت .*|الدورة )المتوافقة مع ISO.*$/, 'معيار ISO 19650 واشتراطات البلديات'],
  [/^برامج إدارة الفيديو.*$/, 'إدارة الفيديو ووثائق العملاء'],
  [/^.*(Course) vs .*(Training): What's the Difference.*$/i, 'Course or Training: What Is the Difference?'],
  [/^Quantity Surveying Standards This Course Is Built On: /, 'Standards Covered: '],
  [/^.*Why the (Spotlight Module) Is a Genuine Differentiator.*$/, 'Why the $1 Matters'],
  [/^Reinforcement Detailing — .*$/, 'Reinforcement Detailing in Allplan'],
  [/^How Digital Takeoff and BIM.*$/, 'How Digital Takeoff and BIM Change the Work'],
  [/^UAE Energy Strategy 2050.*$/, 'UAE Solar Rules and Safety Codes'],
  [/^Software Compatibility, Material Standards.*$/, 'Software, Materials and Quality Control'],
  [/^How This Software, Materials.*$/, 'Preparing for Professional Roles'],
  [/^Video Management Software, Client.*$/, 'Video Management and Client Documentation'],
  [/^Open-Source vs Commercial LLMs.*$/, 'Open-Source or Commercial LLMs?'],
  [/^Networking Fundamentals Covered.*$/i, 'Networking Fundamentals'],
  [/^(?:CCNA 200-301|ENCOR 350-401) Exam Blueprint.*$/, 'Exam Blueprint by Domain'],
  [/^Recommended Study Timeline.*$/, 'Study Timeline'],
  [/^(?:CCNA 200-301|ENCOR 350-401) Exam Cost.*$/, 'Exam Cost'],
  [/^(?:CCNA 200-301 Exam Preparation|CCNP ENCOR 350-401): What's Included.*$/, 'What Is Included'],
  [/^How to Register for.*$/, 'How to Register for the Exam'],
  [/^How This Course Structures Your.*$/, 'Practice Testing and Labs'],
  [/^ENCOR 350-401 and Your CCNP Concentration.*$/, 'Choosing Your Concentration Exam'],
  [/^المعايير التي تُبنى عليها هذه الدورة: |^معايير حساب الكميات التي بُنيت عليها هذه الدورة: /, 'المعايير المعتمدة: '],
  [/^تدريب .* المتوافق مع .*$/, 'معيار ISO 19650 واشتراطات البلديات'],
  [/^معايير الرسم بالأوتوكاد.*$/, 'معايير الرسم لبلديتي دبي وأبوظبي'],
];
// Our own labels come first, so a second run finds the same topics.
const OWN = { en: { 'Career Paths': 'careers' }, ar: {} };
for (const loc of ['en', 'ar']) for (const [k, fn] of Object.entries(LABEL[loc])) if (!['what', 'who'].includes(k) || (loc === 'ar' && k === 'who')) OWN[loc][fn('')] = k;
const keyOf = (t, loc) => OWN[loc][t] || (loc === 'ar' ? AR : EN).find(([, r]) => r.test(t))?.[0] || 'other';

// A repeated paragraph or list item is kept the first time only.
function dedupe(html, seen) {
  return html.replace(/<(p|li)\b[^>]*>([^]*?)<\/\1>\s*/g, (m, tag, inner) => {
    const k = strip(inner).toLowerCase(); if (k.length < 40) return m;
    if (seen.has(k)) return ''; seen.add(k); return m;
  }).replace(/<(ul|ol)\b[^>]*>\s*<\/\1>\s*/g, '');
}

const PAY = /<p[^>]*>(?:(?!<\/p>)[^])*?Pay for these roles in the UAE(?:(?!<\/p>)[^])*<\/p>/;

function restructure(html, loc, name) {
  if (!html || !/<h[1-6]\b/i.test(html)) return html;
  // Headings opened and never closed ("…requirements.<h2>") are dropped first.
  const rest = html.replace(/<h[1-6]\b[^>]*>(?=\s*(?:<h[1-6]\b|$))/gi, '').split(/(?=<h[1-6]\b)/i);
  const groups = []; const by = {}; let tail = ''; let lead = ''; let pay = '';
  for (const s of rest) {
    const m = s.match(/^<h([1-6])[^>]*>([^]*?)<\/h\1>/i);
    if (!m) { lead += s; continue; }
    const title = strip(m[2]); const body = s.slice(m[0].length).trim(); const key = keyOf(title, loc);
    if (key === 'drop') continue;
    if (key === 'guide') { if (strip(body)) lead += `\n${body}`; continue; }
    // The pay note belongs with the careers text, not after the course links.
    if (key === 'related') { tail += `\n${body.replace(PAY, (x) => { pay = x.trim(); return ''; })}`; continue; }
    const k = key === 'how' ? 'what' : key;
    if (k === 'other') {
      const short = SHORT.reduce((t, [r, v]) => t.replace(r, v), title);
      const same = groups.find((g) => g.k === 'other' && g.short === short);
      if (same) same.bodies.push(body); else groups.push({ k, short, titles: [[key, title]], bodies: [body] });
      continue;
    }
    if (by[k]) { by[k].bodies.push(body); by[k].titles.push([key, title]); continue; }
    const g = { k, titles: [[key, title]], bodies: [body] };
    by[k] = g; groups.push(g);
  }
  if (pay && by.careers) by.careers.bodies.push(pay);
  const rank = (g) => { const i = ORDER.indexOf(g.k); return i < 0 ? ORDER.indexOf('other') : i; };
  const sorted = groups.map((g, i) => [g, i]).sort((x, y) => rank(x[0]) - rank(y[0]) || x[1] - y[1]).map(([g]) => g);
  const seen = new Set(); const out = [dedupe(lead, seen).trim()];
  for (const g of sorted) {
    const body = dedupe(g.bodies.join('\n'), seen); if (!strip(body)) continue;
    let h;
    if (g.k === 'other') h = g.short;
    else if (g.k === 'what') {
      h = g.titles.map(([, t]) => t).find((t) => (loc === 'ar' ? /^ما (هو|هي)/ : /^What (Is|Are) /).test(t) && t.length <= 45)
        || (loc === 'ar' ? g.titles[0][1] : LABEL.en.what(name));
      h = h.replace(/\s+\?/, '?');
    } else h = LABEL[loc][g.k](name);
    out.push(`<h3>${h.replace(/&(?!\w+;)/g, '&amp;')}</h3>\n${body.trim()}`);
  }
  if (strip(tail)) out.push(dedupe(tail, seen).trim());
  return out.filter((x) => x.trim()).join('\n\n');
}
module.exports = { restructure, keyOf, strip };
