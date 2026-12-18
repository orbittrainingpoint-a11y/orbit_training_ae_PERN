import Image from 'next/image';
import Link from 'next/link';

const CATEGORIES = [
  { label: 'Computer & Development', icon: '/home/icon-6.svg' },
  { label: 'Architecture & Engineering', icon: '/home/icon0.svg' },
  { label: 'Networking & Security', icon: '/home/icon-4.svg' },
  { label: 'Designing & Modelling', icon: '/home/icon-2.svg' },
  { label: 'Interior Design Programs', icon: '/home/icon-1.svg' },
  { label: 'Solar & Renewal Energy', icon: '/home/icon-9.svg' },
  { label: 'IT & Digital Marketing', icon: '/home/icon-3.svg' },
  { label: 'Electrical Engineering', icon: '/home/icon-10.svg' },
];

function ArrowIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="w-3.5 h-3.5 text-accent opacity-0 group-hover:opacity-100 -translate-x-1 group-hover:translate-x-0 transition-all">
      <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function SkillsCategoryGrid() {
  return (
    <section className="container-boxed py-16 lg:py-20">
      <div className="lbl">FIG.02 — SKILLS CATEGORY</div>
      <div className="text-center max-w-2xl mx-auto mb-12">
        <span className="eyebrow">What we teach</span>
        <h2 className="mt-5 text-3xl lg:text-4xl font-semibold">
          Browse Our Top <span className="text-accent">Skills Category</span>
        </h2>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {CATEGORIES.map((cat) => (
          <Link
            key={cat.label}
            href="/courses"
            className="surface-card surface-card-hover group flex flex-col gap-4 p-5"
          >
            <span className="icon-tile">
              {/* Named alt for audit tools; aria-hidden keeps screen readers from reading the
                  label twice (it is printed right next to the icon). */}
              <Image src={cat.icon} alt={`${cat.label} icon`} width={22} height={22} aria-hidden />
            </span>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium leading-snug group-hover:text-accent transition-colors">
                {cat.label}
              </span>
              <ArrowIcon />
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
