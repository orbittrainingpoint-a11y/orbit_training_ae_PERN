import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getTrainer } from '../../../../lib/api';
import { buildJsonLd, breadcrumbSchema, personSchema, pageOpenGraph } from '../../../../lib/seo';
import JsonLd from '../../../../components/JsonLd';
import LeadCaptureModal from '../../../../components/LeadCaptureModal';
import TrackedLink from '../../../../components/TrackedLink';
import { getBusinessInfo, whatsappHref } from '../../../../lib/business';

export const revalidate = 3600;

const BRAND = ' | Orbit Training Center';
// Title within ~65 chars once the layout template adds the brand: full role if it fits, else a short form.
function trainerTitle(t) {
  const full = t.title ? `${t.name} – ${t.title}` : null;
  if (full && full.length + BRAND.length <= 65) return full;
  return `${t.name}, Trainer in Dubai`;
}
function metaFromBio(t) {
  const bio = (t.bio || '').replace(/\s+/g, ' ').trim();
  if (!bio) return `Meet ${t.name}, trainer at Orbit Training Center, Dubai.`;
  if (bio.length <= 160) return bio;
  const cut = bio.slice(0, 157);
  // Last sentence end inside the cut, skipping initials such as the "K." in "K. Balamurugan".
  const ends = [...cut.matchAll(/(?<!\b[A-Z])[.!?](?=\s)/g)];
  const sentence = ends.length ? [null, cut.slice(0, ends[ends.length - 1].index + 1)] : null;
  return sentence && sentence[1].length >= 100 ? sentence[1] : `${cut.replace(/\s+\S*$/, '')}…`;
}
// One factual opening sentence from the trainer's own record: who they are and what they teach.
function trainerIntro(t, courses) {
  const role = (t.title || 'trainer').replace(/\s*·\s*/g, ', ');
  const names = courses.slice(0, 3).map((c) => c.name);
  const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0];
  const teaches = courses.length
    ? ` and teaches ${courses.length} course${courses.length > 1 ? 's' : ''} there, including ${list}`
    : '';
  const article = /^[aeiou]/i.test(role) ? 'an' : 'a';
  return `${t.name} is ${article} ${role} at Orbit Training Center in Dubai${teaches}.`;
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const trainer = await getTrainer(slug);
  if (!trainer) return {};
  return {
    title: trainerTitle(trainer),
    description: metaFromBio(trainer),
    alternates: { canonical: `/trainers/${trainer.slug}` },
    openGraph: pageOpenGraph({
      url: `/trainers/${trainer.slug}`,
      images: trainer.photo ? [{ url: trainer.photo.url, alt: trainer.name }] : undefined,
    }),
  };
}

export default async function TrainerProfilePage({ params }) {
  const waUrl = whatsappHref(await getBusinessInfo());
  const { slug } = await params;
  const trainer = await getTrainer(slug);
  if (!trainer) notFound();

  const initial = trainer.name?.trim()?.[0]?.toUpperCase() || '?';
  const chips = [trainer.credentials, trainer.certifications].filter(Boolean);
  const courses = trainer.courses || [];
  const firstName = trainer.name?.split(' ')[0] || 'this trainer';

  const jsonLd = buildJsonLd([
    breadcrumbSchema([
      { name: 'Home', path: '/' },
      { name: 'Trainers', path: '/trainers' },
      { name: trainer.name, path: `/trainers/${trainer.slug}` },
    ]),
    personSchema(trainer),
  ]);

  return (
    <main className="pb-16">
      <JsonLd data={jsonLd} />

      <section className="relative overflow-hidden border-b border-secondary/25">
        <div className="absolute inset-0 bg-grid-fade pointer-events-none" />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: 'radial-gradient(circle at top center, rgba(84,202,132,0.2) 0%, rgba(84,202,132,0) 55%)',
          }}
        />
        <div className="container-boxed relative pt-10 pb-12 lg:pb-16">
          <nav className="flex items-center gap-2 text-xs text-neutral mb-6">
            <Link href="/" className="hover:text-accent transition-colors">Home</Link>
            <span className="text-secondary">/</span>
            <Link href="/trainers" className="hover:text-accent transition-colors">Trainers</Link>
            <span className="text-secondary">/</span>
            <span className="text-neutral/70">{trainer.name}</span>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-10 items-start">
            <div className="corner w-full max-w-[280px] aspect-[4/5] mx-auto lg:mx-0 rounded-image overflow-hidden border border-accent/40 relative bg-card flex items-center justify-center">
              {trainer.photo?.url ? (
                <Image src={trainer.photo.url} alt={trainer.name} fill className="object-contain" sizes="280px" />
              ) : (
                <span className="font-semibold text-6xl text-accent">{initial}</span>
              )}
            </div>

            <div className="text-center lg:text-left">
              <span className="eyebrow mb-5">
                <span className="w-1.5 h-1.5 rounded-full bg-accent" />
                Trainer Profile
              </span>
              {trainer.badge && (
                <div className="font-mono text-xs text-accent uppercase tracking-wide mb-1">{trainer.badge}</div>
              )}
              <h1 className="mt-1 text-3xl lg:text-4xl font-semibold leading-tight">{trainer.name}</h1>
              {trainer.title && <p className="mt-2 text-accent text-lg">{trainer.title}</p>}

              {chips.length > 0 && (
                <div className="flex flex-wrap justify-center lg:justify-start gap-2 mt-5">
                  {chips.map((c) => (
                    <span key={c} className="text-xs font-mono border border-secondary/35 rounded-button px-3 py-1.5 text-neutral">
                      {c}
                    </span>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap justify-center lg:justify-start gap-4 mt-7">
                <LeadCaptureModal
                  trigger="Book Free Demo"
                  triggerClassName="btn-solid"
                  heading="Book Free Demo"
                  source={`trainer:${trainer.name}`}
                  submitLabel="Book Now"
                  showDemoDate
                />
                <Link href="/courses" className="btn-accent">Explore Courses</Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {trainer.stats?.length > 0 && (
        <div className="border-b border-secondary/25 py-8 bg-card">
          <div className="container-boxed grid grid-cols-2 sm:grid-cols-4 gap-6 text-center">
            {trainer.stats.map((s) => (
              <div key={s.label}>
                <div className="text-2xl lg:text-3xl font-semibold text-accent">{s.value}</div>
                <div className="text-xs text-neutral mt-1 font-mono uppercase tracking-wide">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="container-boxed py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-10 items-start">
        <div>
          <div className="lbl">FIG.01 — ABOUT</div>
          <span className="eyebrow">About {firstName}</span>
          <h2 className="mt-5 text-2xl lg:text-3xl font-semibold leading-snug">
            Who Is <span className="text-accent">{trainer.name}</span>?
          </h2>
          <p className="text-neutral mt-6 leading-relaxed">{trainerIntro(trainer, courses)}</p>
          {trainer.bio ? (
            <div className="text-neutral mt-6 space-y-4 leading-relaxed">
              {trainer.bio.split(/\n+/).filter(Boolean).map((para, i) => (
                // eslint-disable-next-line react/no-array-index-key
                <p key={i}>{para}</p>
              ))}
            </div>
          ) : (
            <p className="text-neutral mt-6">Full bio coming soon.</p>
          )}
        </div>

        <div className="space-y-6">
          {courses.length > 0 && (
            <div className="surface-card p-6">
              <h3 className="font-mono text-accent text-xs uppercase tracking-wide mb-4">Which Courses Does {firstName} Teach?</h3>
              <ul className="space-y-2.5 text-sm">
                {courses.map((c) => (
                  <li key={c.id}>
                    <Link href={`/courses/${c.slug}`} className="text-neutral hover:text-accent transition-colors">
                      {c.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="surface-card p-6 text-center">
            <p className="text-neutral text-sm mb-4">Want to train with {firstName}?</p>
            <TrackedLink type="whatsapp" label="trainer_page" href={waUrl} className="btn-accent w-full">WhatsApp Us</TrackedLink>
          </div>
        </div>
      </div>

      {trainer.careerJourney?.length > 0 && (
        <section className="container-boxed pb-16 lg:pb-20 border-t border-secondary/20 pt-16 lg:pt-20">
          <div className="lbl">FIG.02 — CAREER JOURNEY</div>
          <span className="eyebrow">Professional Experience</span>
          <h2 className="mt-5 text-2xl lg:text-3xl font-semibold leading-snug mb-10">
            Career <span className="text-accent">Journey</span>
          </h2>
          <div className="space-y-5">
            {trainer.careerJourney.map((job, i) => (
              // eslint-disable-next-line react/no-array-index-key
              <div key={i} className="surface-card p-6 lg:p-7 grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2">
                <div>
                  <div className="font-semibold">{job.company}</div>
                  <div className="text-accent text-sm mt-0.5">{job.role}</div>
                  {job.description && <p className="text-neutral text-sm mt-3 leading-relaxed">{job.description}</p>}
                </div>
                <div className="text-xs font-mono text-neutral sm:text-right whitespace-nowrap">
                  {job.dateRange}
                  {job.location && <div className="mt-1">{job.location}</div>}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {trainer.skillGroups?.length > 0 && (
        <section className="container-boxed pb-16 lg:pb-20 border-t border-secondary/20 pt-16 lg:pt-20">
          <div className="lbl">FIG.03 — TECHNICAL ARSENAL</div>
          <span className="eyebrow">Skills &amp; Software</span>
          <h2 className="mt-5 text-2xl lg:text-3xl font-semibold leading-snug mb-10">
            Technical <span className="text-accent">Arsenal</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {trainer.skillGroups.map((group) => (
              <div key={group.category} className="surface-card p-6">
                <h3 className="font-mono text-accent text-xs uppercase tracking-wide mb-4">{group.category}</h3>
                <div className="flex flex-wrap gap-2">
                  {group.items.map((item) => (
                    <span key={item} className="text-sm border border-secondary/35 rounded-button px-3 py-1.5 text-neutral">
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {trainer.publications?.length > 0 && (
        <section className="container-boxed pb-16 lg:pb-20 border-t border-secondary/20 pt-16 lg:pt-20">
          <div className="lbl">FIG.04 — PUBLISHED &amp; PRODUCED</div>
          <span className="eyebrow">Curriculum &amp; Content</span>
          <h2 className="mt-5 text-2xl lg:text-3xl font-semibold leading-snug mb-10">
            Published <span className="text-accent">&amp; Produced</span>
          </h2>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {trainer.publications.map((pub) => (
              <li key={pub.title} className="surface-card p-5 flex gap-3 items-start">
                <span className="w-1.5 h-1.5 rounded-full bg-accent mt-2 shrink-0" />
                <div>
                  <div className="font-medium">{pub.title}</div>
                  <div className="text-neutral text-sm mt-1">{pub.description}</div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {trainer.certificationCards?.length > 0 && (
        <section className="container-boxed pb-16 lg:pb-20 border-t border-secondary/20 pt-16 lg:pt-20">
          <div className="lbl">FIG.05 — CREDENTIALS</div>
          <span className="eyebrow">Professional Certifications</span>
          <h2 className="mt-5 text-2xl lg:text-3xl font-semibold leading-snug mb-10">
            Credentials &amp; <span className="text-accent">Certifications</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {trainer.certificationCards.map((cert) => (
              <div key={cert.title} className="surface-card p-5 text-center">
                <span className="icon-tile w-10 h-10 mx-auto mb-3 bg-accent/15">
                  <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5 text-accent">
                    <path d="M12 2l7 3v6c0 5-3.4 8.7-7 11-3.6-2.3-7-6-7-11V5l7-3z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
                    <path d="M9 12l2 2 4-4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
                <div className="font-medium text-sm leading-snug">{cert.title}</div>
                {cert.issuer && <div className="text-neutral text-xs mt-1.5">{cert.issuer}</div>}
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
