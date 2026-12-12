import Image from 'next/image';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { getBlogPost, getBlogPosts, getCourses } from './api';
import { courseWithWord } from './courseDisplay';
import { buildJsonLd, breadcrumbSchema, articleSchema, pageOpenGraph } from './seo';
import JsonLd from '../components/JsonLd';
import TrackedLink from '../components/TrackedLink';
import { getBusinessInfo, whatsappHref } from './business';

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
function metaTitle(post) {
  const t = post.metaTitle || post.title;
  if (t.length < 40 && !/orbit/i.test(t)) return `${t} | Orbit Training Center`;
  if (!post.metaTitle) return `${post.title} | Orbit Training Center`;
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
  'vue-js-course-in-dubai': ['vue'],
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
};
// Courses to fall back on when an article names no tool we teach, per section.
const FALLBACK = {
  technology: ['python-course-in-dubai', 'data-analytics-training-course', 'ai-prompt-engineering-course'],
  computer_and_ai: ['ai-llm-course-in-dubai', 'chat-gpt-course-in-dubai', 'python-course-in-dubai'],
  news: ['digital-marketing-course', 'data-analytics-training-course', 'ai-marketing-course-in-dubai'],
  software: ['autocad-training-course-in-dubai-4', 'revit-bim-training-course', 'microsoft-office-advance-course'],
  blog: ['autocad-training-course-in-dubai-4', 'python-course-in-dubai', 'digital-marketing-course'],
};
const coreName = (c) => c.name.replace(/\(.*?\)/g, '').replace(GENERIC, '').replace(/\s+/g, ' ').trim();
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const plain = (html) => (html || '').replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').toLowerCase();

function pickRelatedCourses(post, courses, n = 3) {
  const title = ` ${post.title.toLowerCase()} `;
  const body = ` ${plain(post.bodyHtml)} `;
  const linked = new Set([...(post.bodyHtml || '').matchAll(/\/courses\/([a-z0-9-]+)/g)].map((m) => m[1]));
  const scored = [];
  for (const c of courses) {
    if (linked.has(c.slug) || c.slug === 'revit-courses') continue;
    const terms = [coreName(c).toLowerCase(), ...(ALIASES[c.slug] || [])].filter((t) => t.length >= 2);
    let score = 0;
    for (const t of terms) {
      const re = new RegExp(`(^|[^a-z0-9+])${escapeRe(t)}(?![a-z0-9+])`, 'g');
      const weight = t.split(' ').length; // "revit mep" beats a bare "revit"
      if (re.test(title)) score += 10 * weight;
      score += Math.min((body.match(re) || []).length, 6) * weight;
    }
    if (score >= 2) scored.push({ c, score });
  }
  scored.sort((a, b) => b.score - a.score);
  const picked = scored.slice(0, n).map((s) => s.c);
  const matched = picked.length;
  for (const slug of FALLBACK[post.section || 'blog'] || FALLBACK.blog) {
    if (picked.length >= n) break;
    const c = courses.find((x) => x.slug === slug);
    if (c && !picked.includes(c) && !linked.has(c.slug)) picked.push(c);
  }
  return { picked, matched };
}

const courseHours = (c) => (/hour/i.test(c.hours || '') ? (c.hours.match(/\d+/) || [])[0] : null);

// Adds an id to each H2 so the "In this article" list can link to it.
function withHeadingIds(html) {
  const toc = [];
  const used = new Set();
  const out = (html || '').replace(/<h2([^>]*)>([\s\S]*?)<\/h2>/gi, (m, attrs, inner) => {
    const text = inner.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').trim();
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
  return new Date(value).toLocaleDateString('en-AE', { year: 'numeric', month: 'long', day: 'numeric' });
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
    // See the course page's generateMetadata for why this bypasses the title template.
    return {
      title: { absolute: metaTitle(post) },
      description: metaDescription(post),
      keywords: post.metaKeywords || undefined,
      alternates: { canonical: path },
      openGraph: pageOpenGraph({
        url: path,
        images: post.ogImage
          ? [{
            url: post.ogImage.url,
            width: post.ogImage.width || undefined,
            height: post.ogImage.height || undefined,
            alt: post.ogImage.altText || post.title,
          }]
          : undefined,
      }),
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
    const { html: bodyHtml, toc } = withHeadingIds(post.bodyHtml);
    const topicNames = related.slice(0, Math.min(matched, 2)).map(coreName);
    const relatedHeading = topicNames.length
      ? `Which Courses Teach ${topicNames.join(' and ')} in Dubai?`
      : 'Where Can You Learn These Skills in Dubai?';
    const path = postPath(post);
    const sectionPosts = await getBlogPosts(section || undefined).catch(() => []);
    const recentPosts = (sectionPosts || []).filter((p) => p.slug !== post.slug).slice(0, 5);
    const sectionLabel = section ? SECTION_LABELS[section] : null;

    const jsonLd = buildJsonLd([
      breadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Blog', path: '/blog' },
        ...(sectionLabel ? [{ name: sectionLabel, path: `/${section}` }] : []),
        { name: post.title, path },
      ]),
      articleSchema(post, path),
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
            <h1 className="mt-5 text-3xl lg:text-4xl font-semibold leading-tight max-w-3xl">{post.title}</h1>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-neutral font-mono mt-5">
              <span>By <span className="text-foreground">{author}</span></span>
              {date && <span className="text-secondary">•</span>}
              {date && <span>{date}</span>}
              {(post.author || date) && <span className="text-secondary">•</span>}
              <span>{minutes} min read</span>
            </div>
          </div>
        </section>

        <div className="container-boxed grid lg:grid-cols-[1fr_360px] gap-10 items-start pt-10">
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

            {related.length > 0 && (
              <section className="mt-14">
                <h2 className="text-2xl font-semibold">{relatedHeading}</h2>
                <p className="text-neutral mt-4">
                  Orbit Training Center teaches these tools in small, instructor-led classes at its KHDA-approved centre in
                  Al Barsha, Dubai, with weekday, weekend and live-online batches:
                </p>
                <ul className="mt-4 space-y-2 list-disc ps-5 text-neutral">
                  {related.map((c) => {
                    const h = courseHours(c);
                    return (
                      <li key={c.id}>
                        <Link href={`/courses/${c.slug}`} className="text-accent hover:underline">{courseWithWord(c.name)}</Link>
                        {h ? `: ${h} hours of hands-on training, in person or live online.` : ': hands-on training, in person or live online.'}
                      </li>
                    );
                  })}
                </ul>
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
                        {p.title}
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
