import { getTrainers } from '../../../lib/api';
import { buildJsonLd, breadcrumbSchema, pageOpenGraph } from '../../../lib/seo';
import JsonLd from '../../../components/JsonLd';
import PageHero from '../../../components/PageHero';
import TrainerCard from '../../../components/TrainerCard';
import OrbitFactsSection from '../../../components/OrbitFactsSection';

export const revalidate = 3600;

export const metadata = {
  title: 'Our Certified Trainers in Dubai',
  description: 'Meet the certified instructors behind Orbit Training Center’s courses in Dubai — real industry experience across engineering, IT, design and professional development.',
  alternates: { canonical: '/trainers' },
  openGraph: pageOpenGraph({ url: '/trainers' }),
};

export default async function TrainersPage() {
  const trainers = await getTrainers().catch(() => []);

  const jsonLd = buildJsonLd([
    breadcrumbSchema([
      { name: 'Home', path: '/' },
      { name: 'Trainers', path: '/trainers' },
    ]),
  ]);

  return (
    <main className="pb-16">
      <JsonLd data={jsonLd} />
      <PageHero
        eyebrow="Meet the Team"
        title="Our Trainers"
        subtitle="Orbit trainers are certified instructors with real, hands-on industry experience across engineering, IT, design and professional development."
      />

      <div className="container-boxed py-16 lg:py-20">
        <div className="lbl">FIG.01 — INSTRUCTORS</div>
        <h2 className="text-xl lg:text-2xl font-semibold mb-4">Who Teaches at Orbit Training Center Dubai?</h2>
        <div className="max-w-3xl text-neutral mb-10 space-y-3">
          <p>
            Every course is taught by a working professional from the field it covers. Orbit Training Center has trained 5,000+
            professionals in Dubai, and each trainer below lists their experience, certifications and the courses they teach.
          </p>
          <ul className="list-disc ps-5 space-y-1">
            <li>Real project experience in the software and industry they teach.</li>
            <li>Small-group, hands-on classes with feedback on your own work.</li>
            <li>Help choosing your next course after you finish.</li>
          </ul>
        </div>

        {trainers.length === 0 ? (
          <p className="text-neutral text-center">Trainer profiles are being added — check back soon.</p>
        ) : (
          <div className="space-y-6">
            {trainers.map((trainer) => (
              <TrainerCard key={trainer.id} trainer={trainer} />
            ))}
          </div>
        )}
      </div>
      <OrbitFactsSection />
    </main>
  );
}
