import Image from 'next/image';
import Link from 'next/link';
import { getCategories, getCourses } from '../lib/api';
import MobileNav from './MobileNav';
import CoursesMegaMenu from './CoursesMegaMenu';
import TrackedLink from './TrackedLink';
import { getBusinessInfo, whatsappHref } from '../lib/business';

function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
      <path d="M12 2a10 10 0 00-8.5 15.2L2 22l4.9-1.5A10 10 0 1012 2zm0 18.1a8.1 8.1 0 01-4.1-1.1l-.3-.2-3 .9.9-2.9-.2-.3A8.1 8.1 0 1112 20.1zm4.5-6.1c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.6.1-.2.3-.6.8-.8 1-.1.1-.3.2-.6.1-.2-.1-1-.4-1.9-1.2-.7-.6-1.2-1.4-1.3-1.7-.1-.2 0-.4.1-.5l.4-.5c.1-.1.2-.3.2-.4.1-.1.1-.3 0-.4-.1-.1-.6-1.4-.8-1.9-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.2.3-1 1-1 2.3 0 1.4 1 2.7 1.1 2.9.1.2 2 3 4.7 4.2.7.3 1.2.5 1.6.6.7.2 1.3.2 1.8.1.5-.1 1.4-.6 1.6-1.1.2-.5.2-1 .1-1.1-.1-.1-.2-.2-.5-.3z" />
    </svg>
  );
}

export default async function Header() {
  const [categories, courses, biz] = await Promise.all([
    getCategories().catch(() => []),
    getCourses().catch(() => []),
    getBusinessInfo(),
  ]);

  return (
    <header className="border-b border-secondary/40 sticky top-0 bg-background/95 backdrop-blur z-50">
      {/* relative: the Courses mega menu is positioned against this full-width row (see CoursesMegaMenu). */}
      <div className="container-boxed relative flex items-center gap-6 py-3.5">
        <Link href="/" className="flex items-center shrink-0">
          <Image src="/logo.png" alt="Orbit Training Center" width={140} height={50} priority />
        </Link>

        <TrackedLink
          type="whatsapp"
          label="header_mobile"
          href={whatsappHref(biz)}
          className="lg:hidden flex items-center gap-2 border border-accent text-accent rounded-button px-3 py-2 text-xs font-semibold font-mono ml-auto"
        >
          <WhatsAppIcon />
          WhatsApp
        </TrackedLink>
        <MobileNav categories={categories} whatsappUrl={whatsappHref(biz)} />

        <nav className="hidden lg:flex flex-1 items-center justify-center gap-9 text-neutral">
          <Link href="/" className="nav-link">Home</Link>
          <CoursesMegaMenu courses={courses} />
          <Link href="/for-corporate" className="nav-link">For Corporate</Link>
          <Link href="/about-us" className="nav-link">About Us</Link>
          <Link href="/contact-us" className="nav-link">Contact Us</Link>
          {/* Arabic course list (links all Arabic course pages) from every English page. */}
          <Link href="/ar/courses" hrefLang="ar" lang="ar" className="nav-link">العربية</Link>
        </nav>

        <TrackedLink
          type="whatsapp"
          label="header_desktop"
          href={whatsappHref(biz)}
          className="hidden lg:inline-flex items-center gap-2 btn-accent font-mono text-xs px-4 py-2 shrink-0"
        >
          <WhatsAppIcon />
          WhatsApp Now
        </TrackedLink>
      </div>
    </header>
  );
}
