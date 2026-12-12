import Link from 'next/link';
import ContactQueryForm from '../../../components/ContactQueryForm';
import LeadCaptureModal from '../../../components/LeadCaptureModal';
import TrackedLink from '../../../components/TrackedLink';
import PageHero from '../../../components/PageHero';
import TrustBar from '../../../components/TrustBar';
import JsonLd from '../../../components/JsonLd';
import { buildJsonLd, breadcrumbSchema, localBusinessSchema, pageOpenGraph } from '../../../lib/seo';
import { getPage } from '../../../lib/api';
import { mergeSections } from '../../../lib/mergeSections';
import { fullAddress, getBusinessInfo, whatsappHref } from '../../../lib/business';
import OrbitFactsSection from '../../../components/OrbitFactsSection';

const defaultSections = (biz) => ({
  hero: {
    eyebrow: 'Get in Touch',
    title: 'Contact Orbit Training Center',
    subtitle: 'Send a query, ask about a course, or reach out directly — our team replies the same day.',
  },
  address: {
    line1: `${biz.street},`,
    line2: [biz.locality, biz.region, biz.country === 'AE' ? 'UAE' : biz.country].filter(Boolean).join(', '),
    mapQuery: `Orbit Training Center, ${fullAddress(biz)}`,
  },
  whatsapp: biz.phoneDisplay,
  whatsappHref: whatsappHref(biz),
  landline: `${biz.landlineDisplay} (landline)`,
  landlineHref: `tel:${biz.landline}`,
  email: biz.email,
  formats: 'Every course runs in-person at our Dubai campus or as live online classes with the same trainer and content — choose whichever fits your schedule.',
});

export async function generateMetadata() {
  const page = await getPage('contact-us').catch(() => null);
  return {
    title: page?.metaTitle || 'Contact Us',
    description: page?.metaDescription || 'Get in touch with Orbit Training Center Dubai — send a query, book a free demo, or find us on the map.',
    alternates: { canonical: '/contact-us' },
    openGraph: pageOpenGraph({ url: '/contact-us' }),
  };
}

export default async function ContactUsPage() {
  const [page, biz] = await Promise.all([getPage('contact-us').catch(() => null), getBusinessInfo()]);
  const s = mergeSections(defaultSections(biz), page?.sections);
  const mapQuery = s.address.mapQuery;
  const mapEmbedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(mapQuery)}&t=m&z=14&output=embed&iwloc=near`;

  const jsonLd = buildJsonLd([
    breadcrumbSchema([
      { name: 'Home', path: '/' },
      { name: 'Contact Us', path: '/contact-us' },
    ]),
    localBusinessSchema(biz),
  ]);

  return (
    <main className="pb-16">
      <JsonLd data={jsonLd} />
      <PageHero
        eyebrow={s.hero.eyebrow}
        title={s.hero.title}
        subtitle={s.hero.subtitle}
      />
      <TrustBar />

      <section className="container-boxed py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-2 gap-12">
        <div>
          <div className="lbl">FIG.01 — SEND A QUERY</div>
          <div className="surface-card shadow-card p-6 lg:p-8 h-fit">
            <h2 className="text-xl font-semibold mb-1">Send Us a <span className="text-accent">Query</span></h2>
            <p className="text-neutral text-sm mb-5">Tell us what you need — a course, a corporate quote, or just a question.</p>
            <ContactQueryForm />
            <div className="mt-5 pt-5 border-t border-secondary/20 text-center">
              <p className="text-neutral text-sm mb-3">Already know what you want to learn?</p>
              <LeadCaptureModal
                trigger="Book a Free Demo Instead"
                triggerClassName="btn-accent"
                heading="Book Free Demo"
                source="demo:contact-us"
                submitLabel="Book Now"
                showDemoDate
              />
            </div>
          </div>
        </div>

        <div>
          <div className="lbl">FIG.02 — GET IN TOUCH</div>
          <div className="space-y-6">
            <div className="surface-card p-6 flex gap-4">
              <span className="icon-tile">
                <svg viewBox="0 0 20 20" fill="none" className="w-5 h-5">
                  <path d="M10 18s6-5.1 6-9.5A6 6 0 004 8.5C4 12.9 10 18 10 18z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
                  <circle cx="10" cy="8.5" r="2" stroke="currentColor" strokeWidth="1.4" />
                </svg>
              </span>
              <div>
                <h3 className="font-medium mb-1">Campus Address</h3>
                <p className="text-neutral text-sm">
                  {s.address.line1}<br />
                  {s.address.line2}
                </p>
              </div>
            </div>

            <div className="surface-card p-6 flex gap-4">
              <span className="icon-tile">
                <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                  <path d="M12 2a10 10 0 00-8.5 15.2L2 22l4.9-1.5A10 10 0 1012 2zm0 18.1a8.1 8.1 0 01-4.1-1.1l-.3-.2-3 .9.9-2.9-.2-.3A8.1 8.1 0 1112 20.1zm4.5-6.1c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.6.1-.2.3-.6.8-.8 1-.1.1-.3.2-.6.1-.2-.1-1-.4-1.9-1.2-.7-.6-1.2-1.4-1.3-1.7-.1-.2 0-.4.1-.5l.4-.5c.1-.1.2-.3.2-.4.1-.1.1-.3 0-.4-.1-.1-.6-1.4-.8-1.9-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.2.3-1 1-1 2.3 0 1.4 1 2.7 1.1 2.9.1.2 2 3 4.7 4.2.7.3 1.2.5 1.6.6.7.2 1.3.2 1.8.1.5-.1 1.4-.6 1.6-1.1.2-.5.2-1 .1-1.1-.1-.1-.2-.2-.5-.3z" />
                </svg>
              </span>
              <div>
                <h3 className="font-medium mb-1">WhatsApp &amp; Phone</h3>
                <TrackedLink type="whatsapp" label="contact_page_info" href={s.whatsappHref} className="text-accent text-sm block">{s.whatsapp}</TrackedLink>
                <TrackedLink type="call" label="contact_page_landline" href={s.landlineHref} className="text-neutral text-sm block mt-0.5">{s.landline}</TrackedLink>
              </div>
            </div>

            <div className="surface-card p-6 flex gap-4">
              <span className="icon-tile">
                <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5">
                  <path d="M3.5 6.5h17v11h-17v-11z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
                  <path d="M4 7l8 6 8-6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              <div>
                <h3 className="font-medium mb-1">Email</h3>
                <a href={`mailto:${s.email}`} className="text-accent text-sm">{s.email}</a>
              </div>
            </div>

            <div className="surface-card p-6 flex gap-4">
              <span className="icon-tile">
                <svg viewBox="0 0 20 20" fill="none" className="w-5 h-5">
                  <circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="1.4" />
                  <path d="M10 6v4l2.5 2.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              <div>
                <h3 className="font-medium mb-1">Course Formats</h3>
                <p className="text-neutral text-sm">{s.formats}</p>
              </div>
            </div>

            <TrackedLink type="whatsapp" label="contact_page_cta" href={s.whatsappHref} className="btn-solid inline-block">WhatsApp Us</TrackedLink>
          </div>
        </div>
      </section>

      <section className="container-boxed">
        <div className="lbl">FIG.03 — FIND US</div>
        <div className="corner rounded-image overflow-hidden border border-secondary/30 aspect-[16/7] bg-card">
          <iframe
            loading="lazy"
            src={mapEmbedUrl}
            title={mapQuery}
            aria-label={mapQuery}
            className="w-full h-full border-0"
          />
        </div>
      </section>

      <section className="container-boxed max-w-3xl pt-16 space-y-4 text-neutral leading-relaxed">
        <h2 className="text-xl font-semibold text-foreground">When Is Orbit Training Center Open?</h2>
        <p>
          Our Dubai centre at {biz.street}, {biz.locality} is open from {biz.opens} to {biz.closes}. Evening and weekend
          batches run inside these hours, so you can visit after work to meet a trainer or see a classroom.
        </p>
        <h2 className="text-xl font-semibold text-foreground pt-2">What Can We Help You With?</h2>
        <ul className="list-disc ps-5 space-y-1">
          <li>Choosing a course, checking batch dates and fees, or booking a free demo class.</li>
          <li>Corporate and group training quotes — see our <Link href="/for-corporate" className="text-accent hover:underline">corporate training page</Link>.</li>
          <li>Certificates, course content and online classes — browse <Link href="/courses" className="text-accent hover:underline">all courses</Link> first if you like.</li>
        </ul>
      </section>
      <OrbitFactsSection />
    </main>
  );
}
