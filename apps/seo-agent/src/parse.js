const cheerio = require('cheerio');

const STOP = new Set(('a an the and or of to in on for with by at from is are was were be been this that these those it its as your you we our us their they them he she his her i me my not no but if then than so such can will would should could may might must do does did done has have had having into over under about above below more most other some any each all both few own same too very just also only out up down off again further once here there when where why how what which who whom whose while during before after between through per via vs etc get got use used using one two three new course courses training dubai uae').split(/\s+/));
const AR_STOP = new Set('في من على إلى عن مع هذا هذه ذلك التي الذي و أو ثم كما أن إن لا ما هو هي هم كل بعد قبل عند حتى قد كان يكون تم'.split(' '));

const LOCAL_TERMS = ['dubai', 'uae', 'united arab emirates', 'al barsha', 'barsha', 'emirates', 'abu dhabi', 'sharjah', 'دبي', 'الإمارات', 'الامارات'];
const EEAT_TERMS = {
  trainer: /\b(trainer|instructor|faculty|tutor|mentor)s?\b|مدرب|محاضر/i,
  experience: /\b\d{1,2}\+?\s*(years?|yrs)\b|سنوات|خبرة/i,
  certification: /\b(certified|certificate|certification|accredited|accreditation|khda|autodesk|microsoft|cisco|pmi|adobe|authori[sz]ed)\b|شهادة|معتمد/i,
  reviews: /\b(review|testimonial|rating|rated|students? say|google reviews?)\b|تقييم|آراء/i,
  // \b only after the words: a trailing \b after "+" or "%" never matched "130+ courses".
  stats: /\b\d[\d,.]*\s*(?:\+|%|(?:students|learners|graduates|hours|modules|professionals|courses|trainers)\b)|\d+\s*(ساعة|ساعات|طالب|متدرب|وحدة|%)/i,
  price: /\b(aed|dhs?|price|fee|fees|cost)\b|درهم|سعر|رسوم/i,
  duration: /\b\d+\s*(hours?|hrs|weeks?|days?|months?)\b|ساعة|ساعات|أسابيع/i,
  schedule: /\b(weekend|weekday|evening|morning|online|in-person|classroom|live|batch|schedule)\b|عطلة|مسائي|أونلاين/i,
  jobs: /\b(career|job|salary|hiring|employ|role|opportunit)|وظيف|وظائف|راتب|رواتب|مسار مهني|فرص عمل/i,
  contact: /(\+971|whatsapp|call us|contact us)|واتساب|اتصل/i,
};

const ANSWER_FILLER = /^(in (today[’']?s?|the (ever|rapid|fast|dynamic|competitive|digital|modern|current|constantly)[\w-]*|an era|an age|a world|the world of|the realm of|recent years)|as (we|businesses|technology|technologies|the world|web|industries|organizations|companies)\b|imagine\b|have you\b|ever wondered|picture this|let[’']?s\b|welcome\b|when it comes to)/i;
const ANSWER_VERBS = /\b(is|are|was|were|teach|teaches|cover|covers|help|helps|offer|provide|include|means|refers|represents|encompasses|includes|provides|offers|enables|allows|describes|defines|serves|remains|requires|powers|gives|lets|launched|announced|unveiled|introduced|stands)\b|هو|هي|تعلم|يغطي/i;

const arabicRatio = (s) => {
  const letters = s.replace(/[^\p{L}]/gu, '');
  if (!letters.length) return 0;
  return (letters.match(/[؀-ۿ]/g) || []).length / letters.length;
};
const norm = (s) => (s || '').replace(/\s+/g, ' ').trim();
// Arabic search normalisation: drop diacritics/tatweel, unify alef/yaa/taa-marbuta forms.
const normAr = (s) => (s || '').toLowerCase().replace(/[ً-ْـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
const tokens = (s) => (s.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []);

function extractMain($) {
  const clone = cheerio.load($.html());
  clone('script,style,noscript,svg,iframe,template,header,nav,footer,aside,form,[role="navigation"],[role="banner"],[role="contentinfo"],.elementor-location-header,.elementor-location-footer,#cookie,.cookie').remove();
  let main = clone('main').first();
  if (!main.length || norm(main.text()).length < 200) main = clone('article').first();
  if (!main.length || norm(main.text()).length < 200) main = clone('body');
  return { $m: clone, main };
}

function keywordInfo(keyword, { title, h1, meta, firstPara, h2s, text, slug }) {
  if (!keyword) return null;
  const kw = normAr(keyword);
  const core = tokens(kw).filter((t) => !['in', 'course', 'courses', 'training', 'dubai', 'في', 'دوره', 'دبي'].includes(t));
  // Common short forms count as the full name (a title may say 'Microsoft Project', the H1 'MS Project').
  const SAME = { ms: ['microsoft'], microsoft: ['ms'] };
  const has = (s) => {
    const l = normAr(s);
    return core.every((t) => l.includes(t) || (SAME[t] || []).some((x) => new RegExp('\\b' + x + '\\b').test(l)));
  };
  const lowText = normAr(text);
  const exactCount = lowText.split(kw).length - 1;
  const coreCount = core.length ? Math.min(...core.map((t) => lowText.split(t).length - 1)) : 0;
  return {
    keyword,
    inTitle: has(title),
    inH1: has(h1),
    inMeta: has(meta),
    inFirstPara: has(firstPara),
    inH2: h2s.some(has),
    inSlug: core.every((t) => (slug || '').toLowerCase().includes(t.replace(/\s+/g, '-'))),
    exactCount,
    coreCount,
    dubaiInTitle: /dubai|دبي/i.test(title || ''),
  };
}

/**
 * Analyse one HTML page. opts: { url, keyword, isCompetitor }
 */
function analyse(html, opts = {}) {
  const $ = cheerio.load(html);
  const url = opts.url || '';
  const u = (() => { try { return new URL(url); } catch { return null; } })();
  const origin = u ? u.origin : '';

  const title = norm($('head > title').first().text());
  const meta = norm($('meta[name="description"]').attr('content'));
  const canonical = $('link[rel="canonical"]').attr('href') || '';
  const robotsMeta = ($('meta[name="robots"]').attr('content') || '').toLowerCase();
  const lang = $('html').attr('lang') || '';
  const dir = $('html').attr('dir') || $('main').attr('dir') || '';
  const mainLang = ($('main').attr('lang') || '').toLowerCase();
  const hreflangs = $('link[rel="alternate"]').filter((_, el) => $(el).attr('hreflang') || $(el).attr('hrefLang')).map((_, el) => ({ lang: $(el).attr('hreflang') || $(el).attr('hrefLang'), href: $(el).attr('href') })).get();
  const ogTitle = $('meta[property="og:title"]').attr('content') || '';
  const ogImage = $('meta[property="og:image"]').attr('content') || '';
  const ogLocale = $('meta[property="og:locale"]').attr('content') || '';
  const twitterCard = $('meta[name="twitter:card"]').attr('content') || '';

  // JSON-LD
  const schemaTypes = new Set();
  let faqSchemaCount = 0;
  let hasRating = false;
  let schemaErrors = 0;
  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      const data = JSON.parse($(el).contents().text());
      const walk = (n) => {
        if (!n || typeof n !== 'object') return;
        if (Array.isArray(n)) return n.forEach(walk);
        const t = n['@type'];
        if (t) [].concat(t).forEach((x) => schemaTypes.add(x));
        if (t === 'FAQPage' && Array.isArray(n.mainEntity)) faqSchemaCount += n.mainEntity.length;
        if (n.aggregateRating) hasRating = true;
        Object.values(n).forEach(walk);
      };
      walk(data);
    } catch { schemaErrors += 1; }
  });

  const { $m, main } = extractMain($);

  // Headings outline (from the whole body so H1 in hero counts, but skip header/footer)
  const outline = [];
  $m('h1,h2,h3,h4,h5,h6').each((_, el) => {
    const level = Number(el.tagName.slice(1));
    const text = norm($m(el).text());
    if (text) outline.push({ level, text });
  });
  const h1s = outline.filter((h) => h.level === 1).map((h) => h.text);
  const h2s = outline.filter((h) => h.level === 2).map((h) => h.text);
  const h3s = outline.filter((h) => h.level === 3).map((h) => h.text);
  const skips = [];
  let prev = 0;
  for (const h of outline) {
    if (prev && h.level > prev + 1) skips.push(`H${prev}→H${h.level} "${h.text.slice(0, 50)}"`);
    prev = h.level;
  }
  if (outline.length && outline[0].level !== 1) skips.unshift(`First heading is H${outline[0].level}`);
  const headingCounts = {};
  outline.forEach((h) => { const k = h.text.toLowerCase(); headingCounts[k] = (headingCounts[k] || 0) + 1; });
  const dupHeadingsInPage = Object.entries(headingCounts).filter(([, c]) => c > 1).map(([t, c]) => `${t} (×${c})`);
  const questionHeadings = outline.filter((h) => /\?|؟|^(what|why|how|who|which|when|where|is|can|does|do|should|ما|لماذا|كيف|هل|من|متى|أين)\b/i.test(h.text)).length;
  const placeholderHeadings = outline.filter((h) => /^(h[1-6]\s*\d*\s*[:.\-–]|heading\s*\d|section\s*\d+\s*:|lorem ipsum)/i.test(h.text)).map((h) => h.text);
  const emptyOrGeneric = outline.filter((h) => /^(overview|introduction|details|more|read more|click here|learn more|faq|faqs)$/i.test(h.text)).map((h) => h.text);

  // Body text
  const text = norm(main.text());
  const words = tokens(text);
  const wordCount = words.length;
  const uniqueWords = new Set(words).size;
  // Plain unique/total falls as any page gets longer, so long, detailed pages were flagged as
  // "repetitive". MATTR (mean TTR over sliding 200-word windows) is independent of length.
  const W = 200;
  let mattr = uniqueWords / Math.max(wordCount, 1);
  if (wordCount > W) {
    const counts = new Map();
    let distinct = 0;
    let sum = 0;
    for (let i = 0; i < wordCount; i += 1) {
      const w = words[i];
      counts.set(w, (counts.get(w) || 0) + 1);
      if (counts.get(w) === 1) distinct += 1;
      if (i >= W) {
        const o = words[i - W];
        counts.set(o, counts.get(o) - 1);
        if (counts.get(o) === 0) distinct -= 1;
      }
      if (i >= W - 1) sum += distinct / W;
    }
    mattr = sum / (wordCount - W + 1);
  }
  const paragraphs = main.find('p').map((_, el) => norm($m(el).text())).get().filter((p) => p.length > 0);
  const longParas = paragraphs.filter((p) => tokens(p).length > 120).length;
  const firstPara = paragraphs.find((p) => tokens(p).length >= 12) || '';
  // Answer-first: the opening sentence states what the topic is. Filler openers ("In today's
  // fast-paced world…", "Imagine…") fail even when they contain "is"; direct statements built on
  // verbs other than is/are ("X represents…", "X encompasses…", "X announced…") now pass.
  const lead = (firstPara.split(/[.!?؟](?=\s|$)/)[0] || '').trim();
  const answerFirst = !ANSWER_FILLER.test(lead) && ANSWER_VERBS.test(lead) && tokens(firstPara).length <= 80;
  const sentences = text.split(/[.!?؟]+\s/).filter((s) => tokens(s).length > 2);
  const avgSentence = sentences.length ? Math.round(wordCount / sentences.length) : 0;
  const lists = main.find('ul,ol').filter((_, el) => $m(el).find('li').length >= 2).length;
  const listItems = main.find('li').length;
  const tables = main.find('table').length;
  // English "X is a/an/the ..." or Arabic "X هو/هي ..." definitions.
  const definitionLike = paragraphs.filter((p) => /^[^.]{3,60}\b(is|are) (a|an|the)\b/i.test(p) || /^[^.،]{3,80}\s(هو|هي)\s/.test(p)).length;
  const numbersInText = (text.match(/\b\d[\d,.]*\b/g) || []).length;
  const faqDetails = main.find('details,[itemtype*="Question"],.faq,[class*="accordion"]').length;

  // Images
  const imgs = main.find('img');
  const images = imgs.length;
  // Decorative images marked alt="" with aria-hidden/role=presentation are correct as they are.
  const decorative = (el) => $m(el).attr('alt') === '' && ($m(el).attr('aria-hidden') === 'true' || /presentation|none/.test($m(el).attr('role') || ''));
  const missingAlt = imgs.filter((_, el) => !decorative(el) && !norm($m(el).attr('alt'))).length;

  // Links (whole document, excluding header/nav/footer → in-content links)
  const internal = new Set();
  const external = new Set();
  const internalAnchors = [];
  let genericAnchors = 0;
  main.find('a[href]').each((_, el) => {
    const href = $m(el).attr('href');
    if (!href || href.startsWith('#') || /^(mailto|tel|javascript|whatsapp):/i.test(href)) return;
    let abs;
    try { abs = new URL(href, url); } catch { return; }
    abs.hash = '';
    const anchor = norm($m(el).text()) || norm($m(el).attr('aria-label'));
    if (/^(click here|read more|learn more|here|more|details|view)$/i.test(anchor)) genericAnchors += 1;
    if (abs.origin === origin) {
      const p = abs.pathname.replace(/\/$/, '') || '/';
      internal.add(p);
      internalAnchors.push({ to: p, anchor });
    } else if (/^https?:/.test(abs.protocol)) external.add(abs.hostname);
  });
  // All internal links in the full document (for the link graph incl. nav/related grids)
  const allInternal = new Set();
  $('a[href]').each((_, el) => {
    try {
      const abs = new URL($(el).attr('href'), url);
      if (abs.origin === origin) allInternal.add(abs.pathname.replace(/\/$/, '') || '/');
    } catch { /* ignore */ }
  });

  // Signals
  const lowText = text.toLowerCase();
  const localHits = LOCAL_TERMS.filter((t) => lowText.includes(t));
  const dubaiMentions = (lowText.match(/dubai|دبي/g) || []).length;
  const eeat = Object.fromEntries(Object.entries(EEAT_TERMS).map(([k, re]) => [k, re.test(text)]));
  const arRatio = arabicRatio(text);
  const titleAr = arabicRatio(title);

  // Top terms (for keyword gaps)
  const isAr = arRatio > 0.5;
  const terms = {};
  const stop = isAr ? AR_STOP : STOP;
  for (let i = 0; i < words.length; i += 1) {
    const w = words[i];
    if (w.length < 3 || stop.has(w) || /^\d+$/.test(w)) continue;
    terms[w] = (terms[w] || 0) + 1;
    const w2 = words[i + 1];
    if (w2 && w2.length >= 3 && !stop.has(w2) && !/^\d+$/.test(w2)) {
      const bi = `${w} ${w2}`;
      terms[bi] = (terms[bi] || 0) + 1;
    }
  }

  const slug = u ? u.pathname.split('/').filter(Boolean).pop() || '' : '';
  // 'In the first paragraph' means the first 100 words of body text (the fix advice says so): a short
  // tagline under the H1 should not hide a keyword stated in the very next sentence.
  let lead100 = '';
  for (const para of paragraphs) { if (tokens(lead100).length >= 100) break; lead100 += ' ' + para; }
  lead100 = tokens(lead100).slice(0, 100).join(' ');
  const kw = keywordInfo(opts.keyword, { title, h1: h1s[0] || '', meta, firstPara: lead100, h2s, text, slug });

  const page = {
    url, title, titleLen: title.length, meta, metaLen: meta.length, canonical, robotsMeta, lang, mainLang, dir, hreflangs,
    ogTitle: !!ogTitle, ogImage: !!ogImage, ogLocale, twitterCard: !!twitterCard,
    schemaTypes: [...schemaTypes], faqSchemaCount, hasRating, schemaErrors,
    outline, placeholderHeadings, h1s, h2Count: h2s.length, h3Count: h3s.length, h2s, h3s, skips, dupHeadingsInPage, questionHeadings, emptyOrGeneric,
    wordCount, uniqueWords, mattr, paragraphs: paragraphs.length, longParas, firstPara: firstPara.slice(0, 300), answerFirst, avgSentence,
    lists, listItems, tables, definitionLike, numbersInText, faqDetails,
    images, missingAlt,
    internalLinks: internal.size, internalAnchors, externalLinks: external.size, externalHosts: [...external], genericAnchors, allInternal: [...allInternal],
    localHits, dubaiMentions, eeat, arRatio, titleAr, terms, kw, text,
  };
  scorePage(page, opts);
  return page;
}

function scorePage(p, opts) {
  const issues = [];
  const add = (severity, area, msg, fix) => issues.push({ severity, area, msg, fix });
  const isArPage = /\/ar\//.test(p.url);

  // --- On-page basics
  if (!p.title) add('Critical', 'Title', 'Missing <title>', 'Add a unique title (50–60 chars) with the main keyword + "Dubai".');
  else if (p.titleLen > 65) add('Medium', 'Title', `Title too long (${p.titleLen} chars) — truncated in Google`, 'Shorten to ≤60 chars; keep keyword at the start.');
  else if (p.titleLen < 30) add('Medium', 'Title', `Title too short (${p.titleLen} chars)`, 'Expand to 50–60 chars with keyword, location and a benefit.');
  if (!p.meta) add('High', 'Meta', 'Missing meta description', 'Write a 140–160 char description with keyword, Dubai, a benefit and a CTA.');
  else if (p.metaLen > 170) add('Low', 'Meta', `Meta description long (${p.metaLen})`, 'Trim to 150–160 chars.');
  else if (p.metaLen < 90) add('Medium', 'Meta', `Meta description short (${p.metaLen})`, 'Expand to 140–160 chars.');
  if (/<\/?[a-z][^>]*>/i.test(p.meta)) add('High', 'Meta', 'Meta description contains raw HTML tags', 'Remove the HTML (e.g. "<h3>") from the meta description field in the admin.');
  if (!p.canonical) add('High', 'Canonical', 'No canonical tag', 'Add a self-referencing canonical.');
  if (/noindex/.test(p.robotsMeta)) add('Critical', 'Indexing', 'Page is noindex', 'Remove noindex if this page should rank.');

  // --- Headings
  if (p.h1s.length === 0) add('Critical', 'Headings', 'No H1', 'Add one H1 containing the main keyword.');
  if (p.h1s.length > 1) add('High', 'Headings', `${p.h1s.length} H1 tags`, 'Keep exactly one H1; turn the others into H2.');
  if (p.h2Count === 0 && p.wordCount > 300) add('High', 'Headings', 'No H2 sections', 'Break content into H2 sections (What is…, Who it is for, Curriculum, Duration & fees, Career outcomes, FAQs).');
  if (p.skips.length) add('Medium', 'Headings', `Heading level skips: ${p.skips.slice(0, 3).join('; ')}`, 'Keep a strict H1→H2→H3 hierarchy.');
  if (p.dupHeadingsInPage.length) add('Medium', 'Headings', `Duplicate headings on page: ${p.dupHeadingsInPage.slice(0, 3).join('; ')}`, 'Make each heading unique and descriptive.');
  if (p.placeholderHeadings.length) add('High', 'Headings', `${p.placeholderHeadings.length} heading(s) contain a placeholder label, e.g. "${p.placeholderHeadings[0].slice(0, 60)}"`, 'Remove the "H3 1:" style prefixes left over from the content brief — they look unedited to users and Google.');
  if (p.emptyOrGeneric.length) add('Low', 'Headings', `Generic headings: ${p.emptyOrGeneric.slice(0, 3).join(', ')}`, 'Use descriptive headings that include the topic (e.g. "AutoCAD Course FAQs").');

  // --- Content
  const isCourse = /\/courses\//.test(p.url);
  const thin = isCourse ? 900 : 600;
  const utilityPage = /\/(trainers|career|contact-us|thank-you|search|privacy-policy)(\/|$)/.test(p.url);
  // Listing hubs (course index, category hubs and their topic sub-hubs, post-section indexes) are mostly cards/links; judging
  // them against the 600-word article bar overstates the problem, so they get a 400-word bar.
  const listingHub = /^https?:\/\/[^/]+\/((courses|ar\/courses|engineering-courses|computer-and-it-training|blog|news|software|technology|computer_and_ai)|(engineering-courses|computer-and-it-training)\/[a-z0-9-]+-courses)\/?$/.test(p.url);
  if (listingHub) {
    if (p.wordCount < 250) add('High', 'Content', `Very thin hub/landing page (${p.wordCount} words)`, 'Add an intro (150–300 words) explaining the category, who it is for, and links to every course in it.');
    else if (p.wordCount < 400) add('Medium', 'Content', `Short hub page (${p.wordCount} words)`, 'Add a "how to choose" section and short answers to common questions (300–500 words of prose).');
  } else if (utilityPage) {
    if (p.wordCount < 200) add('Medium', 'Content', `Short page (${p.wordCount} words)`, 'Add helpful detail (trainer: experience, certifications, courses taught; career: responsibilities, requirements, salary; contact: directions, hours, map, FAQs).');
  } else if (p.wordCount < 300 && !isCourse && !/\/(blog|news|software|technology|computer_and_ai)\//.test(p.url)) add('High', 'Content', `Very thin hub/landing page (${p.wordCount} words)`, 'Add an intro (150–300 words) explaining the category, who it is for, and links to every course in it.');
  else if (p.wordCount < 300) add('Critical', 'Content', `Very thin content (${p.wordCount} words)`, `Expand to ${isCourse ? '1,500+' : '1,000+'} words of unique, useful content.`);
  else if (p.wordCount < thin) add('High', 'Content', `Thin content (${p.wordCount} words)`, `Competitor course pages average 1,500–2,500 words — expand to ${isCourse ? '1,500+' : '1,000+'}.`);
  if (p.mattr < 0.5 && p.wordCount > 500) add('Medium', 'Content', 'Repetitive wording (low lexical variety)', 'Rewrite repeated blocks; add specific examples, tools, projects.');
  if (p.lists === 0 && p.wordCount > 400) add('Medium', 'Structure', 'No bullet/numbered lists', 'Use lists for curriculum, outcomes, prerequisites — easier to scan and to quote by AI.');
  if (isCourse && p.tables === 0) add('Medium', 'Structure', 'No table (e.g. course details / schedule / fees)', 'Add a "Course at a glance" table: duration, mode, schedule, certificate, fee.');
  if (p.longParas > 2) add('Low', 'Readability', `${p.longParas} very long paragraphs (>120 words)`, 'Split into 2–4 sentence paragraphs.');
  if (!p.answerFirst && p.wordCount > 300) add('Medium', 'AI/GEO', 'Opening paragraph does not answer "what is this" directly', 'Start with a 40–60 word answer: "The X course in Dubai is a N-hour … that teaches …".');
  if (p.images > 0 && p.missingAlt > 0) add('Low', 'Images', `${p.missingAlt}/${p.images} images missing alt`, 'Add descriptive alt text.');
  if (p.internalLinks < 3 && p.wordCount > 300) add('Medium', 'Links', `Only ${p.internalLinks} in-content internal links`, 'Link to 3–8 related courses/blogs with descriptive anchors.');
  if (p.genericAnchors) add('Low', 'Links', `${p.genericAnchors} generic anchors ("read more", "click here")`, 'Use keyword-descriptive anchor text.');

  // --- Schema
  if (isCourse && !p.schemaTypes.includes('Course')) add('High', 'Schema', 'No Course schema', 'Add Course JSON-LD with provider, offers, hasCourseInstance.');
  if (!p.schemaTypes.includes('BreadcrumbList') && !/^https?:\/\/[^/]+\/?$/.test(p.url)) add('Low', 'Schema', 'No BreadcrumbList schema', 'Add breadcrumb JSON-LD.');
  if (p.schemaErrors) add('High', 'Schema', `${p.schemaErrors} JSON-LD block(s) fail to parse`, 'Fix the JSON syntax.');
  if (isCourse && !p.hasRating) add('Low', 'Schema', 'No aggregateRating in schema', 'Add genuine review ratings (from Google reviews) to Course/LocalBusiness schema.');

  // --- E-E-A-T / local
  if (isCourse) {
    if (!p.eeat.trainer) add('High', 'E-E-A-T', 'No trainer/instructor information', 'Add a trainer block: name, photo, years of experience, certifications.');
    if (!p.eeat.certification) add('Medium', 'E-E-A-T', 'No certification/accreditation mention', 'State the certificate issued and any KHDA/vendor accreditation.');
    if (!p.eeat.reviews) add('Medium', 'E-E-A-T', 'No reviews/testimonials on page', 'Embed 3–5 real student testimonials + Google rating.');
    if (!p.eeat.duration) add('Medium', 'Content', 'No course duration stated', 'State total hours, sessions and weeks.');
    if (!p.eeat.price) add('Medium', 'Content', 'No fee/price information', 'Add a fee or "from AED X" — competitors show prices and Google/AI answers quote them.');
    if (!p.eeat.schedule) add('Low', 'Content', 'No schedule/mode (weekday/weekend/online)', 'List batch timings and delivery modes.');
    if (!p.eeat.jobs) add('Low', 'Content', 'No career outcomes section', 'Add job roles and UAE salary ranges.');
  }
  if (p.dubaiMentions === 0 && !opts.isCompetitor) add(isCourse || /\/ar\//.test(p.url) ? 'High' : 'Low', 'Local', 'Page never mentions Dubai/UAE', 'Mention Dubai location, Al Barsha address and UAE relevance naturally.');

  // --- Keyword
  if (p.kw) {
    if (!p.kw.inTitle) add('High', 'Keyword', `Target keyword "${p.kw.keyword}" not in title`, 'Put the keyword at the start of the title.');
    if (!p.kw.inH1) add('High', 'Keyword', 'Target keyword not in H1', 'Use the keyword in the H1.');
    if (!p.kw.inFirstPara) add('Medium', 'Keyword', 'Keyword missing from the first paragraph', 'Mention it in the first 100 words.');
    if (!p.kw.inH2) add('Low', 'Keyword', 'Keyword not in any H2', 'Use it (or a variant) in at least one H2.');
    if (!p.kw.inMeta) add('Medium', 'Keyword', 'Keyword not in meta description', 'Include it naturally.');
  }

  // --- Arabic
  if (isArPage) {
    if (p.arRatio < 0.6) add('Critical', 'Arabic', `Only ${Math.round(p.arRatio * 100)}% of text is Arabic`, 'Translate the remaining English content (incl. curriculum/FAQ).');
    if (p.titleAr < 0.25) add('High', 'Arabic', 'Title is not in Arabic', 'Write an Arabic title with the Arabic search phrase (e.g. "دورة اوتوكاد في دبي").');
    if (!/^ar/i.test(p.lang)) add(p.mainLang === 'ar' ? 'Low' : 'Medium', 'Arabic', `<html lang> is "${p.lang}" (not ar)${p.mainLang === 'ar' ? ' — content is marked lang="ar"' : ''}`,'Set <html lang="ar" dir="rtl"> on Arabic pages so Google treats the whole document as Arabic.');
    if (!p.hreflangs.length) add('High', 'Arabic', 'No hreflang alternates', 'Add hreflang en/ar/x-default pairs.');
  }

  // --- AI readiness
  if (p.questionHeadings === 0 && p.wordCount > 400) add('Medium', 'AI/GEO', 'No question-style headings', 'Add H2/H3 questions that match how people ask Gemini/ChatGPT ("How long is the … course in Dubai?").');
  if (!p.eeat.stats && p.wordCount > 400) add('Low', 'AI/GEO', 'No concrete numbers/statistics', 'Add facts: hours, students trained, pass rate, salary ranges — AI answers cite specifics.');

  // ---- Scores 0–100
  const clamp = (n) => Math.max(0, Math.min(100, Math.round(n)));
  const content = clamp(
    Math.min(p.wordCount / (isCourse ? 1800 : 1200), 1) * 35
    + Math.min(p.h2Count / 6, 1) * 12 + Math.min(p.h3Count / 6, 1) * 5
    + (p.lists ? 8 : 0) + (p.tables ? 6 : 0) + Math.min(p.faqSchemaCount / 6, 1) * 8
    + (p.images ? 4 : 0) + Math.min(p.internalLinks / 6, 1) * 8
    + (p.answerFirst ? 6 : 0) + Math.min(p.uniqueWords / 600, 1) * 8,
  );
  const eeatScore = clamp(Object.values(p.eeat).filter(Boolean).length / Object.keys(p.eeat).length * 100);
  const onpage = clamp(100 - issues.filter((i) => ['Title', 'Meta', 'Canonical', 'Headings', 'Keyword', 'Indexing'].includes(i.area)).reduce((s, i) => s + ({ Critical: 30, High: 15, Medium: 8, Low: 3 }[i.severity]), 0));
  const ai = clamp(
    (p.answerFirst ? 20 : 0) + Math.min(p.questionHeadings / 5, 1) * 20 + (p.faqSchemaCount ? 15 : 0)
    + (p.lists ? 10 : 0) + (p.tables ? 10 : 0) + (p.eeat.stats ? 10 : 0) + (p.definitionLike ? 5 : 0)
    + (p.schemaTypes.length >= 3 ? 10 : p.schemaTypes.length ? 5 : 0),
  );
  const overall = clamp(content * 0.35 + onpage * 0.3 + eeatScore * 0.15 + ai * 0.2);
  p.scores = { overall, content, onpage, eeat: eeatScore, ai };
  p.issues = issues;
  return p;
}

module.exports = { analyse, tokens, arabicRatio, norm, normAr };
