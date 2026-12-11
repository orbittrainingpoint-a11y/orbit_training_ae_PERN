import { NextResponse } from 'next/server';
import { buildCourseMarkdown } from './lib/courseMarkdown';
import { buildHomepageMarkdown } from './lib/homepageMarkdown';

const API_URL = process.env.API_URL || 'http://localhost:4010';
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3010';

// /courses/<slug>.md — a clean Markdown mirror of the course page for AI crawlers
// and LLMs, so they can read structured content directly instead of parsing
// rendered HTML. Matched here (not a route.js) because [slug]/page.jsx already
// owns the non-.md path and Next.js forbids a page.js + route.js pair on the
// same route segment.
const COURSE_MD_RE = /^\/courses\/([^/]+)\.md$/;
const COURSE_SLUG_RE = /^\/courses\/([^/]+)$/;

const MD_HEADERS = {
  'Content-Type': 'text/markdown; charset=utf-8',
  'Cache-Control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400',
  Vary: 'Accept',
};

// Real content negotiation (RFC 7231) for agents that send `Accept: text/markdown`
// instead of asking for a literal `.md` URL — naive but sufficient: treat Markdown
// as preferred only when it's present and not explicitly ranked behind text/html.
function prefersMarkdown(accept) {
  if (!accept) return false;
  const mdIdx = accept.indexOf('text/markdown');
  if (mdIdx === -1) return false;
  const htmlIdx = accept.indexOf('text/html');
  return htmlIdx === -1 || mdIdx < htmlIdx;
}

async function courseMarkdownResponse(slug) {
  try {
    const res = await fetch(`${API_URL}/api/courses/${slug}`, { next: { revalidate: 3600 } });
    if (res.ok) {
      const course = await res.json();
      return new NextResponse(buildCourseMarkdown(course, SITE_URL), { headers: MD_HEADERS });
    }
  } catch (err) {
    console.error('Course markdown lookup failed:', err.message);
  }
  return new NextResponse('Not found', { status: 404 });
}

// In-memory TTL cache for the redirects table, scoped to the middleware module
// instance — this ran a network fetch to the API on *every single navigation*
// before (Next's fetch Data Cache isn't reliably shared across Edge middleware
// invocations the way it is in route handlers/Server Components), adding a full
// round trip to TTFB on every page. A warm Edge instance now re-fetches at most
// once every 5 minutes; the redirect table is tiny (~9 rows) so holding it in
// memory costs nothing.
let redirectsCache = { data: [], expiresAt: 0 };
async function getRedirects() {
  if (Date.now() < redirectsCache.expiresAt) return redirectsCache.data;
  try {
    // no-store: our own 5-minute TTL above is the only cache. Without it Next's fetch
    // cache kept serving the list from process start, so redirects added later (e.g. by
    // the WP import) never took effect until the app was restarted.
    const res = await fetch(`${API_URL}/api/redirects`, { cache: 'no-store' });
    if (res.ok) {
      redirectsCache = { data: await res.json(), expiresAt: Date.now() + 5 * 60 * 1000 };
    }
  } catch (err) {
    console.error('Redirect lookup failed:', err.message);
  }
  return redirectsCache.data;
}

/**
 * Applies DB-driven redirects (the `redirects` table / admin-editable list) — the
 * API route for these already existed, but nothing on the web side ever called it,
 * so known duplicate-slug pairs (e.g. the legacy "invetor-course" / "fortinet-firewall-course"
 * orphans) rendered as live, thin, duplicate pages instead of redirecting.
 */
export async function middleware(request) {
  const { pathname } = request.nextUrl;

  const mdMatch = pathname.match(COURSE_MD_RE);
  if (mdMatch) return courseMarkdownResponse(mdMatch[1]);

  const accept = request.headers.get('accept');
  if (prefersMarkdown(accept)) {
    if (pathname === '/') {
      try {
        const res = await fetch(`${API_URL}/api/courses`, { next: { revalidate: 3600 } });
        const courses = res.ok ? await res.json() : [];
        const body = buildHomepageMarkdown({ courses, siteUrl: SITE_URL });
        return new NextResponse(body, { headers: MD_HEADERS });
      } catch (err) {
        console.error('Homepage markdown lookup failed:', err.message);
      }
    }
    const slugMatch = pathname.match(COURSE_SLUG_RE);
    if (slugMatch) return courseMarkdownResponse(slugMatch[1]);
  }

  const redirects = await getRedirects();
  const match = redirects.find((r) => r.fromPath === pathname);
  if (match) {
    return NextResponse.redirect(new URL(match.toPath, request.url), match.statusCode || 301);
  }
  return NextResponse.next();
}

export const config = {
  // Previously scoped to only /courses, /blog, /career, /trainers — that silently skipped
  // every root-level legacy WordPress URL (e.g. /karthikayan-profile, /privacy-policy,
  // /sitemap), so redirects for them in the DB table never actually fired. This excludes
  // only Next.js internals, API routes, and static files.
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)', '/courses/:slug*.md'],
};
