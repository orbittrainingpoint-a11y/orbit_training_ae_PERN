import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getBlogPosts, getCourse, getCourses } from '../../../../lib/api';
import { guidesForCourse, postPath } from '../../../../lib/relatedPosts';

import { categoryHref, courseDisplayName, courseWithWord } from '../../../../lib/courseDisplay';
import {
  courseHeading, courseIntro, coursePage, coursePath, courseShortName, courseTagline,
} from '../../../../lib/courseIntro';
import { decodeEntities, toParagraphs, toPlainText } from '../../../../lib/safeHtml';
import {
  buildJsonLd, breadcrumbSchema, courseSchema, faqSchema, pageOpenGraph,
} from '../../../../lib/seo';
import JsonLd from '../../../../components/JsonLd';
import FaqAccordion from '../../../../components/FaqAccordion';
import RelatedCourses from '../../../../components/RelatedCourses';
import LeadForm from '../../../../components/LeadForm';
import PartnerLogos from '../../../../components/PartnerLogos';
import CourseSummaryCard from '../../../../components/CourseSummaryCard';
import CertificateCard from '../../../../components/CertificateCard';
import LeadCaptureModal from '../../../../components/LeadCaptureModal';
import TrainerCard from '../../../../components/TrainerCard';
import ClassSchedule from '../../../../components/ClassSchedule';
import ReadMoreSection from '../../../../components/ReadMoreSection';
import { PARENTS, hubOfCourse } from '../../../../lib/courseHubs';
import CoursePath from '../../../../components/CoursePath';
import CourseTrustStatement from '../../../../components/CourseTrustStatement';
import CourseViewTracker from '../../../../components/CourseViewTracker';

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
    description: course.metaDescription || toPlainText(course.webDescription) || undefined,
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
    // The root layout's twitter image is the homepage hero; a course shows its own banner.
    twitter: {
      card: 'summary_large_image',
      title,
      description: course.metaDescription || toPlainText(course.webDescription) || undefined,
      ...(course.ogImage ? { images: [course.ogImage.url] } : {}),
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

  const topic = hubOfCourse(course.slug);
  // One list feeds both the visible breadcrumb and its schema, so they cannot disagree.
  const crumbs = [
    { name: 'Home', path: '/' },
    { name: 'Courses', path: '/courses' },
    ...(topic
      ? [{ name: PARENTS[topic.parent], path: `/${topic.parent}` }, { name: topic.name, path: topic.path }]
      : course.category?.slug ? [{ name: course.category.name, path: categoryHref(course.category.slug) }] : []),
    { name: course.name, path: `/courses/${course.slug}` },
  ];
  const jsonLd = buildJsonLd([
    breadcrumbSchema(crumbs),
    // Always emitted — never silently dropped for a missing optional field,
    // unlike the old site's two documented gaps on courses with empty fields.
    courseSchema(course),
    faqSchema(course.faqs),
  ]);

  const guides = guidesForCourse(course, await getBlogPosts('all').catch(() => []));
  const webParagraphs = toParagraphs(course.webDescription);
  const hero = toPlainText(course.heroDescription);
  const titles = Object.fromEntries((await getCourses().catch(() => []) || []).map((c) => [c.slug, courseWithWord(c.name)]));
  const path = coursePath(course.slug, titles);
  const { sources = [] } = coursePage(course.slug);

  return (
    <main className="pb-16">
      <JsonLd data={jsonLd} />
      <CourseViewTracker
        contentName={course.name}
        contentCategory={course.category?.name}
        contentIds={course.slug}
      />

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-secondary/25">
        <div className="absolute inset-0 bg-grid-fade pointer-events-none" />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: 'radial-gradient(circle at top center, rgba(84,202,132,0.2) 0%, rgba(84,202,132,0) 55%)',
          }}
        />
        <div className="container-boxed relative py-10 lg:py-20 grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-10">
          <div className="text-center lg:text-left">
            <nav aria-label="Breadcrumb" className="flex flex-wrap items-center justify-center lg:justify-start gap-2 text-xs text-neutral mb-6">
              {crumbs.slice(0, -1).map((c) => (
                <span key={c.path} className="flex items-center gap-2">
                  <Link href={c.path} className="hover:text-accent transition-colors">{c.name}</Link>
                  <span className="text-secondary" aria-hidden="true">/</span>
                </span>
              ))}
              <span aria-current="page">{course.name}</span>
            </nav>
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
            <h1 className="mt-6 text-3xl sm:text-4xl lg:text-5xl font-semibold leading-[1.15] max-w-2xl mx-auto lg:mx-0">{courseHeading(course)}</h1>
            {courseTagline(course) && (
              <p className="mt-3 text-accent text-lg sm:text-xl font-medium max-w-2xl mx-auto lg:mx-0">{courseTagline(course)}</p>
            )}
            <p className="mt-5 text-neutral text-lg max-w-xl mx-auto lg:mx-0">{courseIntro(course)}</p>
            {hero && (
              <p className="mt-4 text-neutral max-w-xl mx-auto lg:mx-0">{hero}</p>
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
            {/* A form title, not a content section — kept out of the heading outline. */}
            <p className="font-semibold text-lg mb-1">Book Your <span className="text-accent">Free Demo</span></p>
            <p className="text-neutral text-sm mb-4">No cost. No obligation. Just real answers.</p>
            <LeadForm courseId={course.id} courseName={course.name} showDemoDate />
          </div>
        </div>
      </section>

      <PartnerLogos />

      <div className="container-boxed py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-[1fr_430px] gap-10 items-start">
        <div>
          <div className="lbl">FIG.01 — OVERVIEW</div>
          <span className="eyebrow">Overview</span>
          <h2 className="mt-5 text-2xl lg:text-3xl font-semibold leading-snug">
            Why Take <span className="text-accent">This Course</span>?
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
        <div className="container-boxed grid grid-cols-1 lg:grid-cols-[1fr_430px] gap-10 items-start mt-4 lg:mt-0 mb-16 lg:mb-20">
          <section>
            <div className="lbl">FIG.02 — CURRICULUM</div>
            <h2 className="bg-accent text-background font-semibold text-base rounded-button px-6 py-3.5 mb-6">
              What You Will Learn in the {courseShortName(course)} Course
            </h2>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {course.curriculumItems.map((item) => (
                <li key={item.id} className="surface-card flex gap-3 text-sm text-neutral px-4 py-3.5">
                  <CheckIcon />
                  <span>{decodeEntities(item.text)}</span>
                </li>
              ))}
            </ul>
          </section>
          <CertificateCard courseId={course.id} courseName={course.name} title="Your Certificate" />
        </div>
      )}

      {course.trainers?.length > 0 && (
        <section className="container-boxed py-16 lg:py-20 border-t border-secondary/20">
          <div className="lbl">FIG.03 — TRAINER</div>
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="eyebrow">Meet your mentor</span>
            <h2 className="mt-5 text-2xl lg:text-3xl font-semibold">
              Meet Your <span className="text-accent">Trainer</span>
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
        <ClassSchedule title="Class Schedule" />
        <ReadMoreSection label="Course Details" text={{ fig: 'FIG.05 — IN DEPTH', eyebrow: 'In depth', suffix: '', more: 'Read More', less: 'Read Less' }} html={[course.fullDescription1, course.fullDescription2].filter(Boolean).join('\n')} />

        {course.faqs?.length > 0 && (
          <section>
            <div className="lbl">FIG.06 — FAQ</div>
            <div className="text-center max-w-2xl mx-auto mb-10">
              <span className="eyebrow">FAQ</span>
              <h2 className="mt-5 text-2xl lg:text-3xl font-semibold">
                <span className="text-accent">{courseShortName(course)} Course</span> FAQs
              </h2>
            </div>
            <div className="max-w-3xl mx-auto">
              <FaqAccordion faqs={course.faqs} />
            </div>
          </section>
        )}

        <CoursePath path={path} title={<>What to Learn <span className="text-accent">Next</span></>} />

        {guides.length > 0 && (
          <section>
            <h2 className="text-2xl lg:text-3xl font-semibold mb-6">
              Helpful <span className="text-accent">Guides</span>
            </h2>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {guides.map((p) => (
                <li key={p.id}>
                  <Link href={postPath(p)} className="surface-card block p-4 text-sm hover:text-accent transition-colors leading-snug">
                    {decodeEntities(p.title)}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <RelatedCourses courses={course.relatedCourses} title="Related Courses" />

        {sources.length > 0 && (
          <section>
            <h2 className="text-xl font-semibold mb-4">Official Sources</h2>
            <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
              {sources.map(([label, url]) => (
                <li key={url}>
                  <a href={url} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">{label}</a>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <CourseTrustStatement courseLabel={courseWithWord(course.name)} studyLabel={courseShortName(course)} />
    </main>
  );
}
