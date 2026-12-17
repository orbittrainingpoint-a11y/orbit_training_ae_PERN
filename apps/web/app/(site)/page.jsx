import Image from 'next/image';
import Link from 'next/link';
import { getCourses, getCategories, getPage } from '../../lib/api';
import { getBusinessInfo, whatsappHref } from '../../lib/business';
import VocationalCourseCard from '../../components/VocationalCourseCard';
import TrustBar from '../../components/TrustBar';
import SkillsCategoryGrid from '../../components/SkillsCategoryGrid';
import AboutSection from '../../components/AboutSection';
import WhyChooseOrbit from '../../components/WhyChooseOrbit';
import CourseHubLinks from '../../components/CourseHubLinks';
import CourseCategoryExplorer from '../../components/CourseCategoryExplorer';
import ProcessSteps from '../../components/ProcessSteps';
import Testimonials from '../../components/Testimonials';
import FaqAccordion from '../../components/FaqAccordion';
import CtaBanner from '../../components/CtaBanner';
import LeadCaptureModal from '../../components/LeadCaptureModal';
import JsonLd from '../../components/JsonLd';
import {
  buildJsonLd, localBusinessSchema, courseOfferCatalog, faqSchema, SITE_URL,
} from '../../lib/seo';
import { HOME_FAQS } from '../../lib/homeFaqs';
import { renderAccent } from '../../lib/accentText';
import { mergeSections } from '../../lib/mergeSections';

export const revalidate = 3600;

// Homepage "Explore Our Best Vocational Skills" grid: 4 x 2 on desktop, the main courses in order.
const FEATURED_SLUGS = [
  'autocad-training-course-in-dubai-4',
  'revit-architecture-training-course-dubai',
  'revit-bim-training-course',
  '3d-printing-course',
  'interior-design-training-course-in-dubai',
  'digital-marketing-course',
  'ccna-course-in-dubai',
  'fortinet-fortigate-firewall-course-in-dubai',
];

const DEFAULT_SECTIONS = {
  hero: {
    eyebrow: 'Join Our Free Workshop Programs',
    title: 'Best Professional {{Training Institute}} Where {{Professionals}} can Upgrade their {{Skills}}',
    subtitle: 'Orbit Training in Dubai provides 130+ professional certification courses across diverse fields.',
  },
  stats: [
    { value: '130+', label: 'Certified courses' },
    { value: '5,000+', label: 'Professionals trained' },
    { value: 'KHDA', label: 'Certified center' },
  ],
  vocational: {
    eyebrow: 'Hands-on & job-ready',
    title: 'Explore Our Best {{Vocational Skills}}',
  },
  faq: {
    eyebrow: 'FAQ',
    title: 'Common Questions Answered Here and About {{Our Institute}}',
  },
};

export async function generateMetadata() {
  const page = await getPage('home').catch(() => null);
  if (!page?.metaTitle && !page?.metaDescription) return {};
  return {
    ...(page.metaTitle && { title: page.metaTitle }),
    ...(page.metaDescription && { description: page.metaDescription }),
  };
}

function StarIcon({ className }) {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" className={className}>
      <path d="M10 1.5l2.6 5.6 6.1.6-4.6 4.2 1.3 6-5.4-3.1-5.4 3.1 1.3-6-4.6-4.2 6.1-.6z" />
    </svg>
  );
}

function RadioIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="w-3.5 h-3.5 text-accent shrink-0">
      <circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="10" cy="10" r="3" fill="currentColor" />
    </svg>
  );
}

export default async function HomePage() {
  const [courses, categories, page, biz] = await Promise.all([
    getCourses(),
    getCategories().catch(() => []),
    getPage('home').catch(() => null),
    getBusinessInfo(),
  ]);
  const bySlug = Object.fromEntries(courses.map((c) => [c.slug, c]));
  const featured = FEATURED_SLUGS.map((slug) => bySlug[slug]).filter(Boolean);
  const s = mergeSections(DEFAULT_SECTIONS, page?.sections);

  // The root layout already outputs the full EducationalOrganization and WebSite nodes on
  // every page. Here the organisation appears only as an @id reference that adds the course
  // catalogue, so the homepage no longer repeats both nodes in full.
  const jsonLd = buildJsonLd([
    { '@type': 'EducationalOrganization', '@id': `${SITE_URL}/#organization`, hasOfferCatalog: courseOfferCatalog(courses) },
    localBusinessSchema(biz),
    faqSchema(HOME_FAQS),
  ]);

  return (
    <main>
      <JsonLd data={jsonLd} />

      {/* 1. Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-grid-fade pointer-events-none" />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: 'radial-gradient(circle at 15% 0%, rgba(84,202,132,0.25) 0%, rgba(84,202,132,0) 55%)',
          }}
        />
        <div className="container-boxed relative py-10 lg:py-24 grid grid-cols-1 lg:grid-cols-2 gap-14 items-center">
          <div className="text-center lg:text-left">
            <span className="eyebrow">
              <RadioIcon />
              {s.hero.eyebrow}
            </span>
            <h1 className="mt-6 text-3xl sm:text-4xl lg:text-5xl font-semibold leading-[1.15] lg:leading-[1.1] tracking-tight">
              {renderAccent(s.hero.title)}
            </h1>
            <p className="mt-6 text-neutral text-lg max-w-lg mx-auto lg:mx-0">
              {s.hero.subtitle}
            </p>
            <div className="flex flex-wrap justify-center lg:justify-start gap-4 mt-9">
              <LeadCaptureModal
                trigger="Download Brochure"
                triggerClassName="btn-solid"
                heading="Download Brochure"
                subheading="Tell us which course you're interested in and we'll send the full brochure."
                source="brochure:home"
                submitLabel="Download Now"
              />
              <Link href="/courses" className="btn-accent">Explore Courses</Link>
            </div>

            <div className="flex flex-wrap justify-center lg:justify-start gap-x-10 gap-y-4 mt-12 pt-8 border-t border-secondary/25">
              {s.stats.map((stat) => (
                <div key={stat.label}>
                  <div className="text-2xl font-semibold text-accent">{stat.value}</div>
                  <div className="text-xs text-neutral mt-1">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="relative">
            <div
              className="absolute -inset-10 rounded-full opacity-60 pointer-events-none"
              style={{ background: 'radial-gradient(circle, rgba(84,202,132,0.22) 0%, rgba(84,202,132,0) 65%)' }}
            />
            <div className="corner relative aspect-[886/796] max-w-md mx-auto w-full">
              <Image src="/home/hero.webp" alt="Professional training at Orbit" fill className="object-contain" preload fetchPriority="high" sizes="(max-width: 448px) 100vw, 448px" />
            </div>
            <div className="hidden lg:block absolute -top-6 right-2 font-mono text-[11px] text-accent tracking-widest">
              FIG.01 — LIVE SESSION
            </div>
            <div className="hidden lg:flex absolute bottom-2 left-4 surface-card px-5 py-3 items-center gap-3 shadow-card">
              <div className="flex text-accent">
                {Array.from({ length: 5 }).map((_, i) => (
                  <StarIcon key={i} className="w-4 h-4" />
                ))}
              </div>
              <div className="text-xs text-neutral border-l border-secondary/40 pl-3">
                Rated by <span className="text-foreground font-medium">500+</span> learners
              </div>
            </div>
          </div>
        </div>
      </section>

      <TrustBar />

      {/* 2. Skills category */}
      <SkillsCategoryGrid />

      {/* 3. Vocational skills — real course data */}
      <section className="container-boxed py-16 lg:py-20">
        <div className="lbl">FIG.02 — VOCATIONAL SKILLS</div>
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="eyebrow">{s.vocational.eyebrow}</span>
          <h2 className="mt-5 text-3xl lg:text-4xl font-semibold">
            {renderAccent(s.vocational.title)}
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {featured.map((course) => (
            <VocationalCourseCard key={course.id} course={course} />
          ))}
        </div>
        <div className="text-center mt-12">
          <Link href="/courses" className="btn-solid">Explore More Courses</Link>
        </div>
      </section>

      {/* 4. About */}
      <AboutSection />

      {/* 5. Why choose Orbit */}
      <WhyChooseOrbit />

      {/* 6. Interactive category explorer */}
      <CourseHubLinks className="container-boxed py-16 lg:py-20" />
      <CourseCategoryExplorer categories={categories} courses={courses} />

      {/* 7. Process */}
      <ProcessSteps />

      {/* 8. Testimonials */}
      <Testimonials />

      {/* 9. CTA banner */}
      <CtaBanner whatsappUrl={whatsappHref(biz)} />

      {/* 10. FAQ */}
      <section id="faq" className="container-boxed py-16 lg:py-20 scroll-mt-20">
        <div className="lbl">FIG.09 — FREQUENTLY ASKED QUESTIONS</div>
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="eyebrow">{s.faq.eyebrow}</span>
          <h2 className="mt-5 text-3xl lg:text-4xl font-semibold">
            {renderAccent(s.faq.title)}
          </h2>
        </div>
        <div className="max-w-5xl mx-auto">
          <FaqAccordion faqs={HOME_FAQS} />
        </div>
      </section>
    </main>
  );
}
