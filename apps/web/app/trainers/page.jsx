import { getTrainers } from '../../lib/api';
import { buildJsonLd, breadcrumbSchema, pageOpenGraph } from '../../lib/seo';
import JsonLd from '../../components/JsonLd';
import PageHero from '../../components/PageHero';
import TrainerCard from '../../components/TrainerCard';

export const revalidate = 3600;

export const metadata = {
  title: 'Our Trainers | Certified Instructors in Dubai',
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
        subtitle="Certified instructors with real, hands-on industry experience across engineering, IT, design and professional development."
      />

      <div className="container-boxed py-16 lg:py-20">
        <div className="lbl">FIG.01 — INSTRUCTORS</div>
        <h2 className="text-xl lg:text-2xl font-semibold mb-8">Meet the trainers who teach at Orbit Training Center Dubai</h2>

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
    </main>
  );
}
