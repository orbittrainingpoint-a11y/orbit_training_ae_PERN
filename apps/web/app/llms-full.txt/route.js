import { getCourses, getCourse } from '../../lib/api';
import { buildCourseMarkdown } from '../../lib/courseMarkdown';
import { getBusinessInfo } from '../../lib/business';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3010';

// One hour — matches the course pages' own revalidate window. This route does
// one full-detail fetch per published course, so it is deliberately not built
// on every request; ISR serves the cached copy between regenerations.
export const revalidate = 3600;

export async function GET() {
  const [list, biz] = await Promise.all([getCourses().catch(() => []), getBusinessInfo()]);
  const courses = await Promise.all(list.map((c) => getCourse(c.slug).catch(() => null)));
  const today = new Date().toISOString().slice(0, 10);

  const header = `# Orbit Training Center — Full Course Content

> This file contains the complete content of every published course page at ${SITE_URL}/courses — overview, curriculum, trainers, FAQs, and pricing where listed — concatenated for a single-fetch deep read. For an index with descriptions instead, see /llms.txt. For one course only, fetch its own \`.md\` page (linked in each section below) instead of this file.

Contact: WhatsApp ${biz.phoneDisplay} (https://wa.me/${biz.whatsapp}) · Email ${biz.email}
Last updated: ${today}

---
`;

  const body = header + courses
    .filter(Boolean)
    .map((c) => buildCourseMarkdown(c, SITE_URL))
    .join('\n\n---\n\n');

  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
