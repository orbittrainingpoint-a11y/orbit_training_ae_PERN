import Link from 'next/link';

function Group({ label, items, base }) {
  if (!items.length) return null;
  return (
    <div>
      <p className="font-semibold text-base mb-3">{label}</p>
      <ul className="flex flex-wrap gap-3">
        {items.map((c) => (
          <li key={c.slug}>
            <Link href={`${base}/${c.slug}`} className="surface-card block px-4 py-3 text-sm hover:text-accent transition-colors">
              {c.name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Which course to take before and after this one. Renders nothing when neither is known.
export default function CoursePath({ path, title, text = {}, base = '/courses' }) {
  if (!path.next.length && !path.before.length) return null;
  return (
    <section>
      <h2 className="text-2xl lg:text-3xl font-semibold mb-6">{title}</h2>
      <div className="space-y-6">
        <Group label={text.next || 'Take next'} items={path.next} base={base} />
        <Group label={text.before || 'Helpful to take first'} items={path.before} base={base} />
      </div>
    </section>
  );
}
