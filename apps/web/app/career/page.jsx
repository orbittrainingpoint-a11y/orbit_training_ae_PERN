import Link from 'next/link';
import { getJobs, getPage } from '../../lib/api';
import PageHero from '../../components/PageHero';
import { mergeSections } from '../../lib/mergeSections';
import { pageOpenGraph } from '../../lib/seo';

export const revalidate = 3600;

const DEFAULT_SECTIONS = {
  hero: {
    eyebrow: 'Join Our Team',
    title: 'Careers at Orbit Training Center',
    subtitle: 'Open positions across our Dubai campus — explore current openings below.',
  },
  emptyMessage: 'No open positions right now — check back soon.',
};

export async function generateMetadata() {
  const page = await getPage('career').catch(() => null);
  return {
    title: page?.metaTitle || 'Careers',
    description: page?.metaDescription || 'Current job openings at Orbit Training Center, Dubai.',
    alternates: { canonical: '/career' },
    openGraph: pageOpenGraph({ url: '/career' }),
  };
}

export default async function CareerPage() {
  const [jobs, page] = await Promise.all([getJobs(), getPage('career').catch(() => null)]);
  const s = mergeSections(DEFAULT_SECTIONS, page?.sections);

  return (
    <main className="pb-16">
      <PageHero
        eyebrow={s.hero.eyebrow}
        title={s.hero.title}
        subtitle={s.hero.subtitle}
      />
      <div className="container-boxed max-w-3xl">
        <div className="lbl">FIG.01 — OPEN POSITIONS</div>
        {jobs.length === 0 ? (
          <p className="text-neutral text-center">{s.emptyMessage}</p>
        ) : (
          <div className="space-y-4">
            {jobs.map((job) => (
              <Link
                key={job.id}
                href={`/career/${job.slug}`}
                className="surface-card surface-card-hover flex items-center justify-between gap-4 p-5"
              >
                <div>
                  <div className="font-medium">{job.jobTitle}</div>
                  <div className="text-sm text-neutral mt-1">{job.jobLocation} · {job.jobType}</div>
                </div>
                <span className="icon-tile w-9 h-9 shrink-0">
                  <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4">
                    <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
