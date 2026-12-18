import Link from 'next/link';
import { PARENTS, hubsOf } from '../lib/courseHubs';

// The Courses menu links the 14 topic hubs (8 engineering, 6 computer/IT) instead of ~50
// individual courses: fewer, stronger sitewide links that pass authority to the hub pages,
// which in turn link every course in their topic (home -> hub -> course is two clicks).
// The hub list lives in lib/courseHubs.json.

function ChevronDownIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="w-3 h-3 transition-transform duration-200 group-hover:rotate-180">
      <path d="M5 7.5l5 5 5-5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const shortName = (name) => name.replace(/ Courses$/, '');

export default function CoursesMegaMenu({ courses = [] }) {
  const published = new Set(courses.map((c) => c.slug));
  const groups = Object.entries(PARENTS).map(([parent, label]) => ({
    parent,
    label,
    hubs: hubsOf(parent)
      .map((h) => ({ ...h, count: h.courses.filter((s) => published.has(s)).length }))
      .filter((h) => !courses.length || h.count > 0),
  }));

  return (
    <div className="navdrop group">
      <span className="nav-link cursor-pointer inline-flex items-center gap-1.5">
        Courses
        <ChevronDownIcon />
        <span className="navdrop-bridge" aria-hidden="true" />
      </span>

      {/* Positioned against the header row (not the "Courses" label) so it is centred on the
          page and never wider than the screen; see .mega-panel in globals.css. */}
      <div className="dropdown mega-panel absolute top-full left-1/2 z-50">
        <div className="corner surface-card shadow-card p-7">
          <div className="grid grid-cols-2 gap-x-10 gap-y-6">
            {groups.map((g) => (
              <div key={g.parent}>
                <Link
                  href={`/${g.parent}`}
                  prefetch={false}
                  className="font-mono text-xs text-accent uppercase tracking-wide hover:underline"
                >
                  {g.label}
                </Link>
                <div className="mt-3 pt-3 border-t border-secondary/20 grid grid-cols-2 gap-x-5">
                  {g.hubs.map((h) => (
                    <Link
                      key={h.slug}
                      href={h.path}
                      // Menu is in the DOM (CSS-hidden) on every page; viewport prefetch would fire
                      // a request per link at load and compete with the LCP image.
                      prefetch={false}
                      className="group/hub rounded-button -mx-2 px-2 py-2 hover:bg-accent/10 transition-colors"
                    >
                      <span className="block text-sm text-neutral group-hover/hub:text-accent leading-snug">{shortName(h.name)}</span>
                      {h.count > 0 && <span className="block text-xs text-neutral/60 mt-0.5">{h.count} courses</span>}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="flex justify-end mt-5 pt-5 border-t border-secondary/20">
            <Link href="/courses" prefetch={false} className="btn-solid text-sm">
              {courses.length ? `View All ${courses.length} Courses` : 'View All Courses'}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
