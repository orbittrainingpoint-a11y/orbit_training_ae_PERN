import Link from 'next/link';
import { notFound } from 'next/navigation';
import { IBM_Plex_Sans_Arabic } from 'next/font/google';
import { getCourseTranslation, getCourseTranslations } from '../../../../lib/api';
import {
  buildJsonLd, breadcrumbSchema, courseSchema, faqSchema, pageOpenGraph,
} from '../../../../lib/seo';
import JsonLd from '../../../../components/JsonLd';
import FaqAccordion from '../../../../components/FaqAccordion';
import LeadForm from '../../../../components/LeadForm';
import LeadCaptureModal from '../../../../components/LeadCaptureModal';
import ReadMoreSection from '../../../../components/ReadMoreSection';
import CoursePath from '../../../../components/CoursePath';
import { coursePage, coursePath } from '../../../../lib/courseIntro';
import { getBusinessInfo, whatsappHref } from '../../../../lib/business';
import { CATEGORY_AR, trainerAr } from '../../../../lib/arabic';
import { decodeEntities, toParagraphs, toPlainText } from '../../../../lib/safeHtml';
import CourseViewTracker from '../../../../components/CourseViewTracker';
import TrackedLink from '../../../../components/TrackedLink';

/**
 * Arabic mirror of a course page (Phase 2, migrated from the WordPress "-ar-src" posts).
 * Translated text comes from CourseTranslation; images, trainers, related courses, mode and
 * price are shared with the English course. The root layout is English, so this page marks
 * its own content lang="ar" dir="rtl".
 */

const arabicFont = IBM_Plex_Sans_Arabic({
  subsets: ['arabic'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
});

export const revalidate = 3600;

export async function generateStaticParams() {
  const rows = await getCourseTranslations('ar').catch(() => []);
  return (rows || []).map((r) => ({ slug: r.slug }));
}

const languageAlternates = (slug) => ({
  en: `/courses/${slug}`,
  ar: `/ar/courses/${slug}`,
  'x-default': `/courses/${slug}`,
});

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const data = await getCourseTranslation(slug, 'ar');
  if (!data) return {};
  const { course, translation: t } = data;
  return {
    title: { absolute: t.metaTitle || `${t.name} – Orbit Training` },
    description: t.metaDescription || t.webDescription || undefined,
    keywords: t.metaKeywords || undefined,
    alternates: { canonical: `/ar/courses/${slug}`, languages: languageAlternates(slug) },
    twitter: {
      card: 'summary_large_image',
      title: t.metaTitle || `${t.name} – Orbit Training`,
      description: t.metaDescription || t.webDescription || undefined,
      ...(course.ogImage ? { images: [course.ogImage.url] } : {}),
    },
    openGraph: pageOpenGraph({
      url: `/ar/courses/${slug}`,
      locale: 'ar_AE',
      images: course.ogImage
        ? [{ url: course.ogImage.url, width: course.ogImage.width || undefined, height: course.ogImage.height || undefined, alt: t.name }]
        : undefined,
    }),
  };
}

// Arabic answer-first summary built from the translation's own facts (see the English page).
function arabicSummary(t, trainers) {
  // Only real hours / modules figures (see the English page).
  const hours = /ساع|hour/i.test(t.hours || '') ? (t.hours || '').match(/[\d٠-٩]+(?:\s*[–-]\s*[\d٠-٩]+)?/)?.[0] : null;
  const modules = /وحد|module/i.test(t.modules || '') ? (t.modules || '').match(/[\d٠-٩]+/)?.[0] : null;
  const cert = t.certificateType ? t.certificateType.replace(/[.。]$/, '') : 'شهادة معتمدة من هيئة المعرفة والتنمية البشرية (KHDA)';
  const names = trainers.map((tr) => tr.nameAr).join(' و');
  return [
    `${t.name}${/دبي/.test(t.name) ? '' : ' في دبي'} من مركز أوربت للتدريب هي برنامج تدريبي عملي بإشراف مدرب محترف`,
    hours ? ` مدته ${hours} ساعة` : '',
    modules ? ` ويضم ${modules} وحدة تدريبية` : '',
    names ? `، يقدّمه ${names}` : '',
    '. تُقدَّم الدروس حضورياً في مركزنا في البرشاء 1 بدبي أو أونلاين بشكل مباشر، في أيام الأسبوع أو عطلة نهاية الأسبوع',
    `، ويحصل المتدرب بعد إتمام الدورة على ${cert}.`,
  ].join('');
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="w-5 h-5 text-accent shrink-0 mt-0.5">
      <circle cx="10" cy="10" r="9" stroke="currentColor" strokeWidth="1.5" />
      <path d="M6 10.5l2.5 2.5L14 7.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Chip({ children }) {
  return (
    <span className="flex items-center gap-2 border border-secondary/35 rounded-button px-4 py-2">
      <span className="w-2 h-2 rounded-full bg-accent shrink-0" />
      {children}
    </span>
  );
}

export default async function ArabicCoursePage({ params }) {
  const { slug } = await params;
  const [data, biz] = await Promise.all([getCourseTranslation(slug, 'ar'), getBusinessInfo()]);
  if (!data) notFound();
  const { course, translation: t } = data;
  const path = `/ar/courses/${slug}`;

  const curriculum = Array.isArray(t.curriculum) ? t.curriculum : [];
  const faqs = Array.isArray(t.faqs) ? t.faqs : [];

  // Related courses link to their Arabic page when one exists, else the English page.
  const arRows = await getCourseTranslations('ar').catch(() => []);
  const arNames = Object.fromEntries((arRows || []).map((r) => [r.slug, r.name]));
  const related = (course.relatedCourses || []).slice(0, 6);

  // Who teaches comes from the English course, so both languages always name the same trainer.
  const trainers = (course.trainers || []).map(trainerAr);

  const jsonLd = buildJsonLd([
    breadcrumbSchema([
      { name: 'الرئيسية', path: '/' },
      { name: 'الدورات', path: '/ar/courses' },
      { name: t.name, path },
    ]),
    courseSchema(
      {
        ...course,
        name: t.name,
        webDescription: t.webDescription,
        heroDescription: t.heroDescription,
        trainers: trainers.map((tr) => ({ ...tr, name: tr.nameAr })),
      },
      { path, inLanguage: 'ar' },
    ),
    faqSchema(faqs),
  ]);

  const webParagraphs = toParagraphs(t.webDescription);

  return (
    <main lang="ar" dir="rtl" className={`pb-16 ${arabicFont.className}`}>
      <JsonLd data={jsonLd} />
      <CourseViewTracker
        contentName={t.name}
        contentCategory={CATEGORY_AR[course.category?.slug] || course.category?.name}
        contentIds={slug}
      />

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-secondary/25">
        <div className="absolute inset-0 bg-grid-fade pointer-events-none" />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{ background: 'radial-gradient(circle at top center, rgba(84,202,132,0.2) 0%, rgba(84,202,132,0) 55%)' }}
        />
        <div className="container-boxed relative py-10 lg:py-20 grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-10">
          <div className="text-center lg:text-start">
            <nav className="flex flex-wrap items-center justify-center lg:justify-start gap-2 text-xs text-neutral mb-6">
              <Link href="/" className="hover:text-accent transition-colors">الرئيسية</Link>
              <span className="text-secondary">/</span>
              <Link href="/ar/courses" className="hover:text-accent transition-colors">الدورات</Link>
              <span className="text-secondary">/</span>
              <Link href={`/courses/${slug}`} hrefLang="en" lang="en" className="hover:text-accent transition-colors">English</Link>
            </nav>
            <span className="eyebrow">انضم إلى ورش العمل المجانية</span>
            <h1 className="mt-6 text-3xl sm:text-4xl lg:text-5xl font-semibold leading-[1.3] max-w-2xl mx-auto lg:mx-0">{t.name.replace(/\s+في دبي\s*$/, '')}</h1>
            {coursePage(slug).arTagline && (
              <p className="mt-3 text-accent text-lg sm:text-xl font-medium max-w-2xl mx-auto lg:mx-0 leading-relaxed">{coursePage(slug).arTagline}</p>
            )}
            <p className="mt-5 text-neutral text-lg max-w-xl mx-auto lg:mx-0 leading-loose">{arabicSummary(t, trainers)}</p>
            {t.heroDescription && (
              <p className="mt-4 text-neutral max-w-xl mx-auto lg:mx-0 leading-loose">{toPlainText(t.heroDescription)}</p>
            )}
            <div className="flex flex-wrap justify-center lg:justify-start gap-3 mt-8 mb-2 text-sm text-neutral">
              {t.hours && <Chip>{t.hours}</Chip>}
              {t.modules && <Chip>{t.modules}</Chip>}
              {t.certificateType && <Chip>{t.certificateType}</Chip>}
            </div>
            <div className="flex flex-wrap justify-center lg:justify-start gap-4 mt-5">
              <LeadCaptureModal
                trigger="حمّل الكتيب التعريفي"
                triggerClassName="btn-solid"
                heading="حمّل الكتيب التعريفي"
                courseId={course.id}
                courseName={course.name}
                source={`brochure:${course.name} (ar)`}
                submitLabel="حمّل الآن"
              />
              <LeadCaptureModal
                trigger="احجز عرضاً تجريبياً مجانياً"
                triggerClassName="btn-accent"
                heading="احجز عرضاً تجريبياً مجانياً"
                courseId={course.id}
                courseName={course.name}
                source={`demo:${course.name} (ar)`}
                submitLabel="احجز الآن"
                showDemoDate
              />
            </div>
          </div>

          <div id="book-demo" className="surface-card shadow-card p-6 h-fit lg:sticky lg:top-24 scroll-mt-24">
            <p className="font-semibold text-lg mb-1">احجز <span className="text-accent">العرض التجريبي المجاني</span></p>
            <p className="text-neutral text-sm mb-4">بدون تكلفة. بدون التزام. إجابات حقيقية فقط.</p>
            <LeadForm courseId={course.id} courseName={course.name} submitLabel="احجز الآن" showDemoDate />
          </div>
        </div>
      </section>

      {/* Overview */}
      {webParagraphs.length > 0 && (
        <section className="container-boxed py-16 lg:py-20">
          <span className="eyebrow">نظرة عامة</span>
          <h2 className="mt-5 text-2xl lg:text-3xl font-semibold leading-snug max-w-3xl">
            لماذا تختار <span className="text-accent">هذه الدورة</span>؟
          </h2>
          <div className="mt-5 max-w-3xl">
            {webParagraphs.map((para, i) => (
              // eslint-disable-next-line react/no-array-index-key
              <p key={i} className="text-neutral mb-4 leading-loose">{para}</p>
            ))}
          </div>
        </section>
      )}

      {/* At a glance — every value comes from the translation record or applies to all courses */}
      <section className="container-boxed pb-16 lg:pb-20">
        <h2 className="text-2xl lg:text-3xl font-semibold mb-6">الدورة في لمحة</h2>
        <div className="surface-card overflow-x-auto max-w-3xl">
          <table className="w-full text-sm text-start">
            <tbody className="divide-y divide-secondary/20">
              {[
                t.hours && ['مدة الدورة', t.hours],
                t.modules && ['عدد الوحدات', t.modules],
                ['الشهادة', t.certificateType || 'شهادة معتمدة من هيئة المعرفة والتنمية البشرية (KHDA)'],
                ['طريقة الدراسة', 'حضورياً في مركزنا في دبي أو أونلاين بشكل مباشر'],
                ['المواعيد', 'دفعات صباحية ومسائية وفي عطلة نهاية الأسبوع'],
                ['الجلسة التجريبية', 'مجانية قبل التسجيل'],
              ].filter(Boolean).map(([k, v]) => (
                <tr key={k}>
                  <th scope="row" className="py-3 px-5 font-medium text-foreground whitespace-nowrap w-1/3">{k}</th>
                  <td className="py-3 px-5 text-neutral">{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Curriculum */}
      {curriculum.length > 0 && (
        <section className="container-boxed pb-16 lg:pb-20">
          <h2 className="bg-accent text-background font-semibold text-base rounded-button px-6 py-3.5 mb-6">
            ماذا ستتعلم في {t.name}؟
          </h2>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {curriculum.map((item, i) => (
              // eslint-disable-next-line react/no-array-index-key
              <li key={i} className="surface-card flex gap-3 text-sm text-neutral px-4 py-3.5">
                <CheckIcon />
                <span>{decodeEntities(item.text)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Trainer */}
      {trainers.length > 0 && (
        <section className="container-boxed py-16 lg:py-20 border-t border-secondary/20">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="eyebrow">تعرّف على مدربك</span>
            <h2 className="mt-5 text-2xl lg:text-3xl font-semibold">
              تعرّف على <span className="text-accent">مدربك</span>
            </h2>
          </div>
          <div className="space-y-6 max-w-3xl mx-auto">
            {trainers.map((tr) => (
              <div key={tr.id || tr.slug} className="surface-card p-6 lg:p-8 flex flex-col sm:flex-row items-center sm:items-start gap-6">
                {tr.photo?.url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={tr.photo.url} alt={tr.nameAr} loading="lazy" className="w-28 h-28 rounded-full object-cover border border-secondary/40" />
                ) : (
                  <span className="w-28 h-28 shrink-0 rounded-full border border-accent/40 flex items-center justify-center text-4xl font-semibold text-accent">{tr.nameAr.trim()[0]}</span>
                )}
                <div className="text-center sm:text-start">
                  <p className="text-xl font-semibold">{tr.nameAr}</p>
                  {tr.descAr && <p className="text-neutral mt-3 leading-loose">{tr.descAr}</p>}
                  {tr.slug && (
                    <Link href={`/trainers/${tr.slug}`} hrefLang="en" className="btn-accent mt-4 inline-block">الملف التعريفي الكامل (بالإنجليزية)</Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="container-boxed py-16 lg:py-20 border-t border-secondary/20 space-y-16 lg:space-y-20">
        <ReadMoreSection
          label="تفاصيل الدورة"
          html={[t.fullDescription1, t.fullDescription2].filter(Boolean).join('\n')}
          text={{ fig: 'الشكل 05 — بالتفصيل', eyebrow: 'بالتفصيل', suffix: '', more: 'اقرأ المزيد', less: 'عرض أقل' }}
        />

        {faqs.length > 0 && (
          <section>
            <div className="text-center max-w-2xl mx-auto mb-10">
              <span className="eyebrow">الأسئلة الشائعة</span>
              <h2 className="mt-5 text-2xl lg:text-3xl font-semibold">
                <span className="text-accent">الأسئلة الشائعة</span>
              </h2>
            </div>
            <div className="max-w-3xl mx-auto">
              <FaqAccordion faqs={faqs} />
            </div>
          </section>
        )}

        <CoursePath
          path={coursePath(slug, arNames)}
          base="/ar/courses"
          title={<>ماذا تتعلم <span className="text-accent">بعد ذلك</span>؟</>}
          text={{ next: 'الخطوة التالية', before: 'يُفضَّل البدء بها' }}
        />

        {related.length > 0 && (
          <section>
            <h2 className="text-2xl lg:text-3xl font-semibold mb-8">دورات <span className="text-accent">ذات صلة</span></h2>
            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {related.map((r) => (
                <li key={r.id}>
                  <Link
                    href={arNames[r.slug] ? `/ar/courses/${r.slug}` : `/courses/${r.slug}`}
                    className="surface-card block px-5 py-4 hover:border-accent/40 transition-colors"
                    {...(arNames[r.slug] ? {} : { lang: 'en', hrefLang: 'en' })}
                  >
                    {arNames[r.slug] || r.name}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="surface-card p-6 max-w-3xl">
          <p className="text-neutral leading-relaxed">
            للاستفسار عن رسوم {t.name} ومواعيد الدفعة القادمة، اتصل بنا أو راسلنا عبر واتساب على{' '}
            <TrackedLink type="whatsapp" label="course_page_ar" courseId={course.id} href={whatsappHref(biz)} className="text-accent hover:underline" dir="ltr">{biz.phoneDisplay}</TrackedLink>
            ، أو زرنا في مركز أوربت للتدريب: <span dir="ltr">{biz.street}, {biz.locality}</span>، دبي.
          </p>
          <p className="text-neutral leading-relaxed mt-3">
            تصفّح{' '}
            <Link href="/ar/courses" className="text-accent hover:underline">جميع الدورات باللغة العربية</Link>
            {CATEGORY_AR[course.category?.slug] && (
              <>
                {' '}أو دورات{' '}
                <Link href={`/ar/courses#${course.category.slug}`} className="text-accent hover:underline">{CATEGORY_AR[course.category.slug]}</Link>
              </>
            )}
            ، أو اقرأ{' '}
            <Link href={`/courses/${slug}`} hrefLang="en" className="text-accent hover:underline">صفحة هذه الدورة بالإنجليزية</Link>
            ، أو{' '}
            <Link href="/contact-us" hrefLang="en" className="text-accent hover:underline">تواصل معنا</Link>.
          </p>
        </div>
      </div>
    </main>
  );
}
