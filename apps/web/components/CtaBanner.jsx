import LeadCaptureModal from './LeadCaptureModal';
import TrackedLink from './TrackedLink';

export default function CtaBanner({ whatsappUrl = 'https://wa.me/971582274991' }) {
  return (
    <section className="container-boxed py-16 lg:py-20">
      <div className="corner relative overflow-hidden rounded-image border border-accent/30 px-6 py-14 sm:px-14 text-center">
        <div
          className="absolute inset-0 pointer-events-none"
          style={{ background: 'radial-gradient(circle at 50% 0%, rgba(84,202,132,0.25) 0%, rgba(84,202,132,0) 60%)' }}
        />
        <div className="relative max-w-2xl mx-auto">
          <h2 className="text-2xl lg:text-3xl font-semibold">
            Ready to Build a <span className="text-accent">Career-Ready Skill?</span>
          </h2>
          <p className="text-neutral mt-4">
            Book a free demo session and meet your trainer before you commit to anything &mdash;
            no cost, no obligation.
          </p>
          <div className="flex flex-wrap justify-center gap-4 mt-8">
            <LeadCaptureModal
              trigger="Book Your Free Demo"
              triggerClassName="btn-solid"
              heading="Book Free Demo"
              source="demo:cta-banner"
              submitLabel="Book Now"
              showDemoDate
            />
            <TrackedLink type="whatsapp" label="cta_banner" href={whatsappUrl} className="btn-accent">WhatsApp Us</TrackedLink>
          </div>
        </div>
      </div>
    </section>
  );
}
