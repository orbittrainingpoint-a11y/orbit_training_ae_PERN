const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3010';

export const revalidate = 3600;

export async function GET() {
  const sitemaps = ['sitemap-courses.xml', 'sitemap-courses-ar.xml', 'sitemap-pages.xml', 'sitemap-posts.xml'];
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemaps.map((s) => `  <sitemap><loc>${SITE_URL}/${s}</loc></sitemap>`).join('\n')}
</sitemapindex>`;

  return new Response(body, { headers: { 'Content-Type': 'application/xml' } });
}
