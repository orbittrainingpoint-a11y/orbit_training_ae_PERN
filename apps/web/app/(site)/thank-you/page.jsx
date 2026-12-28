import Link from 'next/link';
import TrackedLink from '../../../components/TrackedLink';
import ThankYouAutoRedirect from '../../../components/ThankYouAutoRedirect';
import ThankYouLeadGuard from '../../../components/ThankYouLeadGuard';
import { getPage } from '../../../lib/api';
import { mergeSections } from '../../../lib/mergeSections';
import { pageOpenGraph } from '../../../lib/seo';
import { getBusinessInfo, whatsappHref } from '../../../lib/business';

// Only ever bounce back to a same-site relative path — never follow `from` if it
// could be an absolute/protocol-relative URL (open-redirect), and never redirect
// back into this same page (would just loop).
function sanitizeReturnPath(from) {
  if (!from) return null;
  if (!from.startsWith('/') || from.startsWith('//')) return null;
  if (from.startsWith('/thank-you')) return null;
  return from;
}

export const metadata = {
  title: 'Thank You',
  description: "We've received your request — our team will be in touch shortly.",
  robots: { index: false, follow: false },
  alternates: { canonical: '/thank-you' },
  openGraph: pageOpenGraph({ url: '/thank-you' }),
};

const DEFAULT_SECTIONS = {
  eyebrow: 'Request Received',
  heading: 'Thank You!',
  body: "We've received your request. Our team will reach out shortly — or message us on WhatsApp for a faster response.",
  whatsappLabel: 'WhatsApp Us',
  exploreLabel: 'Explore Courses',
};

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="w-8 h-8 text-accent">
      <path d="M6 12.5l4 4 8-9" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default async function ThankYouPage({ searchParams }) {
  const waUrl = whatsappHref(await getBusinessInfo());
  const sp = await searchParams;
  const returnTo = sanitizeReturnPath(sp?.from);
  const page = await getPage('thank-you').catch(() => null);
  const s = mergeSections(DEFAULT_SECTIONS, page?.sections);

  return (
    <main className="relative overflow-hidden min-h-[70vh] flex items-center">
      <div className="absolute inset-0 bg-grid-fade pointer-events-none" />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: 'radial-gradient(circle at top center, rgba(84,202,132,0.22) 0%, rgba(84,202,132,0) 55%)',
        }}
      />
      <div className="container-boxed relative py-20 text-center max-w-xl mx-auto">
        <div className="flex justify-center mb-6">
          <span className="icon-tile w-16 h-16 bg-accent/15">
            <CheckIcon />
          </span>
        </div>
        <span className="eyebrow mb-5">
          <span className="w-1.5 h-1.5 rounded-full bg-accent" />
          {s.eyebrow}
        </span>
        <h1 className="mt-5 text-3xl lg:text-4xl font-semibold">{s.heading}</h1>
        <p className="text-neutral mt-4">{s.body}</p>
        <div className="flex flex-wrap justify-center gap-4 mt-9">
          <TrackedLink type="whatsapp" label="thank_you_page" href={waUrl} className="btn-solid">{s.whatsappLabel}</TrackedLink>
          <Link href="/courses" className="btn-accent">{s.exploreLabel}</Link>
        </div>
        <ThankYouLeadGuard />
        <ThankYouAutoRedirect to={returnTo} />
      </div>
    </main>
  );
}
