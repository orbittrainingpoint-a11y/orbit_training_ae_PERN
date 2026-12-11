import { getBlogPosts } from '../../lib/api';
import { pageOpenGraph } from '../../lib/seo';
import BlogCard from '../../components/BlogCard';
import PageHero from '../../components/PageHero';
import Link from 'next/link';
import { SECTION_COPY } from '../../components/PostSectionIndex';

export const revalidate = 3600;

export const metadata = {
  title: 'Career Guides & Software Comparisons Blog | Orbit Training Center Dubai',
  description: 'Career guides, salary insights and software comparisons (AutoCAD, Revit, BIM, Power BI, Python and more) from Orbit Training Center, a KHDA-approved institute in Dubai.',
  alternates: { canonical: '/blog' },
  openGraph: pageOpenGraph({ url: '/blog' }),
};

export default async function BlogIndexPage() {
  const posts = await getBlogPosts();

  return (
    <main className="pb-16">
      <PageHero
        eyebrow="Orbit Training Blog"
        title="Guides, Comparisons & Industry Insights"
        subtitle="Practical articles on career paths, certifications and the tools shaping engineering, design and IT in Dubai."
      />
      <div className="container-boxed">
        <h2 className="text-xl font-semibold mb-6">Latest career guides and comparisons</h2>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <BlogCard key={post.id} post={post} />
          ))}
        </div>

        <h2 className="text-xl font-semibold mt-14 mb-4">News and software updates</h2>
        <ul className="flex flex-wrap gap-3 text-sm">
          {Object.entries(SECTION_COPY).map(([s, c]) => (
            <li key={s}><Link href={`/${s}`} className="surface-card inline-block px-4 py-2 hover:text-accent">{c.title}</Link></li>
          ))}
        </ul>
      </div>
    </main>
  );
}
