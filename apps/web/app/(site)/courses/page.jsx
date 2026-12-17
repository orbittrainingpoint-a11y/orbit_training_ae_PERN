import Link from 'next/link';
import { getCourses } from '../../../lib/api';
import CourseCard from '../../../components/CourseCard';
import { CATEGORY_HUBS, categoryHref } from '../../../lib/courseDisplay';
import PageHero from '../../../components/PageHero';
import JsonLd from '../../../components/JsonLd';
import { buildJsonLd, breadcrumbSchema, courseListSchema, pageOpenGraph } from '../../../lib/seo';
import CourseHubLinks from '../../../components/CourseHubLinks';
import OrbitFactsSection from '../../../components/OrbitFactsSection';

export const revalidate = 3600;

export const metadata = {
  title: { absolute: '130+ Professional Training Courses in Dubai | Orbit Training' },
  description: 'Browse 130+ KHDA-approved training courses in Dubai: AutoCAD, Revit, BIM, Primavera, Power BI, Python, digital marketing and more, in person or online.',
  alternates: { canonical: '/courses' },
  openGraph: pageOpenGraph({ url: '/courses' }),
};

export default async function CoursesPage({ searchParams }) {
  const courses = await getCourses();
  const resolvedSearchParams = await searchParams;
  const categorySlug = resolvedSearchParams?.category;

  const categories = Array.from(
    new Map(
      courses
        .filter((c) => c.category)
        .map((c) => [c.category.slug, c.category]),
    ).values(),
  ).sort((a, b) => a.name.localeCompare(b.name));

  const filtered = categorySlug
    ? courses.filter((c) => c.category?.slug === categorySlug)
    : courses;

  const jsonLd = buildJsonLd([
    breadcrumbSchema([
      { name: 'Home', path: '/' },
      { name: 'Courses', path: '/courses' },
    ]),
    // Course list rich result requires ItemList+Carousel markup with 3+ items —
    // seeded from the full catalogue, not the category-filtered view, so the
    // feature stays eligible regardless of which ?category= query param loaded.
    courseListSchema(courses),
  ]);

  return (
    <main className="pb-16">
      <JsonLd data={jsonLd} />
      <PageHero
        eyebrow={`${courses.length}+ Courses`}
        title="All Professional Training Courses"
        subtitle="All courses at Orbit Training Center are instructor-led and hands-on, across engineering, BIM, architecture and interior design, graphic design, IT, and business, accounting and marketing."
      />

      <div className="container-boxed">
        <div className="lbl">FIG.01 — FILTER BY CATEGORY</div>
        <div className="flex flex-wrap gap-2 mb-10">
          <Link
            href="/courses"
            className={`text-sm font-mono rounded-button px-4 py-1.5 border transition-colors ${!categorySlug ? 'border-accent text-accent' : 'border-secondary/40 text-neutral hover:border-accent'}`}
          >
            All
          </Link>
          {categories.map((cat) => (
            <Link
              key={cat.slug}
              href={categoryHref(cat.slug)}
              className={`text-sm font-mono rounded-button px-4 py-1.5 border transition-colors ${categorySlug === cat.slug ? 'border-accent text-accent' : 'border-secondary/40 text-neutral hover:border-accent'}`}
            >
              {cat.name}
            </Link>
          ))}
        </div>

        {categorySlug ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            {filtered.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        ) : (
          <>
            <p className="text-neutral max-w-3xl mb-12">
              Orbit Training Center is a KHDA-approved training institute in Dubai offering {courses.length} instructor-led
              courses across {categories.length} categories. Every course combines hands-on projects with a certificate on
              completion, runs in person at our Dubai centre or live online, and starts with a free demo session so you can
              meet the trainer first. Prefer Arabic? See our <Link href="/ar/courses" hrefLang="ar" className="text-accent hover:underline">courses in Arabic</Link>.
            </p>
            <CourseHubLinks className="mb-16" />
            <div className="space-y-16">
              {categories.map((cat) => {
                const list = courses.filter((c) => c.category?.slug === cat.slug);
                if (!list.length) return null;
                return (
                  <section key={cat.slug}>
                    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 mb-6">
                      <h2 className="text-xl lg:text-2xl font-semibold">{cat.name.replace(/\s+courses$/i, '')} Courses in Dubai</h2>
                      {CATEGORY_HUBS[cat.slug] && (
                        <Link href={CATEGORY_HUBS[cat.slug]} className="text-sm text-accent hover:underline">
                          About {cat.name} courses
                        </Link>
                      )}
                    </div>
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
                      {list.map((course) => (
                        <CourseCard key={course.id} course={course} />
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>
            <section className="max-w-3xl mt-20 space-y-8 text-neutral leading-relaxed">
              <div>
                <h2 className="text-xl lg:text-2xl font-semibold text-foreground mb-3">How do you choose the right course?</h2>
                <p>
                  Start from the job you have or the job you want. Engineers, architects and draughtspersons usually begin with 2D
                  drafting and move into 3D modelling and BIM coordination; project and planning staff add scheduling and cost
                  control; office, finance and HR professionals build spreadsheet, reporting and analytics skills; and people moving
                  into IT choose between programming, networking, cloud and design. Each course page lists the level, the
                  modules, the duration and who the course suits, so you can compare options side by side.
                </p>
              </div>
              <div>
                <h2 className="text-xl lg:text-2xl font-semibold text-foreground mb-3">How are courses delivered and certified?</h2>
                <ul className="list-disc ps-5 space-y-1">
                  <li>Small groups taught by working professionals, in weekday, evening and weekend batches.</li>
                  <li>In person at our Dubai centre, or the same class live online.</li>
                  <li>Built around practical projects rather than slides.</li>
                  <li>A KHDA-approved certificate from Orbit Training Center on completion.</li>
                  <li>Exam preparation on selected courses for Autodesk, Cisco, AWS and PMI certifications.</li>
                </ul>
              </div>
              <div>
                <h2 className="text-xl lg:text-2xl font-semibold text-foreground mb-3">Can you try a class before enrolling?</h2>
                <p>
                  Yes. Every course starts with a free demo session where you meet the trainer, see the course material and ask
                  questions about timing, fees and career outcomes. If you are not sure which course fits, our advisors can review
                  your background and recommend a learning path that matches the roles employers in the UAE are hiring for.
                </p>
              </div>
            </section>
          </>
        )}
      </div>
      <OrbitFactsSection />
    </main>
  );
}
