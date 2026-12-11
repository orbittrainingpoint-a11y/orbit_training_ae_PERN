function RadioIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="w-3.5 h-3.5 text-accent shrink-0">
      <circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="10" cy="10" r="3" fill="currentColor" />
    </svg>
  );
}

export default function PageHero({ eyebrow, title, subtitle }) {
  return (
    <section className="relative overflow-hidden">
      <div className="absolute inset-0 bg-grid-fade pointer-events-none" />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: 'radial-gradient(circle at top center, rgba(84,202,132,0.2) 0%, rgba(84,202,132,0) 55%)',
        }}
      />
      <div className="container-boxed relative py-14 lg:py-16 text-center max-w-2xl mx-auto">
        {eyebrow && (
          <span className="eyebrow mb-5">
            <RadioIcon />
            {eyebrow}
          </span>
        )}
        <h1 className="mt-1 text-3xl lg:text-4xl font-semibold leading-tight">{title}</h1>
        {subtitle && <p className="mt-4 text-neutral">{subtitle}</p>}
      </div>
    </section>
  );
}
