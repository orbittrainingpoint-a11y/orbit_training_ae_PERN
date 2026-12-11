import { buildUrlset } from '../../lib/sitemap';
import { getJobs, getTrainers } from '../../lib/api';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3010';

export const revalidate = 86400;

export async function GET() {
  const [jobs, trainers] = await Promise.all([
    getJobs().catch(() => []),
    getTrainers().catch(() => []),
  ]);

  const staticPages = [
    { loc: `${SITE_URL}/`, priority: '1.0', changefreq: 'weekly' },
    { loc: `${SITE_URL}/courses`, priority: '0.9', changefreq: 'daily' },
    { loc: `${SITE_URL}/about-us`, priority: '0.6', changefreq: 'monthly' },
    { loc: `${SITE_URL}/contact-us`, priority: '0.6', changefreq: 'monthly' },
    { loc: `${SITE_URL}/for-corporate`, priority: '0.7', changefreq: 'monthly' },
    { loc: `${SITE_URL}/engineering-courses`, priority: '0.7', changefreq: 'weekly' },
    { loc: `${SITE_URL}/computer-and-it-training`, priority: '0.7', changefreq: 'weekly' },
    { loc: `${SITE_URL}/trainers`, priority: '0.6', changefreq: 'weekly' },
    { loc: `${SITE_URL}/career`, priority: '0.5', changefreq: 'weekly' },
    { loc: `${SITE_URL}/privacy-policy`, priority: '0.3', changefreq: 'yearly' },
    { loc: `${SITE_URL}/blog`, priority: '0.7', changefreq: 'daily' },
    // Section hubs for the migrated WordPress news posts (each lists every post in it).
    { loc: `${SITE_URL}/news`, priority: '0.4', changefreq: 'weekly' },
    { loc: `${SITE_URL}/software`, priority: '0.4', changefreq: 'weekly' },
    { loc: `${SITE_URL}/technology`, priority: '0.4', changefreq: 'weekly' },
    { loc: `${SITE_URL}/computer_and_ai`, priority: '0.4', changefreq: 'weekly' },
    ...jobs.map((j) => ({ loc: `${SITE_URL}/career/${j.slug}`, priority: '0.4', changefreq: 'weekly' })),
    ...trainers.filter((t) => t.slug).map((t) => ({ loc: `${SITE_URL}/trainers/${t.slug}`, priority: '0.5', changefreq: 'monthly' })),
  ];

  return new Response(buildUrlset(staticPages), { headers: { 'Content-Type': 'application/xml' } });
}
