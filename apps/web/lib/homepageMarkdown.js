import { courseDisplayName } from './courseDisplay';
import { HOME_FAQS } from './homeFaqs';

/**
 * Markdown representation of the homepage, served to any request whose Accept
 * header prefers text/markdown over text/html (see middleware.js). Mirrors the
 * same facts as llms.txt's homepage summary but reads as a single page rather
 * than a sitewide index.
 */
export function buildHomepageMarkdown({ courses, siteUrl }) {
  const lines = [];
  lines.push('# Orbit Training Center');
  lines.push('');
  lines.push('> A KHDA-approved vocational training provider in Dubai, UAE, delivering hands-on, project-based courses in engineering software, computer & IT, BIM, and professional development — with free demo sessions and KHDA-approved certification.');
  lines.push('');
  lines.push('## Facts');
  lines.push(`- **Courses offered:** ${courses.length}+ across Engineering, Computer & IT, BIM, and Professional Development`);
  lines.push('- **Accreditation:** KHDA Approved Training Institute; Autodesk Certified Training Partner (via Certiport)');
  lines.push('- **Location:** 211, Pinnacle Building, Sheikh Zayed Road, Al Barsha 1, Dubai, UAE');
  lines.push('- **Contact:** WhatsApp +971 58 227 4991 · training@orbittraining.ae');
  lines.push('- **Hours:** Monday–Sunday, 09:30–21:00');
  lines.push('');

  const byCategory = new Map();
  for (const c of courses) {
    const key = c.category?.name || 'Other Courses';
    if (!byCategory.has(key)) byCategory.set(key, []);
    byCategory.get(key).push(c);
  }
  lines.push('## Course Categories');
  for (const [name, list] of [...byCategory.entries()].sort((a, b) => b[1].length - a[1].length)) {
    if (!list.length) continue;
    lines.push(`- **${name}** (${list.length} courses) — see ${siteUrl}/courses for the full list`);
  }
  lines.push('');

  lines.push('## Frequently Asked Questions');
  HOME_FAQS.forEach((f) => {
    lines.push(`### ${f.question}`);
    lines.push(f.answer);
    lines.push('');
  });

  lines.push('## Pages');
  lines.push(`- [All Courses](${siteUrl}/courses)`);
  lines.push(`- [About Us](${siteUrl}/about-us)`);
  lines.push(`- [For Corporate](${siteUrl}/for-corporate)`);
  lines.push(`- [Our Trainers](${siteUrl}/trainers)`);
  lines.push(`- [Contact Us](${siteUrl}/contact-us)`);
  lines.push(`- [Blog](${siteUrl}/blog)`);
  lines.push(`- [Career](${siteUrl}/career)`);
  lines.push('');
  lines.push(`Full catalog index for LLMs/agents: ${siteUrl}/llms.txt`);
  lines.push('');
  lines.push('---');
  lines.push(`Source: ${siteUrl}/`);
  lines.push(`Last updated: ${new Date().toISOString().slice(0, 10)}`);

  return lines.join('\n');
}

export { courseDisplayName };
