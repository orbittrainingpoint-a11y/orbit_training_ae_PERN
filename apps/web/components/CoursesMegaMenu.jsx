import Link from 'next/link';
import { getMegaMenu } from '../lib/api';

// Fallback used only if no admin-saved menu exists yet (e.g. first deploy before
// the Setting row is seeded) — the admin-editable version lives in the `Setting`
// table under key `mega_menu_columns`, managed from /menu in the admin portal.
const DEFAULT_COLUMNS = [
  {
    label: 'Engineering — BIM, Civil & Structural',
    slugs: [
      'autocad-training-course-in-dubai-4',
      'bim-manager-training-program',
      'revit-architecture-training-course-dubai',
      'revit-structure-training-in-dubai',
      'revit-mep-training-course-in-dubai',
      'autocad-civil-3d-training-course-in-dubai',
      'revit-infrastructure-course-in-dubai-2',
      'navisworks-course',
      'staad-pro-course',
      'etabs-structure-course-training-in-dubai',
      'sap2000-course',
      'safe-structure-course-training-in-dubai',
    ],
  },
  {
    label: 'Engineering — 3D Design & Parametric',
    slugs: [
      'blender-3d-animation-course-training-in-dubai',
      '3ds-max-training-course-in-dubai',
      'rhino-course-in-dubai',
      'grasshopper-course-in-dubai',
      'dynamo-course',
      'fusion-360-training-course-in-dubai',
      'solidworks-course-dubai',
      'catia-course-in-dubai',
      'autodesk-inventor-course',
    ],
  },
  {
    label: 'IT & Networking',
    slugs: [
      'ccna-course-in-dubai',
      'ccnp-course-in-dubai',
      'fortinet-fortigate-firewall-course-in-dubai',
      'cisco-certification-training',
      'windows-server-course-in-dubai',
      'aws-server-course-in-dubai',
      'azure-server-course-in-dubai',
      'cctv-training-in-dubai',
    ],
  },
  {
    label: 'Design & Creative',
    slugs: [
      'photoshop-course-in-dubai',
      'illustrator-course-in-dubai',
      'figma-ui-ux-course-in-dubai',
      'sketchup-training-course-in-dubai',
      'vray-training-course-in-dubai',
      'graphic-design-training-in-dubai',
      'interior-design-training-course-in-dubai',
    ],
  },
  {
    label: 'Data, AI & Business',
    slugs: [
      'power-bi-course',
      'data-analytics-training-course',
      'advance-excel-course-in-dubai',
      'ai-prompt-engineering-course',
      'digital-marketing-course',
      'search-engine-optimization-training',
      'social-media-marketing-course',
      'quickbooks-accounting-course-in-dubai',
    ],
  },
  {
    label: 'Programming & Web Dev',
    slugs: [
      'python-course-in-dubai',
      'python-django-web-development',
      'react-js-course-in-dubai',
      'node-js-course-in-dubai',
      'javascript-course',
      'php-laravel-course-in-dubai',
      'wordpress-development-training',
      'website-development-course',
    ],
  },
];

function ChevronDownIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="w-3 h-3 transition-transform duration-200 group-hover:rotate-180">
      <path d="M5 7.5l5 5 5-5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default async function CoursesMegaMenu({ courses = [] }) {
  const menu = await getMegaMenu().catch(() => null);
  const rawColumns = menu?.columns?.length ? menu.columns : DEFAULT_COLUMNS;

  const bySlug = Object.fromEntries(courses.map((c) => [c.slug, c]));
  const columns = rawColumns.map((col) => ({
    ...col,
    courses: col.slugs.map((slug) => bySlug[slug]).filter(Boolean),
  })).filter((col) => col.courses.length > 0);

  return (
    <div className="navdrop group">
      <span className="nav-link cursor-pointer inline-flex items-center gap-1.5">
        Courses
        <ChevronDownIcon />
        <span className="navdrop-bridge" aria-hidden="true" />
      </span>

      {/* Positioned against the header row (not the "Courses" label) so it is centred on the
          page and never wider than the screen; see .mega-panel / .mega-grid in globals.css. */}
      <div className="dropdown mega-panel absolute top-full left-1/2 z-50">
        <div className="corner surface-card shadow-card p-7">
          <div className="font-mono text-xs text-accent uppercase tracking-wide mb-5">
            Most In-Demand Courses
          </div>
          <div
            className="mega-grid grid gap-x-5 gap-y-6"
            style={{ '--mega-cols': columns.length, '--mega-cols-sm': Math.ceil(columns.length / 2) }}
          >
            {columns.map((col) => (
              <div key={col.label}>
                <div className="text-xs font-semibold text-neutral/70 uppercase tracking-wide mb-2.5 pb-2 border-b border-secondary/20">
                  {col.label}
                </div>
                <div className="flex flex-col">
                  {col.courses.map((c) => (
                    <Link
                      key={c.id}
                      href={`/courses/${c.slug}`}
                      // The dropdown is in the DOM (CSS-hidden) on every page, so viewport
                      // prefetch fired ~50 RSC requests at load, starving the LCP hero image
                      // over HTTP/1.1. Pages are static + cached, so navigation stays fast.
                      prefetch={false}
                      className="rounded-button -mx-2 px-2 py-1.5 text-sm text-neutral hover:bg-accent/10 hover:text-accent transition-colors leading-snug"
                    >
                      {c.name}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="flex justify-end mt-5 pt-5 border-t border-secondary/20">
            <Link href="/courses" className="btn-solid text-sm">
              View All {courses.length || '115'} Courses
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
