import { getCourses, getBlogPosts } from '../../../lib/api';
import { pageOpenGraph } from '../../../lib/seo';
import PageHero from '../../../components/PageHero';
import CourseCard from '../../../components/CourseCard';
import BlogCard from '../../../components/BlogCard';

export const revalidate = 3600;

export const metadata = {
  title: 'Search',
  robots: { index: false, follow: true },
  alternates: { canonical: '/search' },
  openGraph: pageOpenGraph({ url: '/search' }),
};

function matches(haystack, query) {
  return haystack && haystack.toLowerCase().includes(query);
}

export default async function SearchPage({ searchParams }) {
  const resolvedSearchParams = await searchParams;
  const q = (resolvedSearchParams?.q || '').trim();
  const query = q.toLowerCase();

  let courses = [];
  let posts = [];
  if (query) {
    const [allCourses, allPosts] = await Promise.all([
      getCourses().catch(() => []),
      getBlogPosts().catch(() => []),
    ]);
    courses = allCourses.filter((c) => matches(c.name, query) || matches(c.category?.name, query));
    posts = allPosts.filter((p) => matches(p.title, query) || matches(p.excerpt, query));
  }

  return (
    <main className="pb-16">
      <PageHero
        eyebrow="Search"
        title={q ? `Results for "${q}"` : 'Search Orbit Training Center'}
        subtitle="Find a course or an article."
      />

      <div className="container-boxed">
        <form action="/search" method="get" className="max-w-md mx-auto mb-14 flex gap-3">
          <input
            type="text"
            name="q"
            defaultValue={q}
            placeholder="Search courses, articles…"
            className="flex-1 bg-white/[0.03] border border-secondary/40 rounded-button px-4 py-2.5 outline-none focus:border-accent transition-colors"
          />
          <button type="submit" className="btn-solid">Search</button>
        </form>

        {!query && (
          <p className="text-neutral text-center">Type something above to search our courses and articles.</p>
        )}

        {query && courses.length === 0 && posts.length === 0 && (
          <p className="text-neutral text-center">
            No results for &quot;{q}&quot;. Try a different term, or browse all{' '}
            <a href="/courses" className="text-accent hover:underline">courses</a>.
          </p>
        )}

        {courses.length > 0 && (
          <section className="mb-14">
            <div className="lbl">FIG.01 — COURSES</div>
            <h2 className="text-xl font-semibold mb-6">
              Courses <span className="text-accent">({courses.length})</span>
            </h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
              {courses.map((c) => <CourseCard key={c.id} course={c} />)}
            </div>
          </section>
        )}

        {posts.length > 0 && (
          <section>
            <div className="lbl">FIG.02 — ARTICLES</div>
            <h2 className="text-xl font-semibold mb-6">
              Articles <span className="text-accent">({posts.length})</span>
            </h2>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {posts.map((p) => <BlogCard key={p.id} post={p} />)}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
