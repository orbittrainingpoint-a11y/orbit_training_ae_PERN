import Link from 'next/link';
import { getCourses } from '../../lib/api';
import CourseCard from '../../components/CourseCard';
import PageHero from '../../components/PageHero';
import JsonLd from '../../components/JsonLd';
import { buildJsonLd, breadcrumbSchema, courseListSchema, pageOpenGraph } from '../../lib/seo';

export const revalidate = 3600;

export const metadata = {
  title: 'All Courses | 110+ Professional Training Programs',
  description: 'Browse all professional training courses at Orbit Training Center, Dubai — in-person and online, with free demo sessions.',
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
        subtitle="Instructor-led, hands-on training across Engineering & BIM, Design & Visualization, IT & Productivity, and Project Management."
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
              href={`/courses?category=${cat.slug}`}
              className={`text-sm font-mono rounded-button px-4 py-1.5 border transition-colors ${categorySlug === cat.slug ? 'border-accent text-accent' : 'border-secondary/40 text-neutral hover:border-accent'}`}
            >
              {cat.name}
            </Link>
          ))}
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
          {filtered.map((course) => (
            <CourseCard key={course.id} course={course} />
          ))}
        </div>
      </div>
    </main>
  );
}
