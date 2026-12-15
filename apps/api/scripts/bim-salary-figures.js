/**
 * BIM pay figures supplied by Orbit (15 Dec 2026), replacing the job-board-only figures:
 *   BIM coordinator: about AED 12,500 a month on average, from AED 8,500 for beginners, more with experience.
 *   BIM modeller: AED 6,000 to 9,000 a month for freshers, more with experience.
 * Also drops a doubled ` target="_blank" rel="noopener"` on links in imported posts.
 *
 *   node scripts/bim-salary-figures.js            # dry run
 *   node scripts/bim-salary-figures.js --apply
 * Safe to re-run: text already replaced is skipped.
 */
require('dotenv').config();
const { prisma } = require('@orbit/db');
const { revalidateTag } = require('../src/lib/revalidate');
const { submitIndexNow } = require('../src/lib/indexnow');

const APPLY = process.argv.includes('--apply');
const INDEED_BIM_COORD = 'https://ae.indeed.com/career/bim-coordinator/salaries/Dubai';
const INDEED_BIM_MANAGER = 'https://ae.indeed.com/career/bim-manager/salaries/Dubai';
const ext = (href, text) => `<a href="${href}" target="_blank" rel="noopener">${text}</a>`;

const COORD_SECTION = `<h2>BIM Coordinator Salary in Dubai: What Employers Pay</h2>
<p>Based on the offers we see Dubai employers making in late 2026, these are realistic monthly figures for BIM coordinators:</p>
<ul>
<li><strong>Average:</strong> around <strong>AED 12,500 a month</strong> for a BIM coordinator in Dubai.</li>
<li><strong>Starting pay:</strong> from about <strong>AED 8,500 a month</strong> for beginners moving into their first coordinator role.</li>
<li><strong>Experienced coordinators:</strong> earn <strong>more than the average</strong>, and pay rises with years of coordination experience, project size and the employer, with senior coordinators on large towers, hospitals and infrastructure projects at the top of the range.</li>
</ul>
<p>Online salary estimates are often lower and harder to read. ${ext(INDEED_BIM_COORD, "Indeed's Dubai BIM coordinator page")}, for example, is built from only 25 salaries in job adverts over three years, so treat any single online number with caution. Remember too that these figures are <strong>base salary</strong> and usually do not include housing or transport allowances, bonuses or other benefits. Use them as a starting point for research and negotiation, then compare them with the specific responsibilities, project types and employer size in the roles you are considering, and check live adverts before forming expectations.</p>`;

const LADDER = `<p>A single salary figure means little without context. Looking at the roles on either side of the coordinator shows how the BIM career ladder rewards responsibility in Dubai. In late 2026:</p>
<ol>
<li><strong>BIM modeller:</strong> freshers typically start at <strong>AED 6,000 to AED 9,000 a month</strong>, and experienced modellers earn more as they take on larger models and more disciplines.</li>
<li><strong>BIM coordinator:</strong> from about <strong>AED 8,500 a month</strong> for beginners, with an average of around <strong>AED 12,500</strong>, and more for experienced coordinators.</li>
<li><strong>BIM manager:</strong> Indeed's Dubai page shows an average of <strong>AED 15,462 a month</strong>, with a typical range of AED 8,109 to AED 29,485, based on 15 salaries (updated 22 November 2026). ${ext(INDEED_BIM_MANAGER, 'Source: Indeed')}</li>
</ol>
<p>The pattern is clear: moving from modelling to coordination brings a meaningful step up, and moving into management raises pay again, with the most senior BIM managers earning well above that average. Treat these figures as <strong>reference points</strong> rather than promises. Your own offer will depend on experience, the sector you work in, whether the employer is a consultant, contractor or developer, and how convincingly you can show coordination results from real projects during interviews. Keep in mind that each role carries different expectations, so a jump in pay normally comes with a matching jump in accountability and visibility on the project.</p>`;

const META = 'BIM coordinator salary in Dubai for 2027: around AED 12,500 a month on average, from AED 8,500 for beginners, and how modeller and manager pay compare.';

// [slug, from (regex or string), to]
const EDITS = [
  ['bim-coordinator-salary-dubai',
    'This guide uses only <strong>published, dated job-board data</strong> from Indeed, checked in December 2026, and explains what each figure measures and where its limits are.',
    'This guide gives the pay levels we see in the Dubai market in late 2026, explains what the figures include and where online estimates fall short, and shows what moves a salary up.'],
  ['bim-coordinator-salary-dubai', /<h2>BIM Coordinator Salary in Dubai: What the Data Shows<\/h2>[\s\S]*?<\/p>\n(?=<h2>How Coordinator Pay)/, `${COORD_SECTION}\n`],
  ['bim-coordinator-salary-dubai', /<p>A single salary figure means little without context\.[\s\S]*?<\/ol>\n<p>The pattern is clear even allowing for small samples:[\s\S]*?<\/p>/, LADDER],
  ['bim-coordinator-salary-dubai', 'sits between modeller and manager salaries, and the published data shows that progression', 'sits between modeller and manager salaries, and the figures show that progression'],
  ['bim-manager-career-path-dubai-skills-salary-guide',
    'starts as a BIM Coordinator earning AED 8,000–13,000 per month,',
    'starts as a BIM Coordinator earning from about AED 8,500 per month as a beginner (around AED 12,500 on average),'],
];

(async () => {
  const touched = new Set();
  const bodies = new Map();
  const get = async (slug) => {
    if (!bodies.has(slug)) bodies.set(slug, await prisma.blogPost.findUnique({ where: { slug } }));
    return bodies.get(slug);
  };
  for (const [slug, from, to] of EDITS) {
    const p = await get(slug);
    const before = p.bodyHtml;
    const after = typeof from === 'string' ? (before.split(from).length === 2 ? before.replace(from, to) : before) : before.replace(from, to);
    if (after === before) { console.log(before.includes(typeof to === 'string' ? to.slice(0, 60) : '') ? '  already done:' : '!! not found:', slug, String(from).slice(0, 70)); continue; }
    p.bodyHtml = after;
    touched.add(slug);
    console.log(APPLY ? '' : '[dry]', 'edit', slug, String(from).slice(0, 70));
  }
  const coord = await get('bim-coordinator-salary-dubai');
  if (coord.metaDescription !== META) { coord.metaDescription = META; coord.excerpt = META; touched.add(coord.slug); console.log(APPLY ? '' : '[dry]', 'meta/excerpt', META.length, 'chars'); }

  // Doubled link attributes, in any post.
  const DUP = / target="_blank" rel="noopener" target="_blank" rel="noopener"/g;
  for (const p of await prisma.blogPost.findMany({ where: { bodyHtml: { contains: 'rel="noopener" target="_blank" rel="noopener"' } } })) {
    const cur = bodies.get(p.slug) || p;
    cur.bodyHtml = cur.bodyHtml.replace(DUP, ' target="_blank" rel="noopener"');
    bodies.set(p.slug, cur);
    touched.add(p.slug);
    console.log(APPLY ? '' : '[dry]', 'dup attrs', p.slug);
  }

  if (APPLY) {
    for (const slug of touched) {
      const p = bodies.get(slug);
      await prisma.blogPost.update({ where: { id: p.id }, data: { bodyHtml: p.bodyHtml, metaDescription: p.metaDescription, excerpt: p.excerpt } });
    }
    await revalidateTag('blog-posts');
    console.log('IndexNow', await submitIndexNow([...touched].map((s) => `/blog/${s}`)));
  }
  console.log(`${touched.size} posts`);
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
