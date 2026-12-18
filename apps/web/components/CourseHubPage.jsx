import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getCourses, getCourse, getCourseTranslations } from '../lib/api';
import { PARENTS, getHub, hubsOf } from '../lib/courseHubs';
import { courseShortName } from '../lib/courseIntro';
import {
  buildJsonLd, breadcrumbSchema, courseListSchema, faqSchema, pageOpenGraph,
} from '../lib/seo';
import JsonLd from './JsonLd';
import PageHero from './PageHero';
import FaqAccordion from './FaqAccordion';
import CourseHubLinks from './CourseHubLinks';

export const hubParams = (parent) => hubsOf(parent).map((h) => ({ hub: h.slug }));

export function hubMetadata(parent, slug) {
  const hub = getHub(parent, slug);
  if (!hub) return {};
  return {
    title: { absolute: hub.title },
    description: hub.meta,
    alternates: { canonical: hub.path },
    openGraph: pageOpenGraph({ url: hub.path }),
    twitter: { card: 'summary_large_image', title: hub.title, description: hub.meta },
  };
}

export default async function CourseHubPage({ parent, slug }) {
  const hub = getHub(parent, slug);
  if (!hub) notFound();
  // Hours and trainers are read from each course record, so the table always matches the course pages.
  const live = new Set((await getCourses()).map((c) => c.slug));
  const courses = (await Promise.all(hub.courses.filter((s) => live.has(s)).map((s) => getCourse(s)))).filter(Boolean);
  const bySlug = Object.fromEntries(courses.map((c) => [c.slug, c]));
  // Arabic versions, linked from each row so the hubs (reached from the header menu on every
  // English page) pass links to the Arabic course pages too.
  const arName = Object.fromEntries((await getCourseTranslations('ar').catch(() => [])).map((r) => [r.slug, r.name]));
  const steps = hub.steps.filter((s) => live.has(s.slug));
  const crumbs = [
    { name: 'Home', path: '/' },
    { name: 'Courses', path: '/courses' },
    { name: PARENTS[parent], path: `/${parent}` },
    { name: hub.name, path: hub.path },
  ];

  return (
    <main className="pb-16">
      <JsonLd data={buildJsonLd([breadcrumbSchema(crumbs), courseListSchema(courses), faqSchema(hub.faqs)])} />
      <PageHero eyebrow={`${courses.length} courses`} title={`${hub.name} in Dubai`} subtitle={hub.intro} />

      <div className="container-boxed space-y-14">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-neutral">
          {crumbs.slice(0, -1).map((c) => (
            <span key={c.path} className="flex items-center gap-2">
              <Link href={c.path} className="hover:text-accent transition-colors">{c.name}</Link>
              <span className="text-secondary" aria-hidden="true">/</span>
            </span>
          ))}
          <span aria-current="page">{hub.name}</span>
        </nav>

        <section className="max-w-3xl">
          <h2 className="text-xl lg:text-2xl font-semibold mb-4">Which Course Should You Choose?</h2>
          {hub.choose.map((p) => <p key={p} className="text-neutral leading-relaxed mb-4">{p}</p>)}
        </section>

        <section>
          <h2 className="text-xl lg:text-2xl font-semibold mb-6">Compare the Courses</h2>
          <div className="surface-card overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-secondary/30 text-neutral">
                  <th scope="col" className="py-3 px-5 font-medium">Course</th>
                  <th scope="col" className="py-3 px-5 font-medium">Duration</th>
                  <th scope="col" className="py-3 px-5 font-medium">Trainer</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-secondary/20">
                {courses.map((c) => (
                  <tr key={c.slug}>
                    <th scope="row" className="py-3 px-5 font-medium">
                      <Link href={`/courses/${c.slug}`} className="text-accent hover:underline">{courseShortName(c)} course</Link>
                      {arName[c.slug] && (
                        <Link href={`/ar/courses/${c.slug}`} hrefLang="ar" lang="ar" dir="rtl" className="block w-fit mt-1 text-xs font-normal text-neutral hover:text-accent">
                          بالعربية: {arName[c.slug]}
                        </Link>
                      )}
                    </th>
                    <td className="py-3 px-5 text-neutral whitespace-nowrap">{/hour/i.test(c.hours || '') ? c.hours.replace(/\s*training\s*/i, ' ').trim() : 'Ask us'}</td>
                    <td className="py-3 px-5 text-neutral">
                      {(c.trainers || []).length
                        ? c.trainers.map((t, i) => (
                          <span key={t.slug || t.name}>
                            {i > 0 && ', '}
                            {t.slug ? <Link href={`/trainers/${t.slug}`} className="hover:text-accent">{t.name}</Link> : t.name}
                          </span>
                        ))
                        : 'Ask us'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="max-w-3xl">
          <h2 className="text-xl lg:text-2xl font-semibold mb-4">Suggested Learning Path</h2>
          <ol className="list-decimal ps-5 space-y-2 text-neutral">
            {steps.map((s) => (
              <li key={s.slug}>
                <Link href={`/courses/${s.slug}`} className="text-accent hover:underline">{bySlug[s.slug] ? courseShortName(bySlug[s.slug]) : s.slug}</Link>: {s.why}
              </li>
            ))}
          </ol>
          <p className="text-neutral mt-4">You can join at any step. Learners receive a KHDA-approved certificate of completion for each course they finish.</p>
        </section>

        <section className="max-w-3xl">
          <h2 className="text-xl lg:text-2xl font-semibold mb-6">Common Questions</h2>
          <FaqAccordion faqs={hub.faqs} />
          <p className="text-neutral mt-6">
            Still deciding? <Link href="/contact-us" className="text-accent hover:underline">Book a free demo class</Link> and
            talk to the trainer before you enrol.
          </p>
        </section>

        <CourseHubLinks parent={parent} title={`More ${PARENTS[parent]}`} />
      </div>
    </main>
  );
}
