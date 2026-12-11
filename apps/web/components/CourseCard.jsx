import Link from 'next/link';
import Image from 'next/image';

export default function CourseCard({ course }) {
  return (
    <Link
      href={`/courses/${course.slug}`}
      className="surface-card surface-card-hover block overflow-hidden group"
    >
      {/* Real course thumbnails are consistently 528x196 (a fixed WordPress-era convention
          across every course) — a 4:3 box was forcing a hard center-crop that cut text and
          subjects off both edges. */}
      <div className="corner aspect-[528/196] bg-card relative">
        {course.ogImage?.url ? (
          <Image src={course.ogImage.url} alt={course.name} fill className="object-cover" sizes="(min-width: 1024px) 22vw, (min-width: 640px) 50vw, 100vw" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-neutral text-sm px-3 text-center">
            {course.name}
          </div>
        )}
      </div>
      <div className="p-4">
        <div className="font-medium text-sm group-hover:text-accent transition-colors">{course.name}</div>
        {course.category?.name && (
          <div className="text-xs text-neutral mt-1">{course.category.name}</div>
        )}
      </div>
    </Link>
  );
}
