import Image from 'next/image';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { getBlogPost, getBlogPosts } from './api';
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

    const waUrl = whatsappHref(await getBusinessInfo());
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

            <div className="prose prose-invert max-w-none" dangerouslySetInnerHTML={{ __html: post.bodyHtml || '' }} />

            <div className="surface-card p-8 text-center mt-14">
              {/* A call-to-action box, not an article section — not part of the heading outline. */}
              <p className="font-semibold text-lg">Ready to build this skill?</p>
              <p className="text-sm text-neutral mt-2">Browse 110+ instructor-led courses and book a free demo session.</p>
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
