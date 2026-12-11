import { getCourses } from '../../lib/api';
import { buildUrlset } from '../../lib/sitemap';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3010';

export const revalidate = 3600;

export async function GET() {
  const courses = await getCourses().catch(() => []);

  // Differentiated priority/changefreq — the old site's uniform 1/hourly for
  // everything was flagged as a trust-scoring red flag during the Bing recovery audit.
  const urls = [
    { loc: `${SITE_URL}/courses`, priority: '0.9', changefreq: 'weekly' },
    ...courses.map((c) => ({
      loc: `${SITE_URL}/courses/${c.slug}`,
      lastmod: c.updatedAt,
      priority: '0.8',
      changefreq: 'weekly',
    })),
  ];

  return new Response(buildUrlset(urls), { headers: { 'Content-Type': 'application/xml' } });
}
