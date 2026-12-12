const DEFAULT_STEPS = [
  {
    title: 'Find Best Course in Our Professional Course List',
    body: 'Orbit Training Center offers various professional courses to choose from to gain in-demand Course. Browse through Our long list of technical and vocational programs to pick the best for your career needs and development.',
  },
  {
    title: 'Book Your Free Demo session with Trainer',
    body: 'Discover the quality of our training by booking a free demo session with our expert trainers. Get insights into the course content, teaching methodology, and have all your questions answered before enrolling.',
  },
  {
    title: 'Register for Your Preferred Program',
    body: "Once you have selected the right course for yourself, register for your preferred training program at Orbit Training Institute. We provide enrolment facilities for all their skill-based certification courses.",
  },
  {
    title: 'Become Master in Your Field',
    body: "Completing a course from Orbit's experienced faculty will help you gain mastery in your chosen domain. Their training is project-focused to make you an expert in your field.",
  },
];

export default function ProcessSteps({
  figLabel = 'FIG.07 — PROCESS',
  eyebrow = 'How it works',
  title = <>How You Will Get Your <span className="text-accent">Desired Course?</span></>,
  steps = DEFAULT_STEPS,
}) {
  return (
    <section className="container-boxed py-16 lg:py-20">
      <div className="lbl">{figLabel}</div>
      <div className="text-center max-w-2xl mx-auto mb-12">
        <span className="eyebrow">{eyebrow}</span>
        <h2 className="mt-5 text-3xl lg:text-4xl font-semibold">
          {title}
        </h2>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {steps.map((step, i) => (
          <div key={step.title + i} className="surface-card surface-card-hover p-6 relative">
            <div className="flex items-center justify-between mb-5">
              <span className="w-10 h-10 rounded-button border border-accent text-accent flex items-center justify-center font-mono font-semibold shrink-0">
                {String(i + 1).padStart(2, '0')}
              </span>
              {i < steps.length - 1 && (
                <span className="hidden lg:block h-px flex-1 ml-3 bg-gradient-to-r from-secondary/40 to-transparent" />
              )}
            </div>
            <h3 className="font-medium mb-2 leading-snug">{step.title}</h3>
            <p className="text-neutral text-sm">{step.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
