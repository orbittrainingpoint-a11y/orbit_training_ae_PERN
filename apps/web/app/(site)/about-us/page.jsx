import Link from 'next/link';
import PageHero from '../../../components/PageHero';
import TrustBar from '../../../components/TrustBar';
import JsonLd from '../../../components/JsonLd';
import LeadCaptureModal from '../../../components/LeadCaptureModal';
import { buildJsonLd, breadcrumbSchema, pageOpenGraph } from '../../../lib/seo';
import { getPage } from '../../../lib/api';
import { renderAccent } from '../../../lib/accentText';
import { mergeSections } from '../../../lib/mergeSections';
import OrbitFactsSection from '../../../components/OrbitFactsSection';

const DEFAULT_SECTIONS = {
  hero: {
    eyebrow: 'About Orbit',
    title: 'About Orbit Training Center',
    subtitle: 'Bridging the gap between academic education and industry-ready skills across Dubai and the UAE.',
  },
  intro: [
    'Founded in 2023, Orbit Training bridges the gap between academic education and industry skills in Dubai and the UAE. With over 15 years of experience, our founder recognized the need for hands-on vocational training. We offer 50+ certificate programs and have successfully trained over 400 students from diverse backgrounds.',
    'Our expert instructors bring current industry experience, ensuring our programs align with the latest market trends. Our focus on practical, real-world learning has earned us recognition from WSU California. With an outstanding 4.9/5 student satisfaction score, we aim to empower 10,000 learners annually, equipping them with the skills needed for rewarding careers in their chosen fields. Our commitment to continuous improvement and innovation ensures that we remain at the forefront of vocational education in the region.',
  ],
  mission: {
    heading: 'Orbit Training Center {{Mission}}',
    body: 'Our mission at Orbit Training is to be a pioneer in skill-based education by delivering impactful, industry-focused training through continuously expanding our course portfolio based on market insights and employer demands. We are committed to equipping classrooms with state-of-the-art equipment and infrastructure to simulate real work environments, hiring only the most qualified industry experts as trainers, and developing symbiotic partnerships with leading companies across sectors to facilitate internships, projects and job placements for our trainees.',
  },
  vision: {
    heading: 'Orbit Training Center {{Vision}}',
    body: 'Our vision at Orbit Training is to become the leading vocational training provider in the United Arab Emirates. We aim to empower individuals with practical skills and qualifications that are in demand by local and global industries. Through our hands-on training programs, we want to equip students with career-ready competencies so that they can excel in their chosen fields, and cultivate a spirit of lifelong learning at our institute.',
  },
};

export async function generateMetadata() {
  const page = await getPage('about-us').catch(() => null);
  return {
    title: page?.metaTitle || 'About Us',
    description: page?.metaDescription || 'Founded in 2023, Orbit Training Center bridges the gap between academic education and industry-ready skills across Dubai and the UAE.',
    alternates: { canonical: '/about-us' },
    openGraph: pageOpenGraph({ url: '/about-us' }),
  };
}

export default async function AboutUsPage() {
  const page = await getPage('about-us').catch(() => null);
  const s = mergeSections(DEFAULT_SECTIONS, page?.sections);

  const jsonLd = buildJsonLd([
    breadcrumbSchema([
      { name: 'Home', path: '/' },
      { name: 'About Us', path: '/about-us' },
    ]),
  ]);

  return (
    <main>
      <JsonLd data={jsonLd} />
      <PageHero
        eyebrow={s.hero.eyebrow}
        title={s.hero.title}
        subtitle={s.hero.subtitle}
      />
      <TrustBar />

      <section className="container-boxed py-16 max-w-3xl mx-auto space-y-5 text-neutral">
        {s.intro.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </section>

      <section className="container-boxed pb-16 grid grid-cols-1 lg:grid-cols-2 gap-10">
        <div>
          <div className="lbl">FIG.01 — MISSION</div>
          <div className="corner surface-card p-8">
            <h2 className="text-xl font-semibold mb-4">{renderAccent(s.mission.heading)}</h2>
            <p className="text-neutral text-sm">{s.mission.body}</p>
          </div>
        </div>
        <div>
          <div className="lbl">FIG.02 — VISION</div>
          <div className="corner surface-card p-8">
            <h2 className="text-xl font-semibold mb-4">{renderAccent(s.vision.heading)}</h2>
            <p className="text-neutral text-sm">{s.vision.body}</p>
          </div>
        </div>
      </section>

      <section className="container-boxed pb-16 max-w-3xl mx-auto text-neutral space-y-4">
        <h2 className="text-xl lg:text-2xl font-semibold text-foreground">What does Orbit Training Center teach?</h2>
        <p>
          Orbit Training Center is a KHDA-approved training institute in Dubai. Our courses fall into two main groups:{' '}
          <Link href="/engineering-courses" className="text-accent hover:underline">engineering and BIM courses</Link> such as AutoCAD,
          Revit, ETABS, Navisworks and Primavera P6, and{' '}
          <Link href="/computer-and-it-training" className="text-accent hover:underline">computer and IT courses</Link> covering data
          analytics, programming, networking, design and digital marketing. Many courses are also available with a full{' '}
          <Link href="/ar/courses" hrefLang="ar" className="text-accent hover:underline">Arabic course page</Link>.
        </p>
        <h2 className="text-xl lg:text-2xl font-semibold text-foreground pt-4">How does training at Orbit work?</h2>
        <ul className="list-disc ps-5 space-y-2">
          <li>Book a free demo session to meet the trainer and see the course outline before you enrol.</li>
          <li>Choose in-person classes at our Dubai centre or live online sessions, on weekdays, evenings or weekends.</li>
          <li>Learn through hands-on projects that reflect real UAE workplace tasks, not slides alone.</li>
          <li>Receive a certificate on completion, plus guidance on next courses and career paths.</li>
        </ul>
        <p>
          Meet the people who teach the courses on our <Link href="/trainers" className="text-accent hover:underline">trainers page</Link>,
          or read career guides and software comparisons on the <Link href="/blog" className="text-accent hover:underline">Orbit blog</Link>.
        </p>
        <h2 className="text-xl lg:text-2xl font-semibold text-foreground pt-4">Who trains at Orbit?</h2>
        <p>
          Our learners include fresh graduates preparing for their first engineering or IT job in the UAE, working professionals
          adding a specific software skill their employer needs, and companies training whole teams on a new tool or workflow.
          Courses are taught in small groups so trainers can follow each learner&apos;s progress, and corporate groups can book
          private batches scheduled around their working hours, at our centre or at their own office.
        </p>
        <h2 className="text-xl lg:text-2xl font-semibold text-foreground pt-4">Why choose Orbit Training Center?</h2>
        <p>
          Every trainer has worked on real projects in the field they teach, every course is built around practical exercises
          taken from UAE workplaces, and every learner can take a free demo class before paying. After the course, our team stays
          available for questions, helps with the next step in your learning path, and shares relevant job openings when
          employers contact us for trained candidates.
        </p>
      </section>

      <section className="container-boxed pb-20 text-center">
        <LeadCaptureModal
          trigger="Book a Free Demo"
          triggerClassName="btn-accent"
          heading="Book Free Demo"
          source="demo:about-us"
          submitLabel="Book Now"
          showDemoDate
        />
      </section>
      <OrbitFactsSection />
    </main>
  );
}
