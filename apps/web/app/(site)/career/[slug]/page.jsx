import Link from 'next/link';
import { notFound } from 'next/navigation';
import { API_URL } from '../../../../lib/api';
import { formatJobDescription } from '../../../../lib/formatJobDescription';
import { buildJsonLd, breadcrumbSchema, pageOpenGraph } from '../../../../lib/seo';
import JsonLd from '../../../../components/JsonLd';
import LeadForm from '../../../../components/LeadForm';
import TrackedLink from '../../../../components/TrackedLink';
import { getBusinessInfo, whatsappHref } from '../../../../lib/business';

export const revalidate = 3600;

async function getJob(slug) {
  const res = await fetch(`${API_URL}/api/jobs/slug/${slug}`, { next: { tags: ['jobs'], revalidate: 3600 } });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error('Failed to load job');
  const job = await res.json();
  return job.isPublished === false ? null : job;
}

// Leads with the role, so two jobs with a similar description never share a meta description.
function jobMeta(job, plain) {
  if (!plain) return undefined;
  const lead = `${job.jobTitle} (${job.jobType || 'Full-time'}, ${job.jobLocation || 'Dubai'}): `;
  const room = 155 - lead.length;
  return lead + (plain.length > room ? `${plain.slice(0, room).replace(/\s+\S*$/, '')}…` : plain);
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const job = await getJob(slug);
  if (!job) return {};
  // jobDescription is HTML; the meta description must be plain text.
  const plain = (job.jobDescription || '')
    .replace(/<h[1-6][^>]*>[\s\S]*?<\/h[1-6]>/gi, ' ')
    .replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ').trim();
  return {
    title: `${job.jobTitle} Job in ${job.jobLocation || 'Dubai'}`,
    description: jobMeta(job, plain),
    alternates: { canonical: `/career/${job.slug}` },
    openGraph: pageOpenGraph({ url: `/career/${job.slug}` }),
  };
}

function PinIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="w-3.5 h-3.5 text-accent shrink-0">
      <path d="M10 18s6-5.1 6-9.5A6 6 0 004 8.5C4 12.9 10 18 10 18z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      <circle cx="10" cy="8.5" r="2" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="w-3.5 h-3.5 text-accent shrink-0">
      <circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="1.4" />
      <path d="M10 6v4l3 2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function TagIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="w-3.5 h-3.5 text-accent shrink-0">
      <path d="M9 3H4a1 1 0 00-1 1v5l8 8 6-6-8-8z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      <circle cx="6.5" cy="6.5" r="1" fill="currentColor" />
    </svg>
  );
}

export default async function JobPage({ params }) {
  const waUrl = whatsappHref(await getBusinessInfo());
  const { slug } = await params;
  const job = await getJob(slug);
  if (!job) notFound();

  return (
    <main className="pb-16">
      <JsonLd data={buildJsonLd([breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Careers', path: '/career' }, { name: job.jobTitle, path: '/career/' + job.slug }])])} />
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-secondary/25">
        <div className="absolute inset-0 bg-grid-fade pointer-events-none" />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: 'radial-gradient(circle at top center, rgba(84,202,132,0.2) 0%, rgba(84,202,132,0) 55%)',
          }}
        />
        <div className="container-boxed relative pt-10 pb-12 lg:pb-16 grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-10 items-start">
          <div>
            <nav className="flex items-center gap-2 text-xs text-neutral mb-6">
              <Link href="/" className="hover:text-accent transition-colors">Home</Link>
              <span className="text-secondary">/</span>
              <Link href="/career" className="hover:text-accent transition-colors">Careers</Link>
            </nav>
            <span className="eyebrow mb-5">
              <span className="w-1.5 h-1.5 rounded-full bg-accent" />
              Open Position
            </span>
            <h1 className="mt-5 text-3xl sm:text-4xl lg:text-5xl font-semibold leading-[1.15] max-w-2xl">{job.jobTitle}</h1>
            <p className="mt-5 text-neutral text-lg max-w-xl">
              The {job.jobTitle} role is a {job.jobType ? `${job.jobType.toLowerCase()} ` : ''}position at Orbit Training Center in {job.jobLocation || 'Dubai'}. Apply below and our hiring team will reach out to schedule an interview.
            </p>
            <div className="flex flex-wrap gap-3 mt-7 text-sm font-mono text-neutral">
              {job.jobLocation && (
                <span className="flex items-center gap-2 border border-secondary/35 rounded-button px-4 py-2"><PinIcon />{job.jobLocation}</span>
              )}
              {job.jobType && (
                <span className="flex items-center gap-2 border border-secondary/35 rounded-button px-4 py-2"><ClockIcon />{job.jobType}</span>
              )}
              {job.salaryRange && (
                <span className="flex items-center gap-2 border border-secondary/35 rounded-button px-4 py-2"><TagIcon />{job.salaryRange}</span>
              )}
            </div>
          </div>

          <div id="apply" className="surface-card shadow-card p-6 h-fit lg:sticky lg:top-24 scroll-mt-24">
            <h2 className="font-semibold text-lg mb-1">How Do You Apply for the <span className="text-accent">{job.jobTitle}</span> Role?</h2>
            <p className="text-neutral text-sm mb-4">Send your details — our team will reach out to schedule an interview.</p>
            <LeadForm courseName={`Job: ${job.jobTitle}`} submitLabel="Apply Now" trackType="job_apply" />
          </div>
        </div>
      </section>

      {/* Body */}
      <div className="container-boxed grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-10 items-start py-16 lg:py-20">
        <div>
          <div className="lbl">FIG.01 — ROLE DETAILS</div>
          <span className="eyebrow">About the Role</span>
          <h2 className="mt-5 text-2xl lg:text-3xl font-semibold leading-snug">
            What Does the <span className="text-accent">{job.jobTitle}</span> Role Involve?
          </h2>
          <div
            className="prose prose-invert max-w-none mt-6"
            dangerouslySetInnerHTML={{ __html: formatJobDescription(job.jobDescription) }}
          />
          <p className="text-neutral mt-8">
            Orbit Training Center runs <Link href="/courses" className="text-accent hover:underline">instructor-led courses in Dubai</Link> in
            engineering, BIM, design and IT. Before you apply, read <Link href="/about-us" className="text-accent hover:underline">about the centre</Link>,
            meet <Link href="/trainers" className="text-accent hover:underline">the training team</Link>, or see{' '}
            <Link href="/career" className="text-accent hover:underline">other open positions</Link>.
          </p>
        </div>

        <div className="space-y-6">
          <div className="surface-card p-6">
            <p className="font-mono text-accent text-xs uppercase tracking-wide mb-4">Job at a Glance</p>
            <table className="w-full text-sm text-left">
              <caption className="sr-only">{job.jobTitle} at a glance</caption>
              <tbody className="text-neutral">
                <tr><th scope="row" className="py-2 pe-3 text-foreground font-medium">Location</th><td className="py-2">{job.jobLocation || 'Dubai'}</td></tr>
                {job.jobType && <tr><th scope="row" className="py-2 pe-3 text-foreground font-medium">Type</th><td className="py-2">{job.jobType}</td></tr>}
                {job.salaryRange && <tr><th scope="row" className="py-2 pe-3 text-foreground font-medium">Salary</th><td className="py-2">{job.salaryRange}</td></tr>}
                <tr><th scope="row" className="py-2 pe-3 text-foreground font-medium">Employer</th><td className="py-2">Orbit Training Center, Al Barsha</td></tr>
              </tbody>
            </table>
          </div>

          <div className="surface-card p-6 text-center">
            <p className="text-neutral text-sm mb-4">Questions about this role?</p>
            <TrackedLink type="whatsapp" label="career_page" href={waUrl} className="btn-accent w-full">WhatsApp Us</TrackedLink>
          </div>

          <TrackedLink type="job_apply" label="career_mobile_scroll_cta" href="#apply" className="btn-solid w-full lg:hidden">Apply Now</TrackedLink>
        </div>
      </div>
    </main>
  );
}
