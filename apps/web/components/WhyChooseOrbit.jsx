const ITEMS = [
  {
    title: 'KHDA Certified Center',
    body: 'Licensed by Dubai’s Knowledge and Human Development Authority, so every certificate you earn is officially recognized.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5">
        <path d="M12 2l8 3v6c0 5-3.4 8.7-8 11-4.6-2.3-8-6-8-11V5l8-3z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M8.5 12l2.4 2.4L15.5 9.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    title: 'Industry-Expert Trainers',
    body: 'Learn from trainers with real, current project experience — not just classroom theory.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5">
        <circle cx="12" cy="8" r="3.2" stroke="currentColor" strokeWidth="1.6" />
        <path d="M5 20c0-3.9 3.1-6.5 7-6.5s7 2.6 7 6.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    title: 'Hands-On Project Learning',
    body: 'Every course is built around real, project-based work — so you graduate with a portfolio, not just notes.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5">
        <rect x="3.5" y="4.5" width="17" height="12" rx="1.5" stroke="currentColor" strokeWidth="1.6" />
        <path d="M8 20h8M12 16.5V20" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    title: 'Free Demo Before You Enroll',
    body: 'Sit in on a real class and meet your trainer before paying a single dirham.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5">
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.6" />
        <path d="M10 8.5l5 3.5-5 3.5z" fill="currentColor" />
      </svg>
    ),
  },
  {
    title: 'Flexible Formats',
    body: 'Classroom at our Dubai campus or live online — same trainer, same content, your choice.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5">
        <rect x="3.5" y="5" width="17" height="12" rx="1.5" stroke="currentColor" strokeWidth="1.6" />
        <path d="M8 20h8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    title: 'Job-Assistance Support',
    body: 'Finish your course career-ready, with guidance to help you land the role you trained for.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5">
        <rect x="4" y="7.5" width="16" height="11" rx="1.5" stroke="currentColor" strokeWidth="1.6" />
        <path d="M8.5 7.5V6a2 2 0 012-2h3a2 2 0 012 2v1.5" stroke="currentColor" strokeWidth="1.6" />
      </svg>
    ),
  },
];

export default function WhyChooseOrbit() {
  return (
    <section className="container-boxed py-16 lg:py-20">
      <div className="lbl">FIG.05 — WHY CHOOSE ORBIT</div>
      <div className="text-center max-w-2xl mx-auto mb-12">
        <span className="eyebrow">Why Orbit</span>
        <h2 className="mt-5 text-3xl lg:text-4xl font-semibold">
          Why Professionals <span className="text-accent">Choose Orbit</span>
        </h2>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {ITEMS.map((item) => (
          <div key={item.title} className="surface-card surface-card-hover p-6">
            <span className="icon-tile mb-4">{item.icon}</span>
            <h3 className="font-medium mb-2">{item.title}</h3>
            <p className="text-neutral text-sm">{item.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
