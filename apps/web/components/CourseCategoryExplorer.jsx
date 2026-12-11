'use client';

import { useMemo, useState } from 'react';
import CourseCard from './CourseCard';
import Link from 'next/link';
import { categoryHref } from '../lib/courseDisplay';

export default function CourseCategoryExplorer({ categories, courses }) {
  const populated = useMemo(
    () => categories.filter((cat) => courses.some((c) => c.category?.slug === cat.slug)),
    [categories, courses],
  );
  const [active, setActive] = useState(populated[0]?.slug);

  const filtered = useMemo(
    () => courses.filter((c) => c.category?.slug === active).slice(0, 4),
    [courses, active],
  );

  if (!populated.length) return null;

  return (
    <section className="container-boxed py-16 lg:py-20">
      <div className="lbl">FIG.06 — COURSE CATEGORIES</div>
      <div className="text-center max-w-2xl mx-auto mb-10">
        <span className="eyebrow">Find your path</span>
        <h2 className="mt-5 text-3xl lg:text-4xl font-semibold">
          Browse Courses by <span className="text-accent">Category</span>
        </h2>
      </div>

      <div className="flex flex-wrap justify-center gap-2 mb-10">
        {populated.map((cat) => (
          <button
            key={cat.slug}
            type="button"
            onClick={() => setActive(cat.slug)}
            className={`text-sm font-mono rounded-button px-4 py-2 border transition-colors ${
              active === cat.slug
                ? 'border-accent text-accent bg-accent/10'
                : 'border-secondary/40 text-neutral hover:border-accent hover:text-accent'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap justify-center gap-5">
        {filtered.map((course) => (
          <div key={course.id} className="w-full sm:w-[calc(50%-10px)] lg:w-[calc(25%-15px)]">
            <CourseCard course={course} />
          </div>
        ))}
      </div>

      <div className="text-center mt-10">
        <Link href={categoryHref(active)} className="btn-accent">
          View All in This Category
        </Link>
      </div>
    </section>
  );
}
