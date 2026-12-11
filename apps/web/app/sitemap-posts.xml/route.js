import { getBlogPosts } from '../../lib/api';
import { buildUrlset } from '../../lib/sitemap';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3010';

export const revalidate = 3600;

export async function GET() {
  const posts = await getBlogPosts().catch(() => []);

  const urls = [
    { loc: `${SITE_URL}/blog`, priority: '0.6', changefreq: 'weekly' },
    ...posts.map((p) => ({
      loc: `${SITE_URL}/blog/${p.slug}`,
      lastmod: p.updatedAt,
      priority: '0.5',
      changefreq: 'monthly',
    })),
  ];

  return new Response(buildUrlset(urls), { headers: { 'Content-Type': 'application/xml' } });
}
