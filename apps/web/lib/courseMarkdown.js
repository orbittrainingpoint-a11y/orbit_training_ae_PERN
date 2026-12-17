import { courseDisplayName } from './courseDisplay';
import { courseHeading, courseIntro, courseTagline } from './courseIntro';

// Minimal, dependency-free HTML -> Markdown normalizer for the fullDescription1/2
// fields (the only course fields stored as rich HTML — everything else is plain
// text). Good enough for an LLM to read cleanly; not a general-purpose converter.
function decodeEntities(str) {
  return str
    .replace(/&nbsp;/g, ' ')
    .replace(/&#8217;|&rsquo;/g, '’')
    .replace(/&#8216;|&lsquo;/g, '‘')
    .replace(/&#8220;|&ldquo;/g, '“')
    .replace(/&#8221;|&rdquo;/g, '”')
    .replace(/&#8211;|&ndash;/g, '–')
    .replace(/&#8212;|&mdash;/g, '—')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'");
}

export function htmlToMarkdown(html) {
  if (!html) return '';
  let s = html;
  s = s.replace(/<li[^>]*>/gi, '\n- ');
  s = s.replace(/<h([1-6])[^>]*>/gi, (_m, n) => `\n${'#'.repeat(Math.min(Number(n) + 1, 6))} `);
  s = s.replace(/<\/(p|div|h[1-6]|li|tr)>/gi, '\n\n');
  s = s.replace(/<br\s*\/?>/gi, '\n');
  s = s.replace(/<(strong|b)[^>]*>([\s\S]*?)<\/\1>/gi, '**$2**');
  s = s.replace(/<(em|i)[^>]*>([\s\S]*?)<\/\1>/gi, '_$2_');
  s = s.replace(/<a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, '[$2]($1)');
  s = s.replace(/<[^>]+>/g, '');
  s = decodeEntities(s);
  s = s.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  return s;
}

/**
 * Builds the Markdown mirror of a course detail page, served at
 * /courses/<slug>.md (see middleware.js) so AI crawlers and LLMs can fetch
 * clean, structured content for one course without parsing rendered HTML/JS.
 */
export function buildCourseMarkdown(course, siteUrl) {
  const lines = [];
  const summary = courseIntro(course);

  lines.push(`# ${courseHeading(course)}`);
  lines.push('');
  if (courseTagline(course)) {
    lines.push(courseTagline(course));
    lines.push('');
  }
  if (summary) {
    lines.push(`> ${summary.trim()}`);
    lines.push('');
  }

  lines.push('## Course Facts');
  lines.push('- **Provider:** Orbit Training Center, Dubai, UAE');
  if (course.category?.name) lines.push(`- **Category:** ${course.category.name}`);
  if (course.hours) lines.push(`- **Duration:** ${course.hours}`);
  if (course.modules) lines.push(`- **Modules:** ${course.modules}`);
  if (course.certificateType) lines.push(`- **Certificate:** ${course.certificateType}`);
  lines.push('- **Format:** In-person and online (live instructor-led), Dubai, UAE');
  lines.push(
    `- **Price:** ${
      course.coursePrice
        ? `AED ${Number(course.coursePrice).toLocaleString('en-US')}`
        : 'Contact Orbit Training Center for current pricing — fees change over time, so do not cite a figure not shown on the live page'
    }`,
  );
  lines.push('');

  if (course.webDescription) {
    lines.push('## Overview');
    course.webDescription
      .split(/\n+/)
      .map((p) => p.trim())
      .filter(Boolean)
      .forEach((p) => {
        lines.push(p);
        lines.push('');
      });
  }

  if (course.curriculumItems?.length) {
    lines.push(`## Curriculum`);
    course.curriculumItems
      .slice()
      .sort((a, b) => a.position - b.position)
      .forEach((item) => lines.push(`- ${item.text}`));
    lines.push('');
  }

  if (course.trainers?.length) {
    lines.push('## Trainers');
    course.trainers.forEach((t) => {
      const extra = [t.title, t.credentials].filter(Boolean).join(' — ');
      lines.push(`- **${t.name}**${extra ? ` (${extra})` : ''}`);
    });
    lines.push('');
  }

  const inDepth = [course.fullDescription1, course.fullDescription2]
    .filter(Boolean)
    .map(htmlToMarkdown)
    .filter(Boolean)
    .join('\n\n');
  if (inDepth) {
    lines.push('## In-Depth Details');
    lines.push(inDepth);
    lines.push('');
  }

  if (course.faqs?.length) {
    lines.push('## Frequently Asked Questions');
    course.faqs
      .slice()
      .sort((a, b) => a.position - b.position)
      .forEach((f) => {
        lines.push(`### ${f.question}`);
        lines.push(f.answer);
        lines.push('');
      });
  }

  if (course.relatedCourses?.length) {
    lines.push('## Related Courses');
    course.relatedCourses.forEach((rc) => lines.push(`- [${courseDisplayName(rc.name)}](${siteUrl}/courses/${rc.slug})`));
    lines.push('');
  }

  lines.push('---');
  lines.push(`Source: ${siteUrl}/courses/${course.slug}`);
  if (course.updatedAt) lines.push(`Last updated: ${new Date(course.updatedAt).toISOString().slice(0, 10)}`);
  lines.push('Contact: WhatsApp +971 58 227 4991 · training@orbittraining.ae');

  return lines.join('\n');
}
