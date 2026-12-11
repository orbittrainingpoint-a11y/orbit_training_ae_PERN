import { notFound } from 'next/navigation';
import { getCourse, getCourses } from '../../../lib/api';
import { courseDisplayName, courseWithWord } from '../../../lib/courseDisplay';
import {
  buildJsonLd, breadcrumbSchema, courseSchema, faqSchema, pageOpenGraph,
} from '../../../lib/seo';
import JsonLd from '../../../components/JsonLd';
import FaqAccordion from '../../../components/FaqAccordion';
import RelatedCourses from '../../../components/RelatedCourses';
import LeadForm from '../../../components/LeadForm';
import PartnerLogos from '../../../components/PartnerLogos';
import CourseSummaryCard from '../../../components/CourseSummaryCard';
import CertificateCard from '../../../components/CertificateCard';
import LeadCaptureModal from '../../../components/LeadCaptureModal';
import TrainerCard from '../../../components/TrainerCard';
import ClassSchedule from '../../../components/ClassSchedule';
import ReadMoreSection from '../../../components/ReadMoreSection';
import CourseTrustStatement from '../../../components/CourseTrustStatement';

export const revalidate = 3600;

export async function generateStaticParams() {
  const courses = await getCourses().catch(() => []);
  return (courses || []).map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const course = await getCourse(slug);
  if (!course) return {};
  // `absolute` bypasses the root layout's title template — metaTitle is already a
  // complete, final title migrated verbatim from WP (often already branded), and
  // running it through the template too produced a duplicated "| Orbit Training Center" suffix.
  const title = course.metaTitle || `${courseDisplayName(course.name)} | Orbit Training Center`;
  return {
    title: { absolute: title },
    description: course.metaDescription || course.webDescription || undefined,
    keywords: course.metaKeywords || undefined,
    alternates: {
      canonical: `/courses/${course.slug}`,
      // A clean Markdown mirror for AI crawlers/LLMs (served by middleware.js) —
      // discoverable the same way RSS/JSON Feed alternates are.
      types: { 'text/markdown': `/courses/${course.slug}.md` },
      // hreflang pair with the Arabic mirror (/ar/courses/<slug>) when one is published.
      ...(course.locales?.includes('ar')
        ? {
          languages: {
            en: `/courses/${course.slug}`,
            ar: `/ar/courses/${course.slug}`,
            'x-default': `/courses/${course.slug}`,
          },
        }
        : {}),
    },
    openGraph: pageOpenGraph({
      url: `/courses/${course.slug}`,
      images: course.ogImage
        ? [{
          url: course.ogImage.url,
          width: course.ogImage.width || undefined,
          height: course.ogImage.height || undefined,
          alt: course.ogImage.altText || courseDisplayName(course.name),
        }]
        : undefined,
    }),
  };
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="w-5 h-5 text-accent shrink-0 mt-0.5">
      <circle cx="10" cy="10" r="9" stroke="currentColor" strokeWidth="1.5" />
      <path d="M6 10.5l2.5 2.5L14 7.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ChipIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="w-3.5 h-3.5 text-accent shrink-0">
      <circle cx="10" cy="10" r="8.5" stroke="currentColor" strokeWidth="1.3" />
      <circle cx="10" cy="10" r="2.5" fill="currentColor" />
    </svg>
  );
}

export default async function CoursePage({ params }) {
  const { slug } = await params;
  const course = await getCourse(slug);
  if (!course) notFound();

  const jsonLd = buildJsonLd([
    breadcrumbSchema([
      { name: 'Home', path: '/' },
      { name: 'Courses', path: '/courses' },
      { name: course.name, path: `/courses/${course.slug}` },
    ]),
    // Always emitted — never silently dropped for a missing optional field,
    // unlike the old site's two documented gaps on courses with empty fields.
    courseSchema(course),
    faqSchema(course.faqs),
  ]);

  const webParagraphs = (course.webDescription || '').split(/\n+/).filter(Boolean);

  return (
    <main className="pb-16">
      <JsonLd data={jsonLd} />

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-secondary/25">
        <div className="absolute inset-0 bg-grid-fade pointer-events-none" />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: 'radial-gradient(circle at top center, rgba(84,202,132,0.2) 0%, rgba(84,202,132,0) 55%)',
          }}
        />
        <div className="container-boxed relative py-10 lg:py-20 grid lg:grid-cols-[1fr_380px] gap-10">
          <div className="text-center lg:text-left">
            <span className="eyebrow">
              <ChipIcon />
              Join Our Free Workshop Programs
            </span>
            {course.locales?.includes('ar') && (
              <a
                href={`/ar/courses/${course.slug}`}
                hrefLang="ar"
                lang="ar"
                dir="rtl"
                className="ms-3 inline-block align-middle text-sm text-neutral hover:text-accent transition-colors border border-secondary/35 rounded-button px-3 py-1"
              >
                النسخة العربية
              </a>
            )}
            <h1 className="mt-6 text-3xl sm:text-4xl lg:text-5xl font-semibold leading-[1.15] max-w-2xl mx-auto lg:mx-0">{courseDisplayName(course.name)}</h1>
            <p className="mt-5 text-neutral text-lg max-w-xl mx-auto lg:mx-0">
              Our {courseWithWord(course.name)} combines hands-on projects with expert instruction, helping you build real, job-ready skills in Dubai.
            </p>
            {course.heroDescription && (
              <p className="mt-4 text-neutral max-w-xl mx-auto lg:mx-0">{course.heroDescription}</p>
            )}
            <div className="flex flex-wrap justify-center lg:justify-start gap-3 mt-8 mb-2 text-sm text-neutral">
              {course.hours && (
                <span className="flex items-center gap-2 font-mono border border-secondary/35 rounded-button px-4 py-2">
                  <ChipIcon />{course.hours}
                </span>
              )}
              {course.modules && (
                <span className="flex items-center gap-2 font-mono border border-secondary/35 rounded-button px-4 py-2">
                  <ChipIcon />{course.modules}
                </span>
              )}
              {course.certificateType && (
                <span className="flex items-center gap-2 font-mono border border-secondary/35 rounded-button px-4 py-2">
                  <ChipIcon />{course.certificateType}
                </span>
              )}
            </div>
            <div className="flex flex-wrap justify-center lg:justify-start gap-4 mt-5">
              <LeadCaptureModal
                trigger="Download Brochure"
                triggerClassName="btn-solid"
                heading="Download Brochure"
                courseId={course.id}
                courseName={course.name}
                source={`brochure:${course.name}`}
                submitLabel="Download Now"
              />
              <LeadCaptureModal
                trigger="Book Free Demo"
                triggerClassName="btn-accent"
                heading="Book Free Demo"
                courseId={course.id}
                courseName={course.name}
                source={`demo:${course.name}`}
                submitLabel="Book Now"
                showDemoDate
              />
            </div>
          </div>

          <div id="book-demo" className="surface-card shadow-card p-6 h-fit lg:sticky lg:top-24 scroll-mt-24">
            <h2 className="font-semibold text-lg mb-1">Book Your <span className="text-accent">Free Demo</span></h2>
            <p className="text-neutral text-sm mb-4">No cost. No obligation. Just real answers.</p>
            <LeadForm courseId={course.id} courseName={course.name} showDemoDate />
          </div>
        </div>
      </section>

      <PartnerLogos />

      <div className="container-boxed py-16 lg:py-20 grid lg:grid-cols-[1fr_430px] gap-10 items-start">
        <div>
          <div className="lbl">FIG.01 — OVERVIEW</div>
          <span className="eyebrow">Overview</span>
          <h2 className="mt-5 text-2xl lg:text-3xl font-semibold leading-snug">
            Become a Certified in <span className="text-accent">{course.name}</span> with{' '}
            <span className="text-accent">{courseWithWord(course.name)}</span> in Dubai
          </h2>
          <div className="mt-5">
            {webParagraphs.map((para, i) => (
              // eslint-disable-next-line react/no-array-index-key
              <p key={i} className="text-neutral mb-4">{para}</p>
            ))}
          </div>
          <LeadCaptureModal
            trigger="Book Free Demo"
            triggerClassName="btn-solid inline-block mt-2"
            heading="Book Free Demo"
            courseId={course.id}
            courseName={course.name}
            source={`demo:${course.name}`}
            submitLabel="Book Now"
            showDemoDate
          />
        </div>
        <CourseSummaryCard course={course} />
      </div>

      {(course.curriculumItems?.length > 0) && (
        <div className="container-boxed grid lg:grid-cols-[1fr_430px] gap-10 items-start mt-4 lg:mt-0 mb-16 lg:mb-20">
          <section>
            <div className="lbl">FIG.02 — CURRICULUM</div>
            <div className="bg-accent text-background font-semibold rounded-button px-6 py-3.5 mb-6">
              {courseWithWord(course.name)} Outlines
            </div>
            <ul className="grid sm:grid-cols-2 gap-3">
              {course.curriculumItems.map((item) => (
                <li key={item.id} className="surface-card flex gap-3 text-sm text-neutral px-4 py-3.5">
                  <CheckIcon />
                  <span>{item.text}</span>
                </li>
              ))}
            </ul>
          </section>
          <CertificateCard courseId={course.id} courseName={course.name} />
        </div>
      )}

      {course.trainers?.length > 0 && (
        <section className="container-boxed py-16 lg:py-20 border-t border-secondary/20">
          <div className="lbl">FIG.03 — TRAINER</div>
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="eyebrow">Meet your mentor</span>
            <h2 className="mt-5 text-2xl lg:text-3xl font-semibold">
              Our Professional <span className="text-accent">Trainer</span>
            </h2>
          </div>
          <div className="space-y-8">
            {course.trainers.map((t) => (
              <TrainerCard key={t.id} trainer={t} />
            ))}
          </div>
        </section>
      )}

      <div className="container-boxed py-16 lg:py-20 border-t border-secondary/20 space-y-16 lg:space-y-20">
        <ClassSchedule />
        <ReadMoreSection label={courseWithWord(course.name)} html={[course.fullDescription1, course.fullDescription2].filter(Boolean).join('\n')} />

        {course.faqs?.length > 0 && (
          <section>
            <div className="lbl">FIG.06 — FAQ</div>
            <div className="text-center max-w-2xl mx-auto mb-10">
              <span className="eyebrow">FAQ</span>
              <h2 className="mt-5 text-2xl lg:text-3xl font-semibold">
                <span className="text-accent">Common Question Answers</span> Here and about Course.
              </h2>
            </div>
            <div className="max-w-3xl mx-auto">
              <FaqAccordion faqs={course.faqs} />
            </div>
          </section>
        )}

        <RelatedCourses courses={course.relatedCourses} />
      </div>

      <CourseTrustStatement />
    </main>
  );
}
