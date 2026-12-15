import Image from 'next/image';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { getBlogPost, getBlogPosts, getCourses, getTrainers } from './api';
import { courseWithWord, categoryHref } from './courseDisplay';
import { buildJsonLd, breadcrumbSchema, articleSchema, faqSchema, pageOpenGraph } from './seo';
import JsonLd from '../components/JsonLd';
import OrbitFacts from '../components/OrbitFacts';
import TrackedLink from '../components/TrackedLink';
import { getBusinessInfo, whatsappHref } from './business';
import { relatedPosts } from './relatedPosts';
import { isOffTopicSection, NOINDEX } from './offTopic';
import { decodeEntities, toPlainText } from './safeHtml';

/**
 * One blog-post template for the main blog (/blog/<slug>) and the old WordPress news
 * sections (/software/<slug>, /computer_and_ai/<slug>, /news/<slug>, /technology/<slug>),
 * which keep their original URLs. `section` is null for the main blog.
 */
export const SECTION_LABELS = {
  software: 'Software News',
  computer_and_ai: 'Computer & AI',
  news: 'News',
  technology: 'Technology',
};

export const postPath = (post) => (post.section ? `/${post.section}/${post.slug}` : `/blog/${post.slug}`);

function readTime(html) {
  const words = (html || '').replace(/<[^>]+>/g, ' ').trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

// Meta description: the stored one when it is a usable length; otherwise the excerpt or the
// first paragraph of the body, trimmed to ~155 characters at a word boundary.
function metaDescription(post) {
  const stored = (post.metaDescription || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  if (stored.length >= 110) return stored;
  const source = [stored, post.excerpt, (post.bodyHtml || '').match(/<p[^>]*>([\s\S]*?)<\/p>/i)?.[1]]
    .map((s) => (s || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim())
    .find((s) => s.length >= 110) || stored || post.excerpt || '';
  if (source.length <= 158) return source || undefined;
  return `${source.slice(0, 155).replace(/\s+\S*$/, '')}…`;
}

// Very short stored titles get the brand appended so the SERP title is descriptive.
// Every title carries the brand when it still fits a 60-character SERP title.
function metaTitle(post) {
  const t = decodeEntities(post.metaTitle || post.title).trim();
  if (/orbit/i.test(t)) return t;
  if (t.length + 23 <= 60) return `${t} | Orbit Training Center`;
  if (t.length + 17 <= 60) return `${t} | Orbit Training`;
  return t;
}

// ---- Related courses: picked by what the article is actually about -----------------------
const GENERIC = /\b(course|courses|training|development|program|programme|diploma)\b/gi;
const ALIASES = {
  'chat-gpt-course-in-dubai': ['chatgpt', 'chat gpt'],
  'search-engine-optimization-training': ['seo', 'search engine optimization'],
  'ai-llm-course-in-dubai': ['llm', 'llms', 'large language model'],
  'ai-prompt-engineering-course': ['prompt engineering', 'prompts'],
  'essential-networking-course': ['networking'],
  'react-js-course-in-dubai': ['react'],
  'node-js-course-in-dubai': ['node.js', 'nodejs'],
  'vue-js-course-in-dubai': ['vue.js', 'vuejs', 'vue js'],
  'c-course': ['c++'],
  'esri-arcgis-course': ['arcgis', 'gis'],
  'revit-infrastructure-course-in-dubai-2': ['bim infrastructure', 'infrastructure bim'],
  'html-web-development-course': ['frontend', 'front-end', 'html'],
  'website-development-course': ['web development', 'website development'],
  'mern-stack-course-in-dubai': ['mern'],
  'microsoft-office-advance-course': ['microsoft office', 'ms office'],
  'social-media-optimization-course': ['smo'],
  'vray-training-course-in-dubai': ['v-ray', 'vray'],
  'solar-professional-course': ['solar energy', 'solar panel', 'photovoltaic'],
  'solar-technician-training-course': ['solar technician', 'solar installation', 'solar panel installation'],
  'cctv-training-in-dubai': ['cctv'],
  'quantity-surveying-course': ['quantity surveyor', 'quantity surveying'],
  'quantity-estimation-course': ['quantity takeoff', 'estimating', 'estimation'],
  'revit-bim-training-course': ['bim'],
  'staad-pro-course': ['staad'],
  'autodesk-vehicle-tracking-course-in-dubai': ['vehicle tracking', 'swept path'],
  'bim-standards-iso-19650-course-in-dubai': ['iso 19650'],
  'bim-360-construction-cloud-course-in-dubai': ['bim 360', 'construction cloud'],
};
// Courses to fall back on when an article names no tool we teach, per section.
const FALLBACK = {
  technology: ['python-course-in-dubai', 'data-analytics-training-course', 'ai-prompt-engineering-course'],
  computer_and_ai: ['ai-llm-course-in-dubai', 'chat-gpt-course-in-dubai', 'python-course-in-dubai'],
  news: ['digital-marketing-course', 'data-analytics-training-course', 'ai-marketing-course-in-dubai'],
  software: ['autocad-training-course-in-dubai-4', 'revit-bim-training-course', 'microsoft-office-advance-course'],
  blog: ['autocad-training-course-in-dubai-4', 'python-course-in-dubai', 'digital-marketing-course'],
};
const BRAND_WORDS = new Set(['autodesk', 'adobe', 'microsoft', 'bentley', 'professional', 'social', 'digital', 'advanced', 'interior', 'structural', 'website', 'python', 'revit', 'autocad', 'oracle', 'solar', 'safe', 'swift']);
// Names where dropping "Development"/"Course" would leave an everyday word ("game").
const CORE_OVERRIDE = {
  'game-development-course-in-dubai': 'Game Development',
  'website-development-course': 'Website Development',
  'interior-design-certified-diploma-course-dubai': 'Interior Design Diploma',
};
// The product name people actually write: "Maya", not "Autodesk Maya"; Microsoft keeps its
// prefix because "Office" or "Project" alone are everyday words.
const coreName = (c) => CORE_OVERRIDE[c.slug] || c.name.replace(/\(.*?\)/g, '').replace(GENERIC, '')
  .replace(/^(autodesk|adobe|bentley|esri)\s+/i, '').replace(/\s+/g, ' ').trim();
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const plain = (html) => (html || '').replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').toLowerCase();

function pickRelatedCourses(post, courses, n = 3) {
  const title = ` ${post.title.toLowerCase()} `;
  const body = ` ${plain(post.bodyHtml)} `;
  const scored = [];
  for (const c of courses) {
    if (c.slug === 'revit-courses') continue;
    const core = coreName(c).toLowerCase();
    // Full name and aliases weigh by word count ("revit mep" beats a bare "revit"); a distinctive
    // first word ("cctv", "staad") counts for less, so a partial mention still registers.
    const terms = [core, ...(ALIASES[c.slug] || [])].filter((t) => t.length >= 2).map((t) => ({ t, w: t.split(' ').length }));
    const first = core.split(' ')[0];
    const firstRaw = c.name.trim().split(/\s+/)[0];
    // Only product-style first words (CCTV, ETABS, SolidWorks), never everyday ones (After, Cost, Data).
    if (core.includes(' ') && first.length >= 4 && /[A-Z].*[A-Z]|\d/.test(firstRaw) && !BRAND_WORDS.has(first)) terms.push({ t: first, w: 0.5 });
    let score = 0;
    for (const { t, w } of terms) {
      const re = new RegExp(`(^|[^a-z0-9+])${escapeRe(t)}(?![a-z0-9+])`, 'g');
      if (re.test(title)) score += 10 * w;
      score += Math.min((body.match(re) || []).length, 6) * w;
    }
    if (score > 0) scored.push({ c, score });
  }
  scored.sort((a, b) => b.score - a.score);
  const picked = scored.filter((s) => s.score >= 2).slice(0, n).map((s) => s.c);
  const matched = picked.length;
  if (matched) {
    // Top up only with courses from the best match's category that the article mentions at all;
    // two relevant courses are better than a third unrelated one.
    const cat = picked[0].category?.slug;
    for (const s of scored) {
      if (picked.length >= n) break;
      if (!picked.includes(s.c) && cat && s.c.category?.slug === cat) picked.push(s.c);
    }
    return { picked, matched };
  }
  for (const slug of FALLBACK[post.section || 'blog'] || FALLBACK.blog) {
    if (picked.length >= n) break;
    const c = courses.find((x) => x.slug === slug);
    if (c && !picked.includes(c)) picked.push(c);
  }
  return { picked, matched };
}

const courseHours = (c) => (/hour/i.test(c.hours || '') ? (c.hours.match(/\d+/) || [])[0] : null);

// Imported WordPress bodies carry stray page-level tags (`</article></main>`, `</body></html>`):
// inside the template they close <main> early and push the rest of the page out of the main
// content. Body HTML is article content, so those wrappers are always dropped.
const stripPageTags = (html) => (html || '').replace(/<\/?(html|head|body|main|article|header|footer|aside|nav|form)\b[^>]*>/gi, '');

// The template's H1 is the post title, so a body H1 that repeats it is dropped and any other
// body H1 becomes an H2 — one H1 per page.
const headingKey = (s) => s.replace(/<[^>]+>/g, '').replace(/&[a-z#0-9]+;/gi, ' ').replace(/[^a-z0-9]+/gi, ' ').trim().toLowerCase();
function demoteBodyH1(html, title) {
  const titleKey = headingKey(title || '');
  return html.replace(/<h1([^>]*)>([\s\S]*?)<\/h1>/gi, (m, attrs, inner) => (headingKey(inner) === titleKey ? '' : `<h2${attrs}>${inner}</h2>`));
}

// Short Q&A about the best-matched course, from its stored data only (hours, certificate);
// shown on the page and mirrored in FAQPage markup.
function courseQuickAnswers(c, biz) {
  if (!c) return [];
  const name = courseWithWord(c.name);
  const h = courseHours(c);
  const qa = [];
  if (h) qa.push({ question: `How long is the ${name} at Orbit Training Center?`, answer: `The ${name} runs for ${h} hours of hands-on, instructor-led training, in weekday, weekend or live-online batches.` });
  qa.push({ question: `Where can I take the ${name} in Dubai?`, answer: `At Orbit Training Center, ${biz.street}, ${biz.locality}, Dubai, or live online from anywhere in the UAE.` });
  if (c.certificateType) qa.push({ question: `Do you get a certificate after the ${name}?`, answer: `Yes. Students who complete the course receive a ${c.certificateType}.` });
  qa.push({ question: 'How do I book a free demo class?', answer: `Call or WhatsApp ${biz.phoneDisplay}, or use the form on the course page, and the team will arrange a free demo session.` });
  return qa;
}

// Adds an id to each H2 so the "In this article" list can link to it.
function withHeadingIds(html) {
  const toc = [];
  const used = new Set();
  const out = (html || '').replace(/<h2([^>]*)>([\s\S]*?)<\/h2>/gi, (m, attrs, inner) => {
    const text = decodeEntities(inner.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
    if (!text) return m;
    let id = (attrs.match(/\bid="([^"]+)"/) || [])[1];
    if (!id) {
      const base = text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'section';
      id = base;
      for (let i = 2; used.has(id); i += 1) id = `${base}-${i}`;
      attrs = `${attrs} id="${id}"`;
    }
    used.add(id);
    toc.push({ id, text });
    return `<h2${attrs}>${inner}</h2>`;
  });
  return { html: out, toc };
}

function formatDate(value) {
  if (!value) return null;
  return new Date(value).toLocaleDateString('en-AE', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'Asia/Dubai' });
}

export function makeBlogPostPage(section = null) {
  async function load(params) {
    const { slug } = await params;
    const post = await getBlogPost(slug);
    if (!post) return null;
    return post;
  }

  async function generateStaticParams() {
    const posts = await getBlogPosts(section || undefined).catch(() => []);
    return (posts || []).map((p) => ({ slug: p.slug }));
  }

  async function generateMetadata({ params }) {
    const post = await load(params);
    if (!post || (post.section || null) !== section) return {};
    const path = postPath(post);
    const title = metaTitle(post);
    const description = metaDescription(post);
    const img = post.ogImage || post.featuredImage;
    const ogImages = img?.url
      ? [{ url: img.url, width: img.width || undefined, height: img.height || undefined, alt: img.altText || decodeEntities(post.title) }]
      : undefined;
    // See the course page's generateMetadata for why this bypasses the title template.
    return {
      title: { absolute: title },
      description,
      keywords: post.metaKeywords || undefined,
      alternates: { canonical: path },
      ...(isOffTopicSection(post.section) ? { robots: NOINDEX } : {}),
      openGraph: {
        ...pageOpenGraph({ url: path, images: ogImages }),
        type: 'article',
        title,
        description,
        ...(post.publishedAt ? { publishedTime: new Date(post.publishedAt).toISOString() } : {}),
        modifiedTime: new Date(post.updatedAt || post.publishedAt || Date.now()).toISOString(),
        ...(post.author ? { authors: [post.author] } : {}),
      },
      // The root layout's twitter image is the homepage hero; a post shows its own picture.
      twitter: {
        card: 'summary_large_image',
        title,
        description,
        ...(ogImages ? { images: [ogImages[0].url] } : {}),
      },
    };
  }

  async function BlogPostPage({ params }) {
    const post = await load(params);
    if (!post) notFound();
    // A post requested under the wrong section (e.g. a news post at /blog/<slug>) goes to
    // its one real URL instead of rendering a duplicate.
    if ((post.section || null) !== section) permanentRedirect(postPath(post));

    const biz = await getBusinessInfo();
    const waUrl = whatsappHref(biz);
    const allCourses = await getCourses().catch(() => []);
    const { picked: related, matched } = pickRelatedCourses(post, allCourses || []);
    const { html: fullBody, toc } = withHeadingIds(demoteBodyH1(stripPageTags(post.bodyHtml), post.title));
    // A closing "Featured image: <credit>" line is the picture's caption, shown under the picture.
    const creditMatch = post.featuredImage?.url && fullBody.match(/\s*<p><em>Featured image:\s*([\s\S]*?)\.?<\/em><\/p>\s*$/);
    const imageCredit = creditMatch ? creditMatch[1] : null;
    const bodyHtml = creditMatch ? fullBody.slice(0, creditMatch.index) : fullBody;
    const quickAnswers = matched ? courseQuickAnswers(related[0], biz) : [];
    // The matched courses' category hub closes the list (a crawlable page for the whole topic).
    const hubCat = related[0]?.category?.slug;
    const HUB_LABELS = { 'engineering-courses': 'All engineering & BIM courses in Dubai', 'computer-and-it': 'All computer & IT courses in Dubai' };
    const hub = HUB_LABELS[hubCat]
      ? {
        href: categoryHref(hubCat),
        label: HUB_LABELS[hubCat],
        count: Math.floor((allCourses || []).filter((c) => c.category?.slug === hubCat).length / 5) * 5,
      }
      : { href: '/courses', label: 'All training courses in Dubai', count: Math.floor((allCourses || []).length / 10) * 10 };
    const topicNames = related.slice(0, Math.min(matched, 2)).map(coreName);
    // Several articles share a topic, so the wording rotates by slug (stable per page) rather
    // than repeating one heading across every AutoCAD or BIM article.
    const hash = [...post.slug].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 9973, 7);
    const topicText = topicNames.join(' and ');
    // The article's own short topic ("Al Nahda Tower Fire Tragedy"), when the title has one.
    const titleHead = post.title.split(/\s*[:|–—]\s*/)[0].trim();
    const shortTopic = titleHead.split(/\s+/).length <= 6 && !/^(how|why|what|which|is|are|can|do|does|should|when|where|\d+)\b/i.test(titleHead) ? titleHead : null;
    const relatedHeading = topicNames.length
      ? [
        `Which Courses Teach ${topicText} in Dubai?`,
        `Where Can You Learn ${topicText} in Dubai?`,
        `How Can You Train in ${topicText} in Dubai?`,
        `Which Orbit Courses Cover ${topicText}?`,
        `Where Do Dubai Professionals Study ${topicText}?`,
        `How Do You Get Certified in ${topicText} in Dubai?`,
        `Which Classes Build ${topicText} Skills in Dubai?`,
        `Where Is ${topicText} Taught in Dubai?`,
      ][hash % 8]
      : shortTopic
        ? `What Can Readers Interested in ${shortTopic} Study at Orbit?`
        : [
          'Which Orbit Training Courses Are Popular in Dubai?',
          'What Are the Most Requested Courses at Orbit Training Center?',
          'Which Courses Do Dubai Professionals Take at Orbit?',
          'What Can You Study at Orbit Training Center in Dubai?',
        ][hash % 4];
    const path = postPath(post);
    const sectionPosts = await getBlogPosts(section || undefined).catch(() => []);
    const recentPosts = (sectionPosts || []).filter((p) => p.slug !== post.slug).slice(0, 5);
    const allPosts = await getBlogPosts('all').catch(() => []);
    const readNext = relatedPosts(post, allPosts || []);
    const sectionLabel = section ? SECTION_LABELS[section] : null;
    // A byline that names one of our trainers links to their profile (and says so in the schema).
    const trainers = post.author ? await getTrainers().catch(() => []) : [];
    const authorProfile = (trainers || []).find((t) => t.name === post.author) || null;

    const jsonLd = buildJsonLd([
      breadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Blog', path: '/blog' },
        ...(sectionLabel ? [{ name: sectionLabel, path: `/${section}` }] : []),
        { name: post.title, path },
      ]),
      articleSchema(post, path, authorProfile, {
        wordCount: toPlainText(bodyHtml).split(/\s+/).filter(Boolean).length,
        aboutCourse: matched ? related[0] : null,
      }),
      faqSchema(quickAnswers),
    ]);

    const date = formatDate(post.publishedAt);
    const minutes = readTime(post.bodyHtml);
    // See BlogCard for why a missing author defaults to the org rather than showing no byline.
    const author = post.author || 'Orbit Training Center';

    return (
      <main className="pb-16">
        <JsonLd data={jsonLd} />

        <section className="relative overflow-hidden border-b border-secondary/25">
          <div className="absolute inset-0 bg-grid-fade pointer-events-none" />
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: 'radial-gradient(circle at top center, rgba(84,202,132,0.16) 0%, rgba(84,202,132,0) 55%)',
            }}
          />
          <div className="container-boxed relative pt-10 pb-10">
            <nav className="flex items-center gap-2 text-xs text-neutral mb-6">
              <Link href="/" className="hover:text-accent transition-colors">Home</Link>
              <span className="text-secondary">/</span>
              <Link href="/blog" className="hover:text-accent transition-colors">Blog</Link>
              {sectionLabel && (
                <>
                  <span className="text-secondary">/</span>
                  <Link href={`/${section}`} className="hover:text-accent transition-colors">{sectionLabel}</Link>
                </>
              )}
            </nav>
            <span className="eyebrow mb-5">
              <span className="w-1.5 h-1.5 rounded-full bg-accent" />
              {sectionLabel ? `Orbit Training — ${sectionLabel}` : 'Orbit Training Blog'}
            </span>
            <h1 className="mt-5 text-3xl lg:text-4xl font-semibold leading-tight max-w-3xl">{decodeEntities(post.title)}</h1>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-neutral font-mono mt-5">
              <span>
                By{' '}
                {authorProfile
                  ? <Link href={`/trainers/${authorProfile.slug}`} className="text-foreground hover:text-accent transition-colors">{author}</Link>
                  : <span className="text-foreground">{author}</span>}
              </span>
              {date && <span className="text-secondary">•</span>}
              {date && <span>{date}</span>}
              {(post.author || date) && <span className="text-secondary">•</span>}
              <span>{minutes} min read</span>
            </div>
          </div>
        </section>

        <div className="container-boxed grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-10 items-start pt-10">
          <div>
            {post.featuredImage?.url && (
              <div className="corner aspect-[16/9] relative rounded-image overflow-hidden border border-secondary/30 bg-card mb-10">
                {/* object-contain: source featured images vary wildly in ratio (unlike the fixed-size
                    course banners), so cropping risks cutting off text/content on the wider ones. */}
                <Image
                  src={post.featuredImage.url}
                  alt={post.featuredImage.altText || post.title}
                  fill
                  className="object-contain"
                  preload
                  fetchPriority="high"
                  sizes="(min-width: 1024px) 900px, 100vw"
                />
              </div>
            )}
            {imageCredit && (
              <p className="-mt-8 mb-10 text-xs text-neutral font-mono">Image: {decodeEntities(imageCredit)}</p>
            )}

            {toc.length >= 3 && (
              <nav aria-label="In this article" className="surface-card p-6 mb-10">
                <p className="font-mono text-accent text-xs uppercase tracking-wide mb-3">In this article</p>
                <ul className="space-y-2 text-sm">
                  {toc.map((h) => (
                    <li key={h.id}>
                      <a href={`#${h.id}`} className="text-neutral hover:text-accent transition-colors">{h.text}</a>
                    </li>
                  ))}
                </ul>
              </nav>
            )}

            <div className="prose prose-invert max-w-none" dangerouslySetInnerHTML={{ __html: bodyHtml }} />

            {readNext.length > 0 && (
              <section className="mt-14">
                <h2 className="text-2xl font-semibold">Related Articles</h2>
                <ul className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {readNext.map((p) => (
                    <li key={p.id}>
                      <Link href={postPath(p)} className="surface-card block p-4 text-sm hover:text-accent transition-colors leading-snug">
                        {decodeEntities(p.title)}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {related.length > 0 && (
              <section className="mt-14">
                <h2 className="text-2xl font-semibold">{relatedHeading}</h2>
                <p className="text-neutral mt-4">
                  {matched
                    ? 'Orbit Training Center teaches these tools in small, instructor-led classes at its KHDA-approved centre in Al Barsha, Dubai, with weekday, weekend and live-online batches:'
                    : 'Orbit Training Center runs small, instructor-led classes at its KHDA-approved centre in Al Barsha, Dubai, with weekday, weekend and live-online batches. Three of the most requested courses:'}
                </p>
                <div className="mt-5 overflow-x-auto">
                  <table className="w-full text-sm text-left border border-secondary/30">
                    <thead className="bg-card text-foreground">
                      <tr>
                        <th scope="col" className="p-3">Course</th>
                        <th scope="col" className="p-3">Duration</th>
                        <th scope="col" className="p-3">Certificate</th>
                        <th scope="col" className="p-3">Format</th>
                      </tr>
                    </thead>
                    <tbody className="text-neutral">
                      {related.map((c) => {
                        const h = courseHours(c);
                        return (
                          <tr key={c.id} className="border-t border-secondary/30">
                            <td className="p-3">
                              <Link href={`/courses/${c.slug}`} className="text-accent hover:underline">{courseWithWord(c.name)}</Link>
                            </td>
                            <td className="p-3">{h ? `${h} hours` : 'See course page'}</td>
                            <td className="p-3">{c.certificateType || 'See course page'}</td>
                            <td className="p-3">In person (Al Barsha) or live online</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <ul className="mt-5 space-y-2 list-disc ps-5 text-neutral">
                  {hub && (
                    <li>
                      <Link href={hub.href} className="text-accent hover:underline">{hub.label}</Link>
                      {`: the full list of ${hub.count}+ courses, with schedules and free demo sessions.`}
                    </li>
                  )}
                  <li>
                    <Link href="/contact-us" className="text-accent hover:underline">Book a free demo class</Link>
                    {`: visit the centre in ${biz.locality} or join a live-online session.`}
                  </li>
                </ul>
                {quickAnswers.length > 0 && (
                  <div className="mt-8">
                    {/* Not headings: the same questions recur across articles about one course. */}
                    <p className="font-mono text-accent text-xs uppercase tracking-wide mb-3">Quick answers</p>
                    <div className="space-y-3">
                      {quickAnswers.map((f) => (
                        <details key={f.question} className="surface-card p-4">
                          <summary className="cursor-pointer font-medium">{f.question}</summary>
                          <p className="text-neutral text-sm mt-2">{f.answer}</p>
                        </details>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            )}

            <div className="surface-card p-8 text-center mt-14">
              {/* A call-to-action box, not an article section — not part of the heading outline. */}
              <p className="font-semibold text-lg">Ready to build this skill?</p>
              <p className="text-sm text-neutral mt-2">
                Browse 130+ instructor-led courses and book a free demo session, or WhatsApp us on {biz.phoneDisplay}.
              </p>
              <Link href="/courses" className="btn-solid inline-block mt-5">Explore Courses</Link>
            </div>

            <OrbitFacts biz={biz} courses={allCourses} label="About the publisher" className="mt-8" />
          </div>

          <aside className="space-y-6 lg:sticky lg:top-24">
            {recentPosts.length > 0 && (
              <div className="surface-card p-6">
                <h3 className="font-mono text-accent text-xs uppercase tracking-wide mb-4">
                  {sectionLabel ? `More ${sectionLabel}` : 'Recent Posts'}
                </h3>
                <ul className="space-y-4">
                  {recentPosts.map((p) => (
                    <li key={p.id}>
                      <Link href={postPath(p)} className="text-sm text-neutral hover:text-accent transition-colors leading-snug">
                        {decodeEntities(p.title)}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="surface-card p-6 text-center">
              <p className="text-neutral text-sm mb-4">Have questions about a course?</p>
              <TrackedLink type="whatsapp" label="blog_post" href={waUrl} className="btn-accent w-full">WhatsApp Us</TrackedLink>
            </div>
          </aside>
        </div>
      </main>
    );
  }

  return { generateStaticParams, generateMetadata, BlogPostPage };
}
