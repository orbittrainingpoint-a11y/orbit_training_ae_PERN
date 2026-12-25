function ShieldIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5 text-accent shrink-0">
      <path d="M12 2l8 3v6c0 5-3.4 8.7-8 11-4.6-2.3-8-6-8-11V5l8-3z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M8.5 12l2.4 2.4L15.5 9.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

import { getBusinessInfo, whatsappHref } from '../lib/business';
import TrackedLink from './TrackedLink';

// Google Maps opens the centre's own Business Profile, where its real student reviews are
// listed. The page links to them rather than quoting reviews it cannot verify.
const GOOGLE_REVIEWS_URL = 'https://www.google.com/maps/search/?api=1&query=Orbit+Training+Center+Al+Barsha+Dubai';

export default async function CourseTrustStatement({ courseLabel, studyLabel }) {
  const biz = await getBusinessInfo();
  return (
    <div className="container-boxed pb-16 lg:pb-20 space-y-6">
      {studyLabel && (
        <section className="surface-card px-6 py-5">
          <h2 className="mb-1.5 font-semibold text-lg">Where to Study {studyLabel} in Dubai</h2>
          <p className="text-neutral text-sm leading-relaxed">
            Orbit Training Center, {biz.street}, {biz.locality}, Dubai, near Insurance Market Metro Station. Learners in
            Abu Dhabi, Sharjah and the other emirates can join the same classes live online. Call{' '}
            <TrackedLink type="call" label="course_trust_phone" href={`tel:${biz.phone}`} className="text-accent hover:underline">{biz.phoneDisplay}</TrackedLink> or email{' '}
            <a href={`mailto:${biz.email}`} className="text-accent hover:underline">{biz.email}</a>.
          </p>
        </section>
      )}
      <div className="surface-card flex gap-4 px-6 py-5">
        <span className="icon-tile mt-0.5"><ShieldIcon /></span>
        <div>
          <p className="mb-1.5 font-semibold text-base">Certified Training You Can Trust</p>
          <p className="text-neutral text-sm leading-relaxed">
            Orbit Training Center is a <strong className="text-foreground">KHDA-approved training center</strong>, licensed by
            Dubai&apos;s Knowledge and Human Development Authority. We are also an{' '}
            <strong className="text-foreground">Autodesk testing center</strong>, offering official Autodesk
            Certification exams through Certiport for our Autodesk software courses, alongside other vendor-recognized
            certifications.
          </p>
          <p className="text-neutral text-sm leading-relaxed mt-2">
            Questions about the {courseLabel || 'course'}? Call or WhatsApp us on{' '}
            <TrackedLink type="whatsapp" label="course_trust_whatsapp" href={whatsappHref(biz)} className="text-accent hover:underline">{biz.phoneDisplay}</TrackedLink>, or read what past
            students say in our{' '}
            <a href={GOOGLE_REVIEWS_URL} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">Google reviews</a>.
          </p>
        </div>
      </div>
    </div>
  );
}
