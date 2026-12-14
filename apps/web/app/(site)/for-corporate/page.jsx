import Link from 'next/link';
import LeadForm from '../../../components/LeadForm';
import PageHero from '../../../components/PageHero';
import TrustBar from '../../../components/TrustBar';
import PartnerLogos from '../../../components/PartnerLogos';
import ProcessSteps from '../../../components/ProcessSteps';
import DepartmentTabs from '../../../components/DepartmentTabs';
import FaqAccordion from '../../../components/FaqAccordion';
import JsonLd from '../../../components/JsonLd';
import { buildJsonLd, breadcrumbSchema, faqSchema, pageOpenGraph } from '../../../lib/seo';
import { getPage, getCourses } from '../../../lib/api';
import { mergeSections } from '../../../lib/mergeSections';
import OrbitFactsSection from '../../../components/OrbitFactsSection';

const DEFAULT_SECTIONS = {
  hero: {
    eyebrow: 'For Corporate',
    title: "Give Your Team Skills They'll Actually Use on the Job",
    subtitle: "Orbit Training Center delivers customized, project-based technical training for companies across Dubai's engineering, construction, IT, and design sectors — on-site at your office, at our Dubai campus, or fully online.",
  },
};

export async function generateMetadata() {
  const page = await getPage('for-corporate').catch(() => null);
  return {
    title: page?.metaTitle || 'Corporate Training Programs in Dubai',
    description: page?.metaDescription || "Orbit Training Center delivers customized, project-based technical training for companies across Dubai's engineering, construction, IT, and design sectors — on-site at your office, at our Dubai campus, or fully online. KHDA-approved certification, trusted by Wattz, Emkaan, GBI, Crescent Engineering, HunterDouglas, and Svitzer.",
    keywords: 'corporate training Dubai, employee training programs Dubai, company training UAE, workforce upskilling Dubai, corporate training courses Dubai, staff training Dubai, technical training for companies Dubai, in-house training Dubai, group training Dubai, corporate AutoCAD training, corporate Revit training',
    alternates: { canonical: '/for-corporate' },
    openGraph: pageOpenGraph({ url: '/for-corporate' }),
  };
}

const DIFFERENTIATORS = [
  {
    title: 'Curriculum matched to your projects',
    body: "We review the work your team actually does — a BIM execution plan, an AutoCAD workflow — and build the course around it, not a generic outline.",
  },
  {
    title: 'On-site, in-house, or hybrid',
    body: 'We train at your office, at our campus near Insurance Market Metro Station, or through scheduled online sessions for distributed teams.',
  },
  {
    title: 'KHDA-approved certification',
    body: 'Every completed program is backed by a KHDA-approved certificate — the accreditation standard recognized by employers across the UAE.',
  },
  {
    title: 'Flexible scheduling & group rates',
    body: 'Weekend batches, after-hours sessions, and block bookings for teams of 5+ — group pricing applies across our full course catalog.',
  },
];

// Course slugs per department tab; each renders as a full course card linking to the course page.
const DEPARTMENTS = [
  {
    name: 'Engineering, BIM & Construction',
    slugs: [
      'autocad-training-course-in-dubai-4', 'revit-architecture-training-course-dubai', 'revit-structure-training-in-dubai',
      'revit-mep-training-course-in-dubai', 'autocad-civil-3d-training-course-in-dubai', 'staad-pro-course',
      'primavera-course-in-dubai-2', 'quantity-surveying-course',
    ],
  },
  {
    name: 'IT, Networking & Data',
    slugs: [
      'ccna-course-in-dubai', 'fortinet-fortigate-firewall-course-in-dubai', 'windows-server-course-in-dubai', 'aws-server-course-in-dubai',
      'cctv-training-in-dubai', 'python-course-in-dubai', 'data-analytics-training-course', 'power-bi-course',
    ],
  },
  {
    name: 'Design & Creative',
    slugs: [
      'interior-design-training-course-in-dubai', '3ds-max-training-course-in-dubai', 'sketchup-training-course-in-dubai',
      'graphic-design-training-in-dubai', 'photoshop-course-in-dubai', 'illustrator-course-in-dubai',
      'figma-ui-ux-course-in-dubai', 'video-editing-course',
    ],
  },
  {
    name: 'Marketing & Business',
    slugs: [
      'digital-marketing-course', 'search-engine-optimization-training', 'social-media-marketing-course', 'ai-marketing-course-in-dubai',
      'advance-excel-course-in-dubai', 'microsoft-office-advance-course', 'microsoft-project-course', 'quickbooks-accounting-course-in-dubai',
    ],
  },
];

const SECTORS = [
  'Construction & Contracting',
  'Architecture & Engineering Consultancies',
  'Real Estate & Interior Fit-Out',
  'Facilities Management',
  'Logistics & Maritime',
  'IT & Managed Services',
  'Renewable Energy & Solar',
  'Manufacturing & Product Design',
];

function BriefcaseIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5">
      <rect x="3" y="7.5" width="18" height="12" rx="1.5" stroke="currentColor" strokeWidth="1.6" />
      <path d="M8.5 7.5V6a2 2 0 012-2h3a2 2 0 012 2v1.5M3 12.5h18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function CampusIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5">
      <path d="M12 3l9 4.5-9 4.5-9-4.5L12 3z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M5 10v6.5C5 18 8.1 19.5 12 19.5s7-1.5 7-3V10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function OnlineIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5">
      <rect x="3" y="4.5" width="18" height="12" rx="1.5" stroke="currentColor" strokeWidth="1.6" />
      <path d="M8.5 20h7M10 16.5V20" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M9.5 10l2 2 3.5-3.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function HybridIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5">
      <rect x="4" y="3.5" width="16" height="6" rx="1.3" stroke="currentColor" strokeWidth="1.6" />
      <rect x="4" y="14.5" width="16" height="6" rx="1.3" stroke="currentColor" strokeWidth="1.6" />
      <path d="M12 9.5v5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

const FORMATS = [
  { icon: <BriefcaseIcon />, title: 'On-Site at Your Office', body: 'Trainer, materials and portable lab kit brought to you. Groups of 5-20, delivered over 3-5 full or half days.' },
  { icon: <CampusIcon />, title: 'At Our Dubai Campus', body: 'Hands-on training in our labs near Insurance Market Metro Station. Best for dedicated workstation access, weekday or weekend batches.' },
  { icon: <OnlineIcon />, title: 'Online Live', body: 'Instructor-led, real-time sessions with screen-share review — not pre-recorded video. Scheduled around your team\'s time zone.' },
  { icon: <HybridIcon />, title: 'Hybrid', body: 'On-site kickoff sessions plus follow-up online modules — best for phased rollouts across departments or branches.' },
];

const INCLUDED = [
  'A dedicated account manager for your company',
  'KHDA-approved certification for every participant',
  'Post-training support and follow-up guidance',
  'Customized project files matched to your workflows',
  'Flexible rescheduling around project deadlines',
  'Attendance and progress reporting for HR records',
];

const PROCESS_STEPS = [
  { title: 'Needs assessment', body: "A short call to understand your team's skill level, the software/workflows they use, and the outcome you need." },
  { title: 'Custom curriculum', body: 'We map your requirements onto existing course modules and adjust depth, pace, and project examples for real work.' },
  { title: 'Delivery, your way', body: 'On-site, at our Dubai centre, or online — in small groups or one-to-one, on a schedule that fits your timelines.' },
  { title: 'Certification & follow-up', body: 'Every participant receives a KHDA-approved certificate, plus post-training support applying it on live projects.' },
];

const CORPORATE_FAQS = [
  {
    id: 'corp-1',
    question: "What's the minimum group size for corporate training?",
    answer: "There isn't a hard minimum — we run one-to-one executive coaching sessions as well as group bookings of 15-20+ staff. Group rates typically apply from 5 participants upward, and pricing scales down per person as group size increases.",
  },
  {
    id: 'corp-2',
    question: 'Can training happen at our office instead of your campus?',
    answer: "Yes. On-site delivery at your Dubai office is one of our most requested formats, particularly for engineering and construction teams who can't spare travel time during project deadlines. We bring the trainer, materials, and — where needed — portable lab setups to you.",
  },
  {
    id: 'corp-3',
    question: 'Do you provide a certificate our HR department can verify?',
    answer: 'Every corporate program concludes with a KHDA-approved certificate for each participant, listing the course content covered and hours completed — the same documentation format used across our individual course enrollments, recognized by UAE employers.',
  },
  {
    id: 'corp-4',
    question: 'Can you combine multiple software topics into one program?',
    answer: 'Yes — this is common for construction and engineering teams who need a coordinated BIM workflow, for example Revit Architecture plus Revit MEP plus Navisworks clash detection delivered as a single sequenced program rather than three separate bookings.',
  },
  {
    id: 'corp-5',
    question: 'How do we get a quote for our team?',
    answer: "Send us your team size, the skills or software you need covered, and your preferred timeline via the contact form below — we'll follow up with a tailored proposal, usually within one business day.",
  },
];

function CheckIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="w-5 h-5 text-accent shrink-0 mt-0.5">
      <circle cx="10" cy="10" r="9" stroke="currentColor" strokeWidth="1.5" />
      <path d="M6 10.5l2.5 2.5L14 7.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default async function ForCorporatePage() {
  const [page, courses] = await Promise.all([getPage('for-corporate').catch(() => null), getCourses().catch(() => [])]);
  const bySlug = Object.fromEntries(courses.map((c) => [c.slug, c]));
  const departments = DEPARTMENTS.map((d) => ({ name: d.name, courses: d.slugs.map((slug) => bySlug[slug]).filter(Boolean) }));
  const s = mergeSections(DEFAULT_SECTIONS, page?.sections);

  const jsonLd = buildJsonLd([
    breadcrumbSchema([
      { name: 'Home', path: '/' },
      { name: 'For Corporate', path: '/for-corporate' },
    ]),
    faqSchema(CORPORATE_FAQS),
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
      <PartnerLogos />

      <section className="container-boxed py-16 lg:py-20">
        <div className="lbl">FIG.01 — WHY ORBIT FOR CORPORATE TEAMS</div>
        <h2 className="text-2xl lg:text-3xl font-semibold mb-3 max-w-2xl">
          Training Built Around Your Team&apos;s Actual Work, <span className="text-accent">Not a Generic Curriculum</span>
        </h2>
        <p className="text-neutral max-w-2xl mb-10">
          Most corporate training providers in Dubai sell soft-skills workshops — communication, leadership,
          team-building. Orbit takes a different approach: we train the technical skills your engineers, designers,
          and IT staff use every single day, using the same software and workflows your team already runs on live
          projects.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {DIFFERENTIATORS.map((d, i) => (
            <div key={d.title} className="surface-card surface-card-hover p-6">
              <div className="font-mono text-accent text-xs mb-3">{String(i + 1).padStart(2, '0')}</div>
              <h3 className="font-medium mb-2 leading-snug">{d.title}</h3>
              <p className="text-neutral text-sm">{d.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="container-boxed py-16 lg:py-20 border-t border-secondary/20">
        <div className="lbl">FIG.02 — TRAINING BY DEPARTMENT</div>
        <h2 className="text-2xl lg:text-3xl font-semibold mb-3 max-w-2xl">
          Training By <span className="text-accent">Department</span>
        </h2>
        <p className="text-neutral max-w-2xl mb-10">
          These are the tracks companies book most often — each links through to the full course page with
          curriculum detail. Any course in our catalog can be delivered as a corporate/group booking, not just the
          ones listed here: browse the <Link href="/engineering-courses" className="text-accent hover:underline">engineering and BIM courses</Link>{' '}
          or the <Link href="/computer-and-it-training" className="text-accent hover:underline">computer and IT courses</Link> to build a custom programme.
        </p>
        <DepartmentTabs departments={departments} />
      </section>

      <section className="container-boxed py-16 lg:py-20 border-t border-secondary/20">
        <div className="lbl">FIG.03 — INDUSTRIES WE TRAIN</div>
        <h2 className="text-2xl lg:text-3xl font-semibold mb-3 max-w-2xl">
          Built for the Sectors Driving <span className="text-accent">Dubai&apos;s Economy</span>
        </h2>
        <p className="text-neutral max-w-2xl mb-8">
          Our corporate clients span the industries that make up the bulk of Dubai&apos;s private sector — which is
          also why our technical course catalog runs to 130+ courses, and why we have trained 5,000+ professionals.
        </p>
        <ul className="flex flex-wrap gap-2">
          {SECTORS.map((sector) => (
            <li key={sector} className="text-sm font-mono border border-secondary/35 rounded-button px-4 py-2 text-neutral">
              {sector}
            </li>
          ))}
        </ul>
      </section>

      <section className="container-boxed py-16 lg:py-20 border-t border-secondary/20">
        <div className="lbl">FIG.04 — DELIVERY FORMATS</div>
        <h2 className="text-2xl lg:text-3xl font-semibold mb-3 max-w-2xl">
          Choose the Format That Fits <span className="text-accent">Your Team&apos;s Schedule</span>
        </h2>
        <p className="text-neutral max-w-2xl mb-10">
          Every course in our catalog can be delivered in any of these formats — the curriculum doesn&apos;t change,
          only how and where your team receives it.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {FORMATS.map((f) => (
            <div key={f.title} className="surface-card surface-card-hover p-6">
              <span className="icon-tile mb-4">{f.icon}</span>
              <h3 className="font-medium mb-2 leading-snug">{f.title}</h3>
              <p className="text-neutral text-sm">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="container-boxed py-16 lg:py-20 border-t border-secondary/20">
        <div className="lbl">FIG.05 — WHAT&apos;S INCLUDED</div>
        <h2 className="text-2xl lg:text-3xl font-semibold mb-3 max-w-2xl">
          What&apos;s Included in <span className="text-accent">Every Corporate Program</span>
        </h2>
        <p className="text-neutral max-w-2xl mb-10">
          No matter the department, course, or delivery format, every corporate booking comes with the same
          baseline of support.
        </p>
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {INCLUDED.map((item) => (
            <li key={item} className="surface-card flex gap-3 text-sm text-neutral px-4 py-3.5">
              <CheckIcon />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>

      <ProcessSteps
        figLabel="FIG.06 — FROM FIRST CALL TO CERTIFIED TEAM"
        eyebrow="Our process"
        title={<>From First Call to <span className="text-accent">Certified Team</span></>}
        steps={PROCESS_STEPS}
      />

      <section className="container-boxed py-16 lg:py-20 border-t border-secondary/20 max-w-3xl mx-auto">
        <div className="lbl">FIG.07 — FAQ</div>
        <h2 className="text-2xl lg:text-3xl font-semibold mb-8 text-center">
          Common Questions From <span className="text-accent">HR &amp; Training Managers</span>
        </h2>
        <FaqAccordion faqs={CORPORATE_FAQS} />
      </section>

      <section className="container-boxed py-16 lg:py-20 border-t border-secondary/20">
        <div className="corner surface-card shadow-card p-8 lg:p-12 grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          <div>
            <div className="lbl">FIG.08 — GET A QUOTE</div>
            <h2 className="text-2xl lg:text-3xl font-semibold mb-3">
              Ready to Upskill <span className="text-accent">Your Team?</span>
            </h2>
            <p className="text-neutral">
              Tell us what your team needs to learn and we&apos;ll put together a program around it — no generic
              package, no wasted training days.
            </p>
            <Link href="/courses" className="btn-solid inline-block mt-6">Browse Our Course Catalog</Link>
          </div>
          <div>
            <h3 className="font-semibold text-lg mb-1">Request a <span className="text-accent">Corporate Training</span> Quote</h3>
            <p className="text-neutral text-sm mb-4">No cost. No obligation. Reply within one business day.</p>
            <LeadForm courseName="Corporate Training Inquiry" submitLabel="Get a Corporate Training Quote" />
          </div>
        </div>
      </section>
      <OrbitFactsSection faq={false} />
    </main>
  );
}
