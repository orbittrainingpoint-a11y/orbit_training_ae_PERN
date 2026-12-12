import Image from 'next/image';
import Link from 'next/link';
import { getCourses } from '../lib/api';
import LeadCaptureModal from './LeadCaptureModal';
import TrackedLink from './TrackedLink';
import CourseSearch from './CourseSearch';
import { getBusinessInfo, socialLinks, whatsappHref } from '../lib/business';

function WhatsAppIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path d="M12 3C7.03 3 3 7.03 3 12c0 1.74.5 3.37 1.37 4.76L3 21l4.38-1.32A8.96 8.96 0 0 0 12 21c4.97 0 9-4.03 9-9s-4.03-9-9-9Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M8.7 9.3c.2-.5.5-.5.8-.5h.5c.2 0 .4.1.5.4l.6 1.4c.1.2 0 .4-.1.6l-.5.5c-.1.2-.1.3 0 .5.6 1.1 1.6 2 2.7 2.6.2.1.4.1.5 0l.5-.5c.2-.1.4-.2.6-.1l1.4.6c.3.1.4.3.4.5v.5c0 .3 0 .7-.6.9-.6.2-1.8.4-3.5-1.3-1.7-1.6-2-2.8-1.9-3.4Z" fill="currentColor" />
    </svg>
  );
}

function DemoIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <rect x="3.5" y="5" width="17" height="15" rx="2" stroke="currentColor" strokeWidth="1.6" />
      <path d="M3.5 9.5h17M8 3v3M16 3v3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M9.5 13.2l2 1.3 3-3.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const POPULAR_RIGHT_NOW_SLUGS = [
  'autocad-electrical-course',
  'microsoft-office-advance-course',
  'revit-bim-training-course',
  'quantity-surveying-course',
  'cctv-training-in-dubai',
];

export default async function Footer() {
  const [courses, biz] = await Promise.all([getCourses().catch(() => []), getBusinessInfo()]);
  const waUrl = whatsappHref(biz);
  const popular = courses.slice(0, 6);
  const bySlug = Object.fromEntries(courses.map((c) => [c.slug, c]));
  const popularRightNow = POPULAR_RIGHT_NOW_SLUGS.map((slug) => bySlug[slug]).filter(Boolean);

  return (
    <footer className="border-t border-secondary/40 mt-20 pb-[calc(74px+env(safe-area-inset-bottom))] lg:pb-0">
      <div className="container-boxed py-12 grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Image src="/logo.png" alt="Orbit Training Center" width={161} height={58} className="mb-3" />
          <p className="text-neutral text-sm">Get started now and take advantage of Free Demo and Free Consultation with Experts</p>
          <TrackedLink type="whatsapp" label="footer_top" href={waUrl} className="btn-accent mt-4 inline-block">
            WhatsApp Us
          </TrackedLink>
          <div className="mt-6">
            <div className="font-mono text-xs text-accent mb-2 tracking-wide">ACCEPTED PAYMENT</div>
            <Image
              src="/payment/accepted-payment-methods.png"
              alt="Accepted payment methods: tabby, tamara, MasterCard, VISA, AMEX, UnionPay"
              width={264}
              height={98}
              className="w-auto h-auto max-w-[220px]"
            />
          </div>
        </div>

        <div>
          <div className="font-mono text-xs text-accent mb-3 tracking-wide">POPULAR COURSES</div>
          <ul className="space-y-2 text-sm text-neutral">
            {popular.map((c) => (
              <li key={c.id}>
                <Link href={`/courses/${c.slug}`} className="hover:text-accent">{c.name}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <div className="font-mono text-xs text-accent mb-3 tracking-wide">QUICK LINKS</div>
          <ul className="space-y-2 text-sm text-neutral">
            <li><Link href="/career" className="hover:text-accent">Career</Link></li>
            <li><Link href="/trainers" className="hover:text-accent">Our Trainers</Link></li>
            <li><Link href="/about-us" className="hover:text-accent">About Us</Link></li>
            <li><Link href="/contact-us" className="hover:text-accent">Contact Us</Link></li>
            <li><a href="/sitemap.xml" className="hover:text-accent">Sitemap</a></li>
          </ul>

          <div className="font-mono text-xs text-accent mb-3 mt-6 tracking-wide">RESOURCES</div>
          <ul className="space-y-2 text-sm text-neutral">
            <li><Link href="/courses" className="hover:text-accent">Our Courses</Link></li>
            <li><Link href="/blog" className="hover:text-accent">Our Blogs</Link></li>
            <li><Link href="/#faq" className="hover:text-accent">Orbit FAQ</Link></li>
            {/* The real category hubs — the old ?category= query links left both hub pages orphaned. */}
            <li><Link href="/engineering-courses" className="hover:text-accent">Engineering Courses</Link></li>
            <li><Link href="/computer-and-it-training" className="hover:text-accent">Computer and IT Programs</Link></li>
            <li><Link href="/news" className="hover:text-accent">Industry News</Link></li>
            <li><Link href="/software" className="hover:text-accent">Software Updates</Link></li>
            <li><Link href="/ar/courses" hrefLang="ar" lang="ar" className="hover:text-accent">الدورات باللغة العربية</Link></li>
          </ul>
        </div>

        <div>
          <div className="font-mono text-xs text-accent mb-3 tracking-wide">POPULAR RIGHT NOW</div>
          <ul className="space-y-2 text-sm text-neutral">
            {popularRightNow.map((c) => (
              <li key={c.id}>
                <Link href={`/courses/${c.slug}`} className="hover:text-accent">{c.name} Course in Dubai</Link>
              </li>
            ))}
          </ul>

          <div className="font-mono text-xs text-accent mb-3 mt-6 tracking-wide">FOLLOW US</div>
          <div className="flex flex-wrap gap-3 text-sm text-neutral">
            {socialLinks(biz).map((l) => (
              <a key={l.label} href={l.url} target="_blank" rel="noopener noreferrer" className="hover:text-accent">{l.label}</a>
            ))}
          </div>
        </div>
      </div>

      <div className="container-boxed text-xs text-neutral/70 py-4 border-t border-secondary/20 text-center font-mono">
        <p>KHDA Certified Training Center | Autodesk Certified Training Partner (via Certiport)</p>
        <p className="mt-1">Licensed and regulated by Dubai&apos;s Knowledge and Human Development Authority</p>
        <p className="mt-2">&copy; {new Date().getFullYear()} Orbit Training Center. All rights reserved. <Link href="/privacy-policy" className="hover:text-accent underline">Privacy Policy</Link></p>
      </div>

      {/* Mobile sticky bottom bar: bigger tap targets, icon + label per item, plus a course search with live suggestions */}
      <div className="fixed bottom-0 left-0 right-0 z-40 pb-[env(safe-area-inset-bottom)] bg-card border-t border-secondary/40 grid grid-cols-3 lg:hidden shadow-[0_-4px_16px_rgba(0,0,0,0.35)]">
        <CourseSearch triggerClassName="flex flex-col items-center justify-center gap-1 py-2.5 text-neutral text-[11px] font-medium border-r border-secondary/40 active:bg-white/5" />
        <TrackedLink
          type="whatsapp"
          label="mobile_sticky_bar"
          href={waUrl}
          className="flex flex-col items-center justify-center gap-1 py-2.5 text-accent text-[11px] font-medium border-r border-secondary/40 active:bg-white/5"
        >
          <WhatsAppIcon className="w-5 h-5" />
          WhatsApp
        </TrackedLink>
        <LeadCaptureModal
          trigger={(
            <>
              <DemoIcon className="w-5 h-5" />
              <span>Free Demo</span>
            </>
          )}
          triggerClassName="flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-medium w-full h-full active:bg-white/5"
          heading="Book Free Demo"
          source="demo:mobile-bar"
          submitLabel="Book Now"
          showDemoDate
        />
      </div>
    </footer>
  );
}
