import Image from 'next/image';
import Link from 'next/link';

const STATS = [
  { value: '130+', label: 'Courses' },
  { value: '5,000+', label: 'Professionals trained' },
  { value: 'KHDA', label: 'Certified' },
];

export default function AboutSection() {
  return (
    <section className="container-boxed py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-2 gap-14 items-center">
      <div>
        <div className="lbl">FIG.04 — ABOUT ORBIT</div>
        <span className="eyebrow">About Orbit</span>
        <h2 className="mt-5 text-3xl lg:text-4xl font-semibold leading-tight">
          One Stop Destination for <span className="text-accent">Skill Improvement</span> for Your
          Growing Career
        </h2>
        <p className="text-neutral mt-5 mb-4">
          Founded in 2023, Orbit Training Center bridges the gap between academic education and
          industry-ready skills across Dubai and the UAE. In a fast-changing job market, our
          hands-on programs in engineering, IT, design and business give professionals a real edge
          &mdash; taught by industry-experienced trainers in modern, well-equipped labs. Join a
          course today and build the skills employers are actually looking for.
        </p>
        <p className="text-neutral mb-8">
          From AutoCAD and Revit to full-stack development and digital marketing, every program is
          built around practical, project-based learning rather than theory alone. Whether
          you&apos;re starting out or upskilling for your next role, Orbit&apos;s flexible
          classroom and online formats, free demo sessions and job-assistance support are designed
          to get you career-ready.
        </p>
        <Link href="/courses" className="btn-solid">Explore More Courses</Link>
      </div>

      <div className="relative w-full max-w-sm mx-auto lg:mx-0 lg:ml-auto lg:max-w-md">
        <div
          className="absolute -top-5 -right-5 w-full h-full rounded-image border border-white/20 pointer-events-none"
          aria-hidden
        />
        {/* Box matches the source photo's real proportions (489x596) so object-cover barely
            has to crop it — a wider box was zooming in hard and cutting subjects off at the knees. */}
        <div className="corner relative aspect-[489/596] rounded-image overflow-hidden border border-secondary/25">
          <Image src="/home/decor-1.png" alt="Orbit Training Center students" fill className="object-cover" sizes="(min-width: 1024px) 448px, 384px" />
        </div>
        <div className="absolute -bottom-6 -right-4 sm:-right-8 surface-card px-5 py-4 shadow-card flex gap-6">
          {STATS.map((s) => (
            <div key={s.label} className="text-center">
              <div className="text-lg font-semibold text-accent">{s.value}</div>
              <div className="text-[11px] text-neutral mt-0.5 whitespace-nowrap">{s.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
