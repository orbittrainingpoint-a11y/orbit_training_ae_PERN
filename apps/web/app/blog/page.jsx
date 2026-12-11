import { getBlogPosts } from '../../lib/api';
import { pageOpenGraph } from '../../lib/seo';
import BlogCard from '../../components/BlogCard';
import PageHero from '../../components/PageHero';

export const revalidate = 3600;

export const metadata = {
  title: 'Blog | Orbit Training Center',
  description: 'Guides, comparisons and industry insights from Orbit Training Center, Dubai.',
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
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <BlogCard key={post.id} post={post} />
          ))}
        </div>
      </div>
    </main>
  );
}
