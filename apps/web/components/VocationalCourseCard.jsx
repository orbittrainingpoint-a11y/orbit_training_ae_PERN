import Link from 'next/link';
import Image from 'next/image';

function CheckIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="w-4 h-4 text-accent shrink-0">
      <circle cx="10" cy="10" r="9" stroke="currentColor" strokeWidth="1.4" />
      <path d="M6.2 10.2l2.3 2.3L13.8 7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4">
      <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function VocationalCourseCard({ course }) {
  const initial = course.name?.trim()?.[0]?.toUpperCase() || '?';

  return (
    // The More Info link is stretched over the whole card (its ::after covers the card), so a
    // click anywhere on the card opens the course page, with one link for crawlers and screen readers.
    <div className="relative surface-card surface-card-hover overflow-hidden flex flex-col group">
      {/* Real course thumbnails are consistently 528x196 — matches CourseCard/CourseSummaryCard
          so the same image never gets cropped differently depending on where it's shown. */}
      <div className="corner aspect-[528/196] bg-card relative">
        {course.ogImage?.url ? (
          <Image src={course.ogImage.url} alt={course.name} fill className="object-cover" sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <div className="w-12 h-12 rounded-button bg-accent/12 text-accent flex items-center justify-center font-semibold text-lg">
              {initial}
            </div>
          </div>
        )}
        <span className="absolute top-3 right-3 text-[11px] font-mono uppercase tracking-wide text-accent border border-accent/35 bg-background/80 backdrop-blur rounded-button px-3 py-1">
          Professional
        </span>
      </div>

      <div className="p-6 flex flex-col flex-1">
        <h3 className="font-medium text-lg mb-3 leading-snug">
          <span className="text-accent">{course.name}</span> Training Program
        </h3>
        <ul className="text-sm text-neutral space-y-2 mb-6 flex-1">
          {course.category?.name && (
            <li className="flex items-center gap-2"><CheckIcon />{course.category.name}</li>
          )}
          {course.hours && <li className="flex items-center gap-2"><CheckIcon />{course.hours}</li>}
          {course.modules && <li className="flex items-center gap-2"><CheckIcon />{course.modules}</li>}
        </ul>
        <Link
          href={`/courses/${course.slug}`}
          className="flex items-center justify-between font-medium text-sm pt-4 border-t border-secondary/25 group-hover:text-accent transition-colors after:absolute after:inset-0 after:content-['']"
        >
          <span>More Info<span className="sr-only"> about the {course.name} course</span></span>
          <span className="w-8 h-8 rounded-full border border-secondary/40 flex items-center justify-center group-hover:border-accent group-hover:text-accent transition-colors">
            <ArrowIcon />
          </span>
        </Link>
      </div>
    </div>
  );
}
