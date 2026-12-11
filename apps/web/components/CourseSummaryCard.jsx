import Image from 'next/image';
import LeadCaptureModal from './LeadCaptureModal';

function ChevronIcon() {
  return (
    <svg viewBox="0 0 320 512" fill="currentColor" className="w-3 h-3 text-accent shrink-0">
      <path d="M285.476 272.971L91.132 467.314c-9.373 9.373-24.569 9.373-33.941 0l-22.667-22.667c-9.357-9.357-9.375-24.522-.04-33.901L188.505 256 34.484 101.255c-9.335-9.379-9.317-24.544.04-33.901l22.667-22.667c9.373-9.373 24.569-9.373 33.941 0L285.475 239.03c9.373 9.372 9.373 24.568.001 33.941z" />
    </svg>
  );
}

export default function CourseSummaryCard({ course }) {
  return (
    <div className="surface-card shadow-card overflow-hidden h-fit">
      {course.ogImage?.url && (
        <div className="corner relative aspect-[528/196] bg-card">
          <Image src={course.ogImage.url} alt={course.name} fill className="object-cover" sizes="(min-width: 1024px) 430px, 100vw" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
        </div>
      )}

      <div className="p-6">
        <h3 className="font-mono font-medium mb-4 text-accent text-xs uppercase tracking-wide">{course.name} at a Glance</h3>
        <ul className="text-sm text-neutral space-y-3 mb-6">
          {course.category?.name && (
            <li className="flex items-center gap-2.5"><ChevronIcon />{course.category.name}</li>
          )}
          {course.hours && <li className="flex items-center gap-2.5"><ChevronIcon />{course.hours}</li>}
          {course.modules && <li className="flex items-center gap-2.5"><ChevronIcon />{course.modules}</li>}
        </ul>
        <LeadCaptureModal
          trigger="Download Brochure"
          triggerClassName="btn-solid w-full"
          heading="Download Brochure"
          courseId={course.id}
          courseName={course.name}
          source={`brochure:${course.name}`}
          submitLabel="Download Now"
        />
      </div>
    </div>
  );
}
