/**
 * SEO content fixes, round 5: topic-specific wording for headings repeated across the site.
 *
 *   node scripts/seo-content-fixes-5.js --dry-run [--out=changes.json]   # show changes only
 *   node scripts/seo-content-fixes-5.js [--out=changes.json]             # apply
 *
 * The audit's "Duplicate Headings" sheet lists H2/H3 texts used on many pages ("Key Takeaways"
 * on 123 posts, "Related Courses at Orbit" on 80 course pages). A heading repeated across
 * pages says nothing about the page it is on, so each repeated heading gets the page's topic:
 * "Key Takeaways" → "What Are the Key Takeaways on Revit-to-Robot Workflow?".
 *
 * - "Repeated" is computed from the live data: a heading text found in 2+ posts (or 2+ courses).
 * - Topic: posts use the title before its colon (or the first meta keyword when that is a
 *   sentence); courses use the course name. Posts with no usable topic are left alone.
 * - Only the heading text changes; tags, attributes and the body are untouched. A rename is
 *   skipped when it would exceed 85 characters or duplicate another heading on the same page.
 */
require('dotenv').config();
const fs = require('fs');
const { prisma } = require('@orbit/db');
const { revalidateTag } = require('../src/lib/revalidate');

const DRY = process.argv.includes('--dry-run');
const OUT = (process.argv.find((a) => a.startsWith('--out=')) || '').slice(6);
const COURSE_FIELDS = ['heroDescription', 'mobileDescription', 'webDescription', 'fullDescription1', 'fullDescription2'];
const MAX_LEN = 85;

const HEADING_RE = /<h([23])([^>]*)>([\s\S]*?)<\/h\1>/gi;
const plainText = (s) => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/&#8217;|&rsquo;/g, '’')
  .replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').trim();
const keyOf = (s) => plainText(s).toLowerCase().replace(/[:.\s]+$/, '');
const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const ACRONYMS = /\b(vps|it|uae|bim|ai|cctv|seo|smm|cad|gis|mep|hvac|ui|ux|api|aws|sql|php|css|html|llm|plm|iso|ssh|crm|erp|pmp|ccna|ccnp|pv|3d|2d)\b/gi;
// Openers that make a title a slogan rather than a topic ("Master the Process", "Unlocking …").
const SLOGAN = /^(how|why|what|which|is|are|can|do|does|should|when|where|master|discover|unlock(ing)?|unravel(ing|ling)?|navigat(e|ing)|explor(e|ing)|unleash(ing)?|revolutionary|top|the ultimate|a complete|your|\d+)\b/i;

function cleanTopic(t) {
  return t
    .replace(/^(introducing|unlocking the power of|what is|the power of)\s+/i, '')
    .replace(/\s+(training\s+)?(courses?|training)(\s+in)?(\s+dubai)?$/i, '')
    .replace(/\s+(in|for)\s+(dubai|the\s+uae|uae)$/i, '')
    .replace(/\s+(dubai|uae)$/i, '')
    .replace(/\s+(compared|explained|guide|for beginners)$/i, '')
    .replace(/\s+(for|in|of|and|the)$/i, '')
    .trim();
}

// Posts whose title is a question or a slogan, so no topic can be read off it.
const TOPIC_OVERRIDES = {
  'how-to-write-better-ai-prompts-business-professionals': 'AI Prompt Writing',
  'how-to-become-a-quantity-surveyor-in-dubai-roadmap': 'Quantity Surveying Careers',
  'what-is-3ds-max-mainly-used-for-in-3d-visualization-separating-fact-from-fiction': '3ds Max',
  'why-engineering-efficiency-starts-here-how-is-autodesk-inventor-integrated-into-the-product-development-lifecycle': 'Autodesk Inventor',
  'what-problem-does-javascript-solve': 'JavaScript',
  'thriving-in-dubais-booming-autocad-job-market': 'AutoCAD Jobs',
  '2024-web-development-market': 'the Web Development Market',
  'elon-musk-plans-to-send-teslas-optimus-robot-to-mars-aboard-starship-by-2026': "Tesla's Optimus Mars Plan",
  'uae-qualifies-for-fifa-u-17-world-cup-2025-in-qatar-a-detailed-analysis': "the UAE's U-17 World Cup Qualification",
  'revolutionary-saliva-test-transforms-prostate-cancer-detection': 'the Saliva Prostate Cancer Test',
};

function postTopic(post) {
  if (TOPIC_OVERRIDES[post.slug]) return TOPIC_OVERRIDES[post.slug];
  const head = post.title.replace(/\s+/g, ' ').trim().split(/\s*[:|–—]\s*|\s+-\s+/)[0].trim();
  const words = head.split(' ').length;
  if (words <= 6 && !SLOGAN.test(head)) { const t = cleanTopic(head); if (t.split(' ').length >= 1 && t.length >= 3) return t; }
  let kws = [];
  try { kws = JSON.parse(post.metaKeywords || '[]'); } catch { kws = (post.metaKeywords || '').split(','); }
  const kw = String(kws[0] || '').trim();
  if (kw && kw.split(' ').length <= 5) {
    const t = cleanTopic(kw.replace(/\b\w/g, (c) => c.toUpperCase()).replace(ACRONYMS, (a) => a.toUpperCase()));
    if (t.length >= 3 && !SLOGAN.test(t)) return t;
  }
  return null;
}

const courseTopic = (c) => c.name.replace(/\s*\(.*?\)/g, '').replace(/\s+(training\s+)?(course|training)$/i, '').replace(/\s+/g, ' ').trim();

// Fixed rewrites for the commonest generic headings; anything else gets the topic attached.
const RULES = [
  [/^(frequently asked questions|faqs?|faq section)$/, (t) => `Frequently Asked Questions About ${t}`],
  [/^(what are the )?key takeaways\??$/, (t) => `What Are the Key Takeaways on ${t}?`],
  [/^(the bottom line|conclusion|final thoughts|in conclusion)$/, (t) => `What Is the Bottom Line on ${t}?`],
  [/^getting started(: a realistic learning path)?$/, (t) => `How Do You Get Started With ${t}?`],
  [/^looking forward$/, (t) => `What Comes Next for ${t}?`],
  [/^early adopters share their experience$/, (t) => `What Do Early Adopters Say About ${t}?`],
  [/^(related courses( at orbit)?|related courses and next steps|related cad courses at orbit)$/, (t) => `Courses Related to ${t}`],
  [/^sources$/, (t) => `Sources for ${t}`],
  [/^where to go from here$/, (t) => `Where to Go From Here With ${t}`],
  [/^common mistakes beginners make$/, (t) => `Common Mistakes Beginners Make With ${t}`],
  [/^step-by-step learning roadmap$/, (t) => `Step-by-Step Learning Roadmap for ${t}`],
  [/^career outlook in dubai \/ uae$/, (t) => `What Is the Career Outlook for ${t} in Dubai?`],
  [/^career opportunities in dubai$/, (t) => `${t} Career Opportunities in Dubai`],
  [/^what makes our training special:?$/, (t) => `What Makes Our ${t} Training Special?`],
  [/^why we[’']re the best$/, (t) => `Why Choose Orbit for ${t}?`],
  [/^join us today$/, (t) => `Join the ${t} Course Today`],
  [/^course highlights table$/, (t) => `${t} Course Highlights`],
  [/^(benefits after (the )?training( with us)?)$/, (t) => `Benefits After ${t} Training`],
  [/^why this course is good to join with us$/, (t) => `Why Join the ${t} Course at Orbit?`],
  [/^hands-on, project-based learning$/, (t) => `Hands-On, Project-Based ${t} Learning`],
  [/^project-based training$/, (t) => `Project-Based ${t} Training`],
  [/^modern facilities in dubai$/, (t) => `Where Is the ${t} Course Taught in Dubai?`],
];

function rename(original, topic) {
  const k = original.toLowerCase().replace(/[:.\s]+$/, '');
  const topicWords = topic.toLowerCase().split(/\s+/).filter((w) => w.length > 3);
  if (topicWords.length && topicWords.every((w) => k.includes(w))) return null; // already specific
  // A comparison topic ("DIALux vs Relux") only fits the noun-style rewrites (FAQ, key takeaways,
  // bottom line, related courses, sources); other headings get "Topic: Heading" below.
  const isVs = /\bvs\.?\b/i.test(topic);
  const NOUN_RULES = new Set([0, 1, 2, 6, 7]);
  for (const [i, [re, fn]] of RULES.entries()) if (re.test(k) && (!isVs || NOUN_RULES.has(i))) return fn(topic);
  if (/[?:]/.test(original)) return null; // a question or a "label: detail" heading reads badly with more attached
  const base = original.replace(/[:.\s]+$/, '');
  // "ArchiCAD 2026 Performance Optimization"; longer headings, comparisons and ones opening
  // with an article read better as "Topic: Heading".
  const prefixable = base.split(' ').length <= 4 && !/\bvs\.?\b/i.test(topic) && !/^(a|an|the)\s/i.test(base);
  return prefixable ? `${topic} ${base}` : `${topic}: ${base}`;
}

function repeatedKeys(records, htmlOf) {
  const count = {};
  for (const r of records) {
    const seen = new Set();
    for (const m of htmlOf(r).matchAll(HEADING_RE)) { const k = keyOf(m[3]); if (k && !seen.has(k)) { seen.add(k); count[k] = (count[k] || 0) + 1; } }
  }
  return new Set(Object.entries(count).filter(([, c]) => c >= 2).map(([k]) => k));
}

// Rewrites repeated headings in one HTML string; `taken` holds the page's heading keys.
function rewrite(html, repeated, topic, taken, log) {
  return (html || '').replace(HEADING_RE, (m, level, attrs, inner) => {
    const k = keyOf(inner);
    if (!repeated.has(k)) return m;
    const text = plainText(inner);
    const next = rename(text, topic);
    if (!next || next.length > MAX_LEN || taken.has(next.toLowerCase())) return m;
    taken.add(next.toLowerCase());
    log.push({ from: text, to: next });
    return `<h${level}${attrs}>${escapeHtml(next)}</h${level}>`;
  });
}

async function main() {
  const changes = [];
  const ops = [];

  const posts = await prisma.blogPost.findMany({ where: { isPublished: true }, select: { id: true, slug: true, title: true, metaKeywords: true, bodyHtml: true } });
  const postRepeated = repeatedKeys(posts, (p) => p.bodyHtml || '');
  let skippedNoTopic = 0;
  for (const p of posts) {
    const topic = postTopic(p);
    const has = [...(p.bodyHtml || '').matchAll(HEADING_RE)].some((m) => postRepeated.has(keyOf(m[3])));
    if (!has) continue;
    if (!topic) { skippedNoTopic += 1; continue; }
    const taken = new Set([...(p.bodyHtml || '').matchAll(HEADING_RE)].map((m) => plainText(m[3]).toLowerCase()));
    const log = [];
    const bodyHtml = rewrite(p.bodyHtml, postRepeated, topic, taken, log);
    if (log.length) {
      changes.push({ type: 'post', slug: p.slug, topic, headings: log });
      ops.push(prisma.blogPost.update({ where: { id: p.id }, data: { bodyHtml } }));
    }
  }

  const courseSelect = Object.fromEntries([['id', true], ['slug', true], ['name', true], ...COURSE_FIELDS.map((f) => [f, true])]);
  const courses = prisma.course ? await prisma.course.findMany({ where: { isPublished: true }, select: courseSelect }) : [];
  const courseHtml = (c) => COURSE_FIELDS.map((f) => c[f] || '').join('\n');
  const courseRepeated = repeatedKeys(courses, courseHtml);
  for (const c of courses) {
    const topic = courseTopic(c);
    const taken = new Set([...courseHtml(c).matchAll(HEADING_RE)].map((m) => plainText(m[3]).toLowerCase()));
    const log = [];
    const data = {};
    for (const f of COURSE_FIELDS) {
      if (!c[f]) continue;
      const next = rewrite(c[f], courseRepeated, topic, taken, log);
      if (next !== c[f]) data[f] = next;
    }
    if (Object.keys(data).length) {
      changes.push({ type: 'course', slug: c.slug, topic, headings: log });
      ops.push(prisma.course.update({ where: { id: c.id }, data }));
    }
  }

  // Arabic course translations: three section headings shared by all 53 pages. "What will you
  // learn in {course}?" is already the template's curriculum heading, so that one is reworded.
  const AR_RULES = [
    [/^لمن هذه الدورة؟?$/, (n) => `لمن تناسب ${n}؟`],
    [/^لماذا مركز أوربت للتدريب؟?$/, (n) => `لماذا تدرس ${n.replace(/\s+في دبي$/, '')} في مركز أوربت بدبي؟`],
    [/^ماذا ستتعلم في هذه الدورة؟?$/, (n) => `ما المهارات التي تكتسبها في ${n}؟`],
  ];
  const translations = prisma.courseTranslation
    ? await prisma.courseTranslation.findMany({ where: { locale: 'ar' }, select: Object.fromEntries([['id', true], ['name', true], ['courseId', true], ...COURSE_FIELDS.map((f) => [f, true])]) })
    : [];
  for (const t of translations) {
    const log = [];
    const data = {};
    for (const f of COURSE_FIELDS) {
      if (!t[f]) continue;
      const next = t[f].replace(HEADING_RE, (m, level, attrs, inner) => {
        const text = plainText(inner);
        const rule = AR_RULES.find(([re]) => re.test(text));
        if (!rule) return m;
        const to = rule[1](t.name.trim());
        log.push({ from: text, to });
        return `<h${level}${attrs}>${escapeHtml(to)}</h${level}>`;
      });
      if (next !== t[f]) data[f] = next;
    }
    if (Object.keys(data).length) {
      changes.push({ type: 'course-ar', slug: t.name, topic: t.name, headings: log });
      ops.push(prisma.courseTranslation.update({ where: { id: t.id }, data }));
    }
  }

  const headingCount = changes.reduce((s, c) => s + c.headings.length, 0);
  console.log(`repeated heading texts: posts ${postRepeated.size}, courses ${courseRepeated.size}`);
  console.log(`${changes.length} records, ${headingCount} headings renamed; ${skippedNoTopic} posts skipped (no clear topic)`);
  if (OUT) fs.writeFileSync(OUT, JSON.stringify({ applied: !DRY, headingCount, skippedNoTopic, changes }, null, 2));
  if (DRY) { console.log('DRY RUN'); return { changes }; }
  for (let i = 0; i < ops.length; i += 50) await prisma.$transaction(ops.slice(i, i + 50));
  console.log('Applied; revalidated courses:', await revalidateTag('courses'), 'blog-posts:', await revalidateTag('blog-posts'));
  return { changes };
}

module.exports = { main, postTopic, rename };
if (require.main === module) main().catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => prisma.$disconnect());
