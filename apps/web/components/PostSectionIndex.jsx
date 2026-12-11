import Link from 'next/link';
import { getBlogPosts } from '../lib/api';
import { buildJsonLd, breadcrumbSchema, pageOpenGraph } from '../lib/seo';
import { SECTION_LABELS, postPath } from '../lib/blogPostPage';
import BlogCard from './BlogCard';
import PageHero from './PageHero';
import JsonLd from './JsonLd';

/**
 * Hub page for one of the migrated WordPress news sections (/news, /software, /technology,
 * /computer_and_ai). It lists every post in the section, so none of them is an orphan
 * reachable only through the sitemap.
 */
export const SECTION_COPY = {
  news: {
    title: 'Technology & Industry News',
    description: 'Technology, AI and industry news curated by Orbit Training Center, Dubai.',
    intro: 'Short news briefs on technology, artificial intelligence and the wider industry, collected by the Orbit Training Center team in Dubai.',
    about: "This section collects short news briefs on artificial intelligence, consumer technology, science and the UAE digital economy. Each brief summarises the story in plain language and explains why it matters to people building a technical career in Dubai. For hands-on skills behind the headlines, see our Computer & IT courses, which cover data analytics, programming, cloud and cybersecurity.",
  },
  software: {
    title: 'Software Updates & Release News',
    description: 'What is new in AutoCAD, Revit, 3ds Max, Fusion 360, Photoshop and other professional software — release notes and feature guides from Orbit Training Center, Dubai.',
    intro: 'Release news and feature explainers for the professional software we teach: Autodesk, Adobe, BIM, CAD, rendering and development tools.',
    about: "This section tracks what changes in the software our trainers use every day: new AutoCAD, Revit, Civil 3D, Navisworks, 3ds Max and Adobe releases, feature updates, file-format changes and practical tips for upgrading. If you rely on these tools at work, the articles help you decide when to upgrade and what to learn next, and our Engineering courses teach the current versions in class.",
  },
  technology: {
    title: 'Technology Articles',
    description: 'Technology articles and explainers from Orbit Training Center, Dubai.',
    intro: 'Explainers on the technologies shaping engineering, design and IT careers in the UAE.',
    about: "This section explains the technologies changing engineering, design and IT work in the UAE, from BIM and digital twins to automation, AI tools and smart-city infrastructure. The articles are written for working professionals and students who want context before choosing a course, and each topic links back to the training that builds the matching skill.",
  },
  computer_and_ai: {
    title: 'Computer & AI Articles',
    description: 'Articles on programming, AI, data analytics and computing from Orbit Training Center, Dubai.',
    intro: 'Articles on programming languages, artificial intelligence, data analytics and computing skills.',
    about: "This section covers programming languages, artificial intelligence, machine learning, data analytics and everyday computing skills. Articles range from beginner explainers to practical guides for people already working with data or code, and they connect to our Computer & IT courses for learners who want structured, instructor-led practice.",
  },
};

export function sectionMetadata(section) {
  const copy = SECTION_COPY[section];
  return {
    title: `${copy.title} | Orbit Training Center`,
    description: copy.description,
    alternates: { canonical: `/${section}` },
    openGraph: pageOpenGraph({ url: `/${section}` }),
  };
}

export default async function PostSectionIndex({ section }) {
  const copy = SECTION_COPY[section];
  const posts = (await getBlogPosts(section).catch(() => [])) || [];
  const others = Object.keys(SECTION_COPY).filter((s) => s !== section);

  const jsonLd = buildJsonLd([
    breadcrumbSchema([
      { name: 'Home', path: '/' },
      { name: 'Blog', path: '/blog' },
      { name: SECTION_LABELS[section], path: `/${section}` },
    ]),
  ]);

  return (
    <main className="pb-16">
      <JsonLd data={jsonLd} />
      <PageHero eyebrow={SECTION_LABELS[section]} title={copy.title} subtitle={copy.intro} />
      <div className="container-boxed">
        <section className="max-w-3xl mb-12">
          <h2 className="text-xl font-semibold mb-3">About {copy.title}</h2>
          <p className="text-neutral mb-3">{copy.about}</p>
          <p className="text-neutral">
            Looking for training rather than news? Browse our <Link href="/engineering-courses" className="text-accent hover:underline">engineering courses</Link>{' '}
            and <Link href="/computer-and-it-training" className="text-accent hover:underline">computer and IT courses in Dubai</Link>, or read the{' '}
            <Link href="/blog" className="text-accent hover:underline">career guides on our blog</Link>.
          </p>
        </section>
        <h2 className="text-xl font-semibold mb-6">All {SECTION_LABELS[section]} posts ({posts.length})</h2>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <BlogCard key={post.id} post={post} href={postPath(post)} />
          ))}
        </div>
        <h2 className="text-xl font-semibold mt-14 mb-4">More from Orbit Training</h2>
        <ul className="flex flex-wrap gap-3 text-sm">
          <li><Link href="/blog" className="surface-card inline-block px-4 py-2 hover:text-accent">Career guides &amp; blog</Link></li>
          {others.map((s) => (
            <li key={s}><Link href={`/${s}`} className="surface-card inline-block px-4 py-2 hover:text-accent">{SECTION_COPY[s].title}</Link></li>
          ))}
          <li><Link href="/courses" className="surface-card inline-block px-4 py-2 hover:text-accent">All courses</Link></li>
        </ul>
      </div>
    </main>
  );
}
