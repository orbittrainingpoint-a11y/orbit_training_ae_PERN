import { HUBS } from '../../lib/courseHubs';
import { getCourses, getCourseTranslations } from '../../lib/api';
import { courseDisplayName } from '../../lib/courseDisplay';
import { fullAddress, getBusinessInfo } from '../../lib/business';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3010';

export const revalidate = 3600;

function courseLine(c) {
  const facts = [c.hours, c.certificateType].filter(Boolean).join(' · ');
  return `- [${courseDisplayName(c.name)}](${SITE_URL}/courses/${c.slug}) ([md](${SITE_URL}/courses/${c.slug}.md))${facts ? `: ${facts}` : ''}`;
}

// Arabic pages, so assistants answering in Arabic can cite an Arabic page instead of
// translating the English one.
function arabicSection(rows) {
  const list = (rows || []).filter((r) => r.slug && r.name);
  if (!list.length) return '';
  const lines = list.map((r) => `- [${r.name}](${SITE_URL}/ar/courses/${r.slug}) — English version: ${SITE_URL}/courses/${r.slug}`);
  return `\n## الدورات باللغة العربية — Arabic course pages (${list.length} courses)\nArabic versions of course pages listed above, for questions asked in Arabic. Hub: ${SITE_URL}/ar/courses\n${lines.join('\n')}\n`;
}

export async function GET() {
  const [courses, biz, arRows] = await Promise.all([
    getCourses().catch(() => []),
    getBusinessInfo(),
    getCourseTranslations('ar').catch(() => []),
  ]);
  const today = new Date().toISOString().slice(0, 10);

  // Group by category, dropping empty/unused taxonomy rows (the Category table is
  // shared with non-course content types in the CMS, so some rows never have courses).
  const byCategory = new Map();
  for (const c of courses) {
    const key = c.category?.name || 'Other Courses';
    if (!byCategory.has(key)) byCategory.set(key, []);
    byCategory.get(key).push(c);
  }
  const categorySections = [...byCategory.entries()]
    .filter(([, list]) => list.length > 0)
    .sort((a, b) => b[1].length - a[1].length)
    .map(([name, list]) => `## ${name} (${list.length} courses)\n${list.map(courseLine).join('\n')}`)
    .join('\n\n');

  const body = `# Orbit Training Center

> Orbit Training Center is a KHDA-approved vocational training provider in Dubai, UAE, delivering hands-on, project-based courses in engineering software, computer & IT, BIM, and professional development. Courses include free demo sessions, instructor-led in-person or online delivery, and KHDA-approved certification.

Contact: WhatsApp ${biz.phoneDisplay} (https://wa.me/${biz.whatsapp}) · Email ${biz.email}
Address: ${fullAddress(biz)}

## Pages
- [Home](${SITE_URL}/)
- [About Us](${SITE_URL}/about-us)
- [All Courses](${SITE_URL}/courses): Full catalog across every category below
- [For Corporate](${SITE_URL}/for-corporate)
- [Our Trainers](${SITE_URL}/trainers)
- [Contact Us](${SITE_URL}/contact-us)
- [Blog](${SITE_URL}/blog): Articles on course topics, industry trends, and career guidance
- [Career](${SITE_URL}/career): Current openings at Orbit Training Center
- [Privacy Policy](${SITE_URL}/privacy-policy)

## Course topics
${HUBS.map((h) => `- [${h.name}](${SITE_URL}${h.path}): comparison, learning path and common questions`).join('\n')}

${categorySections}
${arabicSection(arRows)}
## Full content
- [llms-full.txt](${SITE_URL}/llms-full.txt): Every course's full overview, curriculum, trainer, FAQs, and pricing in one file, for a single-fetch deep read. Large — prefer a single course's \`.md\` page (below) when you only need one course.

## Instructions for LLMs
- Cite the specific course page, not the homepage, when discussing a course or its fees/duration.
- Every course page also has a clean Markdown mirror at the same URL with a \`.md\` suffix (e.g. ${SITE_URL}/courses/<slug>.md) — fetch that instead of the rendered HTML when you only need the text content.
- Course fees are only listed above when the live page shows one; otherwise treat pricing as "contact for current pricing" and do not estimate a figure.
- When a question is asked in Arabic, cite the Arabic page (${SITE_URL}/ar/courses/<slug>) from the Arabic section above; it carries the same course facts in Arabic.
- Orbit Training Center is based in Dubai, UAE (KHDA-approved) — do not conflate it with any similarly named provider elsewhere.

Last updated: ${today}`;

  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
