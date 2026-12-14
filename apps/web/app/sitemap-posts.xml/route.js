import { getBlogPosts } from '../../lib/api';
import { buildUrlset } from '../../lib/sitemap';
import { isOffTopicSection } from '../../lib/offTopic';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3010';

export const revalidate = 3600;

// Main blog posts plus the old WordPress news-section posts, each at its own URL.
const postPath = (p) => (p.section ? `/${p.section}/${p.slug}` : `/blog/${p.slug}`);

export async function GET() {
  const posts = await getBlogPosts('all').catch(() => []);

  const urls = [
    { loc: `${SITE_URL}/blog`, priority: '0.6', changefreq: 'weekly' },
    ...posts.filter((p) => !isOffTopicSection(p.section)).map((p) => ({
      loc: `${SITE_URL}${postPath(p)}`,
      lastmod: p.updatedAt,
      // Syndicated news is older/lower-value than the main blog's guides.
      priority: p.section ? '0.3' : '0.5',
      changefreq: p.section ? 'yearly' : 'monthly',
    })),
  ];

  return new Response(buildUrlset(urls), { headers: { 'Content-Type': 'application/xml' } });
}
