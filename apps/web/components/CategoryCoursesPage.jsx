import Link from 'next/link';
import { getCourses, getCategories } from '../lib/api';
import CourseCard from './CourseCard';
import PageHero from './PageHero';
import JsonLd from './JsonLd';
import { buildJsonLd, breadcrumbSchema, courseListSchema } from '../lib/seo';
import CourseHubLinks from './CourseHubLinks';
import OrbitFactsSection from './OrbitFactsSection';

// Renders a dedicated category hub at its own top-level URL (e.g. /engineering-courses),
// matching the exact path these pages lived at on the old WordPress site, rather than
// redirecting them into /courses?category=X — a real page here keeps whatever ranking
// signal/backlinks that URL already has, instead of relying on a 301 to carry it over.
// categorySlugs: a hub can list several categories (e.g. Engineering = engineering + BIM +
// architecture); each one gets its own heading so visitors see which field a course belongs to.
export default async function CategoryCoursesPage({ categorySlugs, heroEyebrow, heroTitle, heroSubtitle, breadcrumbName, path, children }) {
  const [courses, categories] = await Promise.all([getCourses(), getCategories().catch(() => [])]);
  const nameOf = Object.fromEntries(categories.map((c) => [c.slug, c.name]));
  const groups = categorySlugs
    .map((slug) => ({ slug, name: nameOf[slug] || slug, courses: courses.filter((c) => c.category?.slug === slug) }))
    .filter((g) => g.courses.length);
  const filtered = groups.flatMap((g) => g.courses);

  const jsonLd = buildJsonLd([
    breadcrumbSchema([
      { name: 'Home', path: '/' },
      { name: 'Courses', path: '/courses' },
      { name: breadcrumbName, path },
    ]),
    courseListSchema(filtered.length > 0 ? filtered : courses),
  ]);

  return (
    <main className="pb-16">
      <JsonLd data={jsonLd} />
      <PageHero eyebrow={heroEyebrow} title={heroTitle} subtitle={heroSubtitle} />

      <div className="container-boxed">
        <div className="lbl">FIG.01 — {filtered.length} COURSES</div>
        <div className="flex flex-wrap gap-2 mb-10">
          <Link
            href="/courses"
            className="text-sm font-mono rounded-button px-4 py-1.5 border border-secondary/40 text-neutral hover:border-accent transition-colors"
          >
            All Courses
          </Link>
        </div>

        <CourseHubLinks parent={path.slice(1)} className="mb-14" />

        {groups.map((g) => (
          <section key={g.slug} id={g.slug} className="mb-12 scroll-mt-28">
            <h2 className="text-xl lg:text-2xl font-semibold mb-6">
              {groups.length > 1 ? g.name : `All ${breadcrumbName}`} ({g.courses.length})
            </h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
              {g.courses.map((course) => (
                <CourseCard key={course.id} course={course} />
              ))}
            </div>
          </section>
        ))}

        {/* Hand-written hub copy with static, one-per-course contextual links. */}
        {children && <div className="prose prose-invert max-w-3xl mt-16">{children}</div>}
      </div>
      <OrbitFactsSection />
    </main>
  );
}
