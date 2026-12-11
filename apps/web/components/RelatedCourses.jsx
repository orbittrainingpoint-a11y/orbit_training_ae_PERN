import Link from 'next/link';
import CourseCard from './CourseCard';

export default function RelatedCourses({ courses }) {
  if (!courses?.length) return null;

  return (
    <section>
      <div className="flex items-center justify-between mb-8">
        <div>
          <span className="eyebrow">Keep exploring</span>
          <h2 className="mt-4 text-xl lg:text-2xl font-semibold">Related Courses</h2>
        </div>
        <Link href="/courses" className="text-sm text-accent hover:underline hidden sm:block">
          View all courses
        </Link>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-5">
        {courses.slice(0, 5).map((course) => (
          <CourseCard key={course.id} course={course} />
        ))}
      </div>
    </section>
  );
}
