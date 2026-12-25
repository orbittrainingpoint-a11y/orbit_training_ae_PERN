import Image from 'next/image';
import Link from 'next/link';
import { getCourses, getCourseTranslations } from '../lib/api';
import { getBusinessInfo, whatsappHref } from '../lib/business';
import { groupArabicCourses } from '../lib/arabic';
import TrackedLink from './TrackedLink';
import EnglishVersionLink from './EnglishVersionLink';

/**
 * Header for the /ar pages: Arabic labels, right-to-left, and a courses menu that links the
 * Arabic course pages to each other (until now they were linked only from their English twins).
 * Pages without an Arabic version (about, contact, corporate) link to the English page.
 */
export default async function ArabicHeader() {
  const [rows, courses, biz] = await Promise.all([
    getCourseTranslations('ar').catch(() => []),
    getCourses().catch(() => []),
    getBusinessInfo(),
  ]);
  const groups = groupArabicCourses(rows, courses);
  const wa = whatsappHref(biz);

  const coursesMenu = (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {groups.map((g) => (
        <div key={g.key}>
          <Link href={`/ar/courses#${g.key}`} className="font-mono text-xs text-accent tracking-wide hover:underline">{g.label}</Link>
          <ul className="mt-2 space-y-1.5 text-sm text-neutral">
            {/* Every Arabic course, not the first 8 per group: 14 of 53 were missing from the menu. */}
            {g.items.map((r) => (
              <li key={r.slug}><Link href={`/ar/courses/${r.slug}`} className="hover:text-accent">{r.name}</Link></li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );

  return (
    <header dir="rtl" className="border-b border-secondary/40 sticky top-0 bg-background/95 backdrop-blur z-50">
      <div className="container-boxed flex items-center gap-6 py-3.5">
        <Link href="/ar/courses" className="flex items-center shrink-0">
          <Image src="/logo.png" alt="مركز أوربت للتدريب" width={140} height={50} priority />
        </Link>

        <nav aria-label="القائمة الرئيسية" className="hidden lg:flex flex-1 items-center justify-center gap-8 text-neutral">
          <Link href="/ar/courses" className="nav-link">الرئيسية</Link>
          <details className="relative group">
            <summary className="nav-link cursor-pointer list-none">الدورات</summary>
            <div className="absolute top-full mt-3 -translate-x-1/2 left-1/2 w-[min(900px,90vw)] surface-card shadow-card p-6 max-h-[70vh] overflow-y-auto">
              {coursesMenu}
              <Link href="/ar/courses" className="inline-block mt-5 text-sm text-accent hover:underline">جميع الدورات باللغة العربية</Link>
            </div>
          </details>
          <Link href="/for-corporate" hrefLang="en" className="nav-link">للشركات</Link>
          <Link href="/about-us" hrefLang="en" className="nav-link">من نحن</Link>
          <Link href="/contact-us" hrefLang="en" className="nav-link">اتصل بنا</Link>
          <EnglishVersionLink className="nav-link font-mono text-xs" />
        </nav>

        <TrackedLink type="whatsapp" label="header_ar" href={wa} className="hidden lg:inline-flex btn-accent font-mono text-xs px-4 py-2 shrink-0">
          تواصل عبر واتساب
        </TrackedLink>

        {/* Mobile: one disclosure with the same links (no client JavaScript needed). */}
        <details className="lg:hidden ms-auto">
          <summary className="list-none cursor-pointer border border-secondary/40 rounded-button px-3 py-2 text-sm">القائمة</summary>
          <div className="absolute inset-x-0 top-full bg-background border-b border-secondary/40 p-5 max-h-[75vh] overflow-y-auto">
            <ul className="space-y-3 text-neutral mb-6">
              <li><Link href="/ar/courses" className="hover:text-accent">الرئيسية: جميع الدورات بالعربية</Link></li>
              <li><Link href="/for-corporate" hrefLang="en" className="hover:text-accent">للشركات</Link></li>
              <li><Link href="/about-us" hrefLang="en" className="hover:text-accent">من نحن</Link></li>
              <li><Link href="/contact-us" hrefLang="en" className="hover:text-accent">اتصل بنا</Link></li>
              <li><EnglishVersionLink className="hover:text-accent" /></li>
              <li><TrackedLink type="whatsapp" label="header_ar_mobile" href={wa} className="text-accent">تواصل عبر واتساب</TrackedLink></li>
            </ul>
            {coursesMenu}
          </div>
        </details>
      </div>
    </header>
  );
}
