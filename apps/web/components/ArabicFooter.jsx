import Image from 'next/image';
import Link from 'next/link';
import { getCourses, getCourseTranslations } from '../lib/api';
import { getBusinessInfo, socialLinks, whatsappHref, fullAddress } from '../lib/business';
import { groupArabicCourses } from '../lib/arabic';
import TrackedLink from './TrackedLink';
import LeadCaptureModal from './LeadCaptureModal';
import EnglishVersionLink from './EnglishVersionLink';

// Footer for the /ar pages: Arabic labels and links between the Arabic course pages.
export default async function ArabicFooter() {
  const [rows, courses, biz] = await Promise.all([
    getCourseTranslations('ar').catch(() => []),
    getCourses().catch(() => []),
    getBusinessInfo(),
  ]);
  const wa = whatsappHref(biz);
  const groups = groupArabicCourses(rows, courses);
  // One course from each category first, so the footer spans every field.
  const featured = [...groups.map((g) => g.items[0]), ...groups.flatMap((g) => g.items.slice(1))].filter(Boolean).slice(0, 8);

  return (
    <footer dir="rtl" className="border-t border-secondary/40 mt-20 pb-[calc(74px+env(safe-area-inset-bottom))] lg:pb-0">
      <div className="container-boxed py-12 grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Image src="/logo.png" alt="مركز أوربت للتدريب" width={161} height={58} className="mb-3" />
          <p className="text-neutral text-sm leading-loose">
            ابدأ الآن واحصل على جلسة تجريبية واستشارة مجانية مع مدربين متخصصين في مركز أوربت للتدريب في دبي.
          </p>
          <TrackedLink type="whatsapp" label="footer_ar" href={wa} className="btn-accent mt-4 inline-block">تواصل عبر واتساب</TrackedLink>
          <p className="text-neutral text-xs mt-4 leading-loose">
            العنوان: <span dir="ltr">{fullAddress(biz)}</span><br />
            الهاتف: <TrackedLink type="call" label="footer_ar_phone" href={`tel:${biz.phone}`} dir="ltr" className="hover:text-accent">{biz.phoneDisplay}</TrackedLink>
          </p>
        </div>

        <div>
          <div className="font-mono text-xs text-accent mb-3 tracking-wide">دورات مختارة بالعربية</div>
          <ul className="space-y-2 text-sm text-neutral">
            {featured.map((r) => (
              <li key={r.slug}><Link href={`/ar/courses/${r.slug}`} className="hover:text-accent">{r.name}</Link></li>
            ))}
          </ul>
        </div>

        <div>
          <div className="font-mono text-xs text-accent mb-3 tracking-wide">مجالات التدريب</div>
          <ul className="space-y-2 text-sm text-neutral">
            {groups.map((g) => (
              <li key={g.key}><Link href={`/ar/courses#${g.key}`} className="hover:text-accent">{g.label}</Link></li>
            ))}
            <li><Link href="/ar/courses" className="hover:text-accent">جميع الدورات باللغة العربية</Link></li>
          </ul>
        </div>

        <div>
          <div className="font-mono text-xs text-accent mb-3 tracking-wide">روابط سريعة</div>
          <ul className="space-y-2 text-sm text-neutral">
            <li><Link href="/courses" hrefLang="en" className="hover:text-accent">جميع الدورات (بالإنجليزية)</Link></li>
            <li><Link href="/trainers" hrefLang="en" className="hover:text-accent">فريق المدربين</Link></li>
            <li><Link href="/about-us" hrefLang="en" className="hover:text-accent">من نحن</Link></li>
            <li><Link href="/contact-us" hrefLang="en" className="hover:text-accent">اتصل بنا</Link></li>
            <li><Link href="/career" hrefLang="en" className="hover:text-accent">الوظائف</Link></li>
            <li><EnglishVersionLink className="hover:text-accent" /></li>
          </ul>
          <div className="font-mono text-xs text-accent mb-3 mt-6 tracking-wide">تابعنا</div>
          <div className="flex flex-wrap gap-3 text-sm text-neutral">
            {socialLinks(biz).map((l) => (
              <a key={l.label} href={l.url} target="_blank" rel="noopener noreferrer" className="hover:text-accent">{l.label}</a>
            ))}
          </div>
        </div>
      </div>

      <div className="container-boxed text-xs text-neutral/70 py-4 border-t border-secondary/20 text-center">
        <p>مركز تدريب معتمد من هيئة المعرفة والتنمية البشرية (KHDA) في دبي، ومركز اختبار أوتوديسك (عبر Certiport)</p>
        <p className="mt-2">© {new Date().getFullYear()} مركز أوربت للتدريب. جميع الحقوق محفوظة. <Link href="/privacy-policy" hrefLang="en" className="hover:text-accent underline">سياسة الخصوصية</Link></p>
      </div>

      {/* Mobile bottom bar, as on the English pages but in Arabic. */}
      <div className="fixed bottom-0 left-0 right-0 z-40 pb-[env(safe-area-inset-bottom)] bg-card border-t border-secondary/40 grid grid-cols-3 lg:hidden shadow-[0_-4px_16px_rgba(0,0,0,0.35)]">
        <Link href="/ar/courses" className="flex flex-col items-center justify-center gap-1 py-2.5 text-neutral text-[12px] font-medium border-e border-secondary/40">الدورات</Link>
        <TrackedLink type="whatsapp" label="mobile_sticky_bar_ar" href={wa} className="flex flex-col items-center justify-center gap-1 py-2.5 text-accent text-[12px] font-medium border-e border-secondary/40">واتساب</TrackedLink>
        <LeadCaptureModal
          trigger={<span>جلسة تجريبية مجانية</span>}
          triggerClassName="flex flex-col items-center justify-center gap-1 py-2.5 text-[12px] font-medium w-full h-full"
          heading="حجز جلسة تجريبية مجانية"
          source="demo:mobile-bar-ar"
          submitLabel="احجز الآن"
          showDemoDate
        />
      </div>
    </footer>
  );
}
