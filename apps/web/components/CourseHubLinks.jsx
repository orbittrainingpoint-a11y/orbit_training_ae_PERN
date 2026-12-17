import Link from 'next/link';
import { HUBS, hubsOf } from '../lib/courseHubs';

// Links to the topic hubs: all fourteen, or only those under one parent page.
export default function CourseHubLinks({ parent, title = 'Browse Courses by Topic', className = '' }) {
  const list = parent ? hubsOf(parent) : HUBS;
  return (
    <section className={className}>
      <h2 className="text-xl lg:text-2xl font-semibold mb-6">{title}</h2>
      <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {list.map((h) => (
          <li key={h.slug}>
            <Link href={h.path} className="surface-card block h-full p-4 text-sm hover:text-accent transition-colors leading-snug">
              {h.name}
              <span className="block text-xs text-neutral mt-1">{h.courses.length} courses</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
