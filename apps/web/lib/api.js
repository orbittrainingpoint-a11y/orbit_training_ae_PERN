const API_URL = process.env.API_URL || 'http://localhost:4010';

/**
 * Tagged fetch wrapper so `revalidateTag`/`revalidatePath` (called from the
 * admin API on publish) can invalidate exactly the content that changed.
 */
async function apiFetch(path, { tags = [], revalidate = 3600 } = {}, attempt = 0) {
  let res;
  try {
    res = await fetch(`${API_URL}${path}`, { next: { tags, revalidate } });
  } catch (err) {
    // A full build renders hundreds of pages in parallel; one retry absorbs a dropped connection.
    if (attempt < 1) return new Promise((r) => { setTimeout(r, 500); }).then(() => apiFetch(path, { tags, revalidate }, attempt + 1));
    throw err;
  }
  if ((res.status === 429 || res.status >= 500) && attempt < 1) {
    await new Promise((r) => { setTimeout(r, 500); });
    return apiFetch(path, { tags, revalidate }, attempt + 1);
  }
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`API error ${res.status} for ${path}`);
  return res.json();
}

export const getCourses = () => apiFetch('/api/courses', { tags: ['courses'] });
export const getCourse = (slug) => apiFetch(`/api/courses/${slug}`, { tags: ['courses', `course:${slug}`] });
// No section = the main blog only; pass a news section name, or 'all' (sitemaps).
export const getBlogPosts = (section) => apiFetch(`/api/blog-posts${section ? `?section=${section}` : ''}`, { tags: ['blog-posts'] });
export const getCourseTranslation = (slug, locale) => apiFetch(`/api/courses/${slug}/translations/${locale}`, { tags: ['courses', `course:${slug}`] });
export const getCourseTranslations = (locale) => apiFetch(`/api/courses/translations/${locale}`, { tags: ['courses'] });
export const getBlogPost = (slug) => apiFetch(`/api/blog-posts/${slug}`, { tags: ['blog-posts', `blog-post:${slug}`] });
// The admin can unpublish a job (e.g. when two posts are merged); hidden jobs stay out of the list and sitemap.
export const getJobs = () => apiFetch('/api/jobs', { tags: ['jobs'] }).then((jobs) => jobs.filter((j) => j.isPublished !== false));
export const getCategories = () => apiFetch('/api/categories', { tags: ['categories'] });
export const getPage = (slug) => apiFetch(`/api/pages/slug/${slug}`, { tags: ['pages', `page:${slug}`] });
export const getMegaMenu = () => apiFetch('/api/menu/mega-menu', { tags: ['mega-menu'] });
export const getTrainers = () => apiFetch('/api/trainers?active=1', { tags: ['trainers'] });
export const getTrainer = (slug) => apiFetch(`/api/trainers/slug/${slug}`, { tags: ['trainers', `trainer:${slug}`] });

// Called from client components, so it needs an env var Next.js actually inlines into the
// browser bundle — plain `API_URL` (no NEXT_PUBLIC_ prefix) is server-only and would silently
// fall back to its hardcoded localhost default in production, sending every lead to the user's
// own machine instead of the real API.
export async function submitLead(payload) {
  // Every form goes through here, so the submitting page's URL is captured once for all of them.
  const pageUrl = payload.pageUrl || (typeof window !== 'undefined' ? window.location.href : undefined);
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || API_URL}/api/leads`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...payload, pageUrl }),
  });
  if (!res.ok) throw new Error('Failed to submit lead');
  return res.json();
}

export { API_URL };
