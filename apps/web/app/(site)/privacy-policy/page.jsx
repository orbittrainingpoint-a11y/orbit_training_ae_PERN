import Link from 'next/link';
import PageHero from '../../../components/PageHero';
import JsonLd from '../../../components/JsonLd';
import { buildJsonLd, breadcrumbSchema, pageOpenGraph } from '../../../lib/seo';
import { fullAddress, getBusinessInfo } from '../../../lib/business';
import OrbitFactsSection from '../../../components/OrbitFactsSection';
import TrackedLink from '../../../components/TrackedLink';

export const metadata = {
  title: 'Privacy Policy',
  description: 'How Orbit Training Center collects, uses, and protects your personal data, including information submitted through our enquiry and demo-booking forms.',
  alternates: { canonical: '/privacy-policy' },
  openGraph: pageOpenGraph({ url: '/privacy-policy' }),
};

const LAST_UPDATED = 'December 25, 2026';

export default async function PrivacyPolicyPage() {
  const biz = await getBusinessInfo();
  const jsonLd = buildJsonLd([
    breadcrumbSchema([
      { name: 'Home', path: '/' },
      { name: 'Privacy Policy', path: '/privacy-policy' },
    ]),
  ]);

  return (
    <main className="pb-20">
      <JsonLd data={jsonLd} />
      <PageHero
        eyebrow="Legal"
        title="Privacy Policy"
        subtitle={`Last updated: ${LAST_UPDATED}`}
      />

      <section className="container-boxed max-w-3xl mx-auto py-12 space-y-8 text-neutral text-sm leading-relaxed">
        <p>
          This page is the privacy policy of Orbit Training Center ("Orbit", "we", "us"), which operates
          orbittraining.ae. It covers what personal data we collect when you use this website, why we
          collect it, and the choices you have.
        </p>

        <div>
          <h2 className="text-lg font-semibold text-white mb-2">Information we collect</h2>
          <p>
            When you submit an enquiry, book a free demo, or apply for a role through this site, we
            collect the details you provide — typically your name, phone number, email address, and
            the course or job you are interested in. If you contact us on WhatsApp, that conversation
            is handled by WhatsApp under its own privacy terms.
          </p>
        </div>

        <div>
          <h2 className="text-lg font-semibold text-white mb-2">How we use it</h2>
          <p>
            We use the information you submit to respond to your enquiry, schedule demo sessions,
            share course details and offers, and process job applications. We do not sell your
            personal data to third parties.
          </p>
        </div>

        <div>
          <h2 className="text-lg font-semibold text-white mb-2">Analytics and advertising</h2>
          <p>
            Like most websites, we use cookies and similar technologies to understand how visitors
            use our site and to measure the effectiveness of our advertising. Specifically, we use:
          </p>
          <ul className="list-disc pl-5 mt-2 space-y-1">
            <li>Google Analytics (GA4) and Google Tag Manager, to understand site traffic and usage.</li>
            <li>Meta (Facebook) Pixel, to measure and improve our advertising on Facebook and Instagram.</li>
            <li>Microsoft Clarity, to generate anonymized heatmaps and session recordings that help us improve page usability.</li>
          </ul>
          <p className="mt-2">
            These tools may set cookies in your browser and, where you have arrived from a Google or
            Meta ad, may share limited interaction data back with Google or Meta for ad measurement.
            On your first visit we ask whether to allow analytics and advertising cookies. Choosing
            "Essential only" keeps Google tags in Consent Mode's denied state and does not load the
            Meta Pixel, Microsoft Clarity, or any optional advertising pixels. You can also control
            or block cookies through your browser settings, and opt out of personalized advertising
            directly through Google's and Meta's own ad settings.
          </p>
        </div>

        <div>
          <h2 className="text-lg font-semibold text-white mb-2">Data retention</h2>
          <p>
            We retain enquiry and application data for as long as needed to respond to you and for
            our legitimate business record-keeping, after which it is deleted or anonymized.
          </p>
        </div>

        <div>
          <h2 className="text-lg font-semibold text-white mb-2">Your rights</h2>
          <p>
            You can ask us to access, correct, or delete the personal data we hold about you at any
            time by contacting us using the details below.
          </p>
        </div>

        <div>
          <h2 className="text-lg font-semibold text-white mb-2">Contact us</h2>
          <p>
            Orbit Training Center, {fullAddress(biz)}
            <br />
            Email: <a className="text-accent hover:underline" href={`mailto:${biz.email}`}>{biz.email}</a>
            <br />
            Phone: <TrackedLink type="call" label="privacy_phone" href={`tel:${biz.phone}`} className="text-accent hover:underline">{biz.phoneDisplay}</TrackedLink>
          </p>
          <p className="mt-3">
            You can also reach us through the <Link href="/contact-us" className="text-accent hover:underline">contact page</Link>,
            read <Link href="/about-us" className="text-accent hover:underline">about Orbit Training Center</Link>, or return to{' '}
            <Link href="/courses" className="text-accent hover:underline">all courses</Link>.
          </p>
        </div>
      </section>
      <OrbitFactsSection />
    </main>
  );
}
