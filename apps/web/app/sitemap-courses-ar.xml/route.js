import { getCourseTranslations } from '../../lib/api';
import { buildUrlset } from '../../lib/sitemap';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3010';

export const revalidate = 3600;

// Arabic course pages (/ar/courses/<slug>) — same sitemap name as the old WordPress site.
export async function GET() {
  const rows = await getCourseTranslations('ar').catch(() => []);
  const latest = (rows || []).reduce((m, r) => (r.updatedAt > m ? r.updatedAt : m), '');
  const urls = [
    { loc: `${SITE_URL}/ar/courses`, lastmod: latest || undefined, priority: '0.7', changefreq: 'weekly' },
    ...(rows || []).map((r) => ({
    loc: `${SITE_URL}/ar/courses/${r.slug}`,
    lastmod: r.updatedAt,
    priority: '0.6',
    changefreq: 'monthly',
    })),
  ];
  return new Response(buildUrlset(urls), { headers: { 'Content-Type': 'application/xml' } });
}
