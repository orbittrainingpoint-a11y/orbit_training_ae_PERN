import Image from 'next/image';
import Link from 'next/link';

export default function TrainerCard({ trainer }) {
  const initial = trainer.name?.trim()?.[0]?.toUpperCase() || '?';
  // Only the experience line: the trainer's own certificate (e.g. "KHDA Approved Certificate in
  // AutoCAD") read as the course's certificate on course pages, so it stays on the profile page.
  const chips = [trainer.credentials].filter(Boolean);

  return (
    <div className="surface-card p-6 lg:p-8 grid grid-cols-1 sm:grid-cols-[220px_1fr] gap-8 items-start">
      <div className="corner w-full max-w-[220px] aspect-[4/5] mx-auto sm:mx-0 rounded-image overflow-hidden shrink-0 border border-accent/40 relative bg-card flex items-center justify-center">
        {trainer.photo?.url ? (
          <Image src={trainer.photo.url} alt={trainer.name} fill className="object-contain" sizes="220px" />
        ) : (
          <span className="font-semibold text-5xl text-accent">{initial}</span>
        )}
      </div>
      <div className="text-center sm:text-left">
        <div className="font-semibold text-lg">{trainer.name}</div>
        {trainer.title && <div className="text-sm text-accent mt-1">{trainer.title}</div>}
        {trainer.bio && (
          <div className="text-sm text-neutral mt-4 space-y-3">
            {trainer.bio.split(/\n+/).filter(Boolean).map((para, i) => (
              // eslint-disable-next-line react/no-array-index-key
              <p key={i}>{para}</p>
            ))}
          </div>
        )}
        {chips.length > 0 && (
          <div className="flex flex-wrap justify-center sm:justify-start gap-2 mt-4">
            {chips.map((c) => (
              <span key={c} className="text-xs font-mono border border-secondary/35 rounded-button px-3 py-1 text-neutral">
                {c}
              </span>
            ))}
          </div>
        )}
        {trainer.slug && (
          <Link href={`/trainers/${trainer.slug}`} className="btn-accent mt-5 inline-block">
            Explore Full Profile
          </Link>
        )}
      </div>
    </div>
  );
}
