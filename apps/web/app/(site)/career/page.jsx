import Link from 'next/link';
import { getJobs, getPage } from '../../../lib/api';
import PageHero from '../../../components/PageHero';
import { mergeSections } from '../../../lib/mergeSections';
import { buildJsonLd, breadcrumbSchema, pageOpenGraph } from '../../../lib/seo';
import JsonLd from '../../../components/JsonLd';
import { getBusinessInfo } from '../../../lib/business';
import OrbitFactsSection from '../../../components/OrbitFactsSection';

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
  const [jobs, page, biz] = await Promise.all([getJobs(), getPage('career').catch(() => null), getBusinessInfo()]);
  const s = mergeSections(DEFAULT_SECTIONS, page?.sections);

  return (
    <main className="pb-16">
      <JsonLd data={buildJsonLd([breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Careers', path: '/career' }])])} />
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
        <section className="mt-14 space-y-4 text-neutral leading-relaxed">
          <h2 className="text-xl font-semibold text-foreground">What Is It Like to Work at Orbit Training Center?</h2>
          <p>
            Orbit Training Center is a KHDA-approved training institute in Al Barsha, Dubai, running 130+ instructor-led courses in
            engineering, IT, design and business. The team works directly with learners and companies every day, from the first
            enquiry and free demo class to course delivery and certification.
          </p>
          <h2 className="text-xl font-semibold text-foreground pt-2">Which Teams Hire at Orbit?</h2>
          <p>
            Most openings are in admissions and sales, the team that answers course enquiries by phone, WhatsApp and in person and
            helps learners choose a course and schedule. Training roles go to certified instructors in engineering, IT and design
            software (see the <Link href="/trainers" className="text-accent hover:underline">trainers who teach here</Link>), and
            operations roles support scheduling, certificates and corporate training clients.
          </p>
          <h2 className="text-xl font-semibold text-foreground pt-2">Where Is the Office?</h2>
          <p>
            The centre is at {biz.street}, {biz.locality}, Dubai, and is open from {biz.opens} to {biz.closes}. Interviews
            for shortlisted candidates usually take place there.
          </p>
          <h2 className="text-xl font-semibold text-foreground pt-2">How Do You Apply?</h2>
          <ul className="list-disc ps-5 space-y-1">
            <li>Open a role above to read the responsibilities, requirements and job type.</li>
            <li>Fill in the short application form on that page; the hiring team contacts shortlisted candidates.</li>
            <li>Learn more about us on the <Link href="/about-us" className="text-accent hover:underline">About Orbit page</Link> or browse the <Link href="/courses" className="text-accent hover:underline">courses we teach</Link>.</li>
          </ul>
        </section>
      </div>
      <OrbitFactsSection />
    </main>
  );
}
