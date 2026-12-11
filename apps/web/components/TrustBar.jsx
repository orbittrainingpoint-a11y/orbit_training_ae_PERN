function CheckBadge() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="w-4 h-4 text-accent shrink-0">
      <circle cx="10" cy="10" r="9" stroke="currentColor" strokeWidth="1.5" />
      <path d="M6 10.2l2.4 2.4L14 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function TrustBar() {
  const items = [
    'KHDA Certified Training Center',
    'Autodesk Certified Training Partner (via Certiport)',
  ];

  return (
    <div className="border-y border-secondary/25 py-5 bg-card">
      <div className="container-boxed flex flex-wrap justify-center gap-x-10 gap-y-3 text-xs sm:text-sm font-mono text-neutral">
        {items.map((item) => (
          <span key={item} className="flex items-center gap-2">
            <CheckBadge />
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}
