import { getBlogPosts } from '../../../lib/api';
import { buildJsonLd, breadcrumbSchema, pageOpenGraph } from '../../../lib/seo';
import JsonLd from '../../../components/JsonLd';
import BlogCard from '../../../components/BlogCard';
import PageHero from '../../../components/PageHero';
import Link from 'next/link';
import { SECTION_COPY } from '../../../components/PostSectionIndex';
import OrbitFactsSection from '../../../components/OrbitFactsSection';

export const revalidate = 3600;

export const metadata = {
  title: 'Career Guides & Software Comparisons Blog',
  description: 'Career guides, salary insights and software comparisons (AutoCAD, Revit, BIM, Power BI, Python) from Orbit Training Center, a KHDA-approved Dubai institute.',
  alternates: { canonical: '/blog' },
  openGraph: pageOpenGraph({ url: '/blog' }),
};

export default async function BlogIndexPage() {
  const posts = await getBlogPosts();

  return (
    <main className="pb-16">
      <JsonLd data={buildJsonLd([breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Blog', path: '/blog' }])])} />
      <PageHero
        eyebrow="Orbit Training Blog"
        title="Guides, Comparisons & Industry Insights"
        subtitle="The Orbit blog is a library of practical articles on career paths, certifications and the tools shaping engineering, design and IT in Dubai."
      />
      <div className="container-boxed">
        <h2 className="text-xl font-semibold mb-6">Which Career Guides and Comparisons Are New?</h2>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <BlogCard key={post.id} post={post} />
          ))}
        </div>

        <h2 className="text-xl font-semibold mt-14 mb-4">Where Can You Read Software and Industry News?</h2>
        <ul className="flex flex-wrap gap-3 text-sm">
          {Object.entries(SECTION_COPY).map(([s, c]) => (
            <li key={s}><Link href={`/${s}`} className="surface-card inline-block px-4 py-2 hover:text-accent">{c.title}</Link></li>
          ))}
        </ul>
      </div>
      <OrbitFactsSection />
    </main>
  );
}
