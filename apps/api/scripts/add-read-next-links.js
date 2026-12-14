/**
 * Points readers (and crawlers) from established posts to newer posts on the same topic:
 * appends one "Read next" line to each source post's body.
 *
 *   node scripts/add-read-next-links.js            # dry run
 *   node scripts/add-read-next-links.js --apply
 * Safe to re-run: a source that already links to the target is skipped.
 */
require('dotenv').config();
const { prisma } = require('@orbit/db');
const { revalidateTag } = require('../src/lib/revalidate');
const { submitIndexNow } = require('../src/lib/indexnow');

const APPLY = process.argv.includes('--apply');

// target slug -> source slugs (all main-blog posts)
const LINKS = {
  'ccna-200-301-v2-changes-february-2027': ['comptia-vs-cisco-it-certification-dubai', 'helpdesk-to-network-administrator-uae-career-timeline', 'comptia-network-plus-explained-exam'],
  'mbr-solar-park-phase-7-uae-solar-jobs': ['solar-technician-jobs-in-dubai-demand-salary-certification', 'solar-pv-design-guide-helioscope-vs-pvsyst', 'why-solar-panel-installation-training-in-dubai-is-a-wise-investment-for-your-career'],
  'dubai-ai-building-permit-cad-bim-drafters': ['dubai-municipality-bim-mandate-compliance', 'dubai-municipality-bim-mandate-revit-architecture-guide', 'understanding-dubai-municipality-bim-standard-with-revit-bim'],
  'autodesk-assistant-revit-2027-prompts-dubai': ['dynamo-for-revit-visual-programming-bim-workflows', 'exploring-the-new-features-of-revit-2025-for-structural-design', '5-key-reasons-you-need-revit-2024'],
  'mastercam-2027-r2-new-features': ['solidworks-vs-fusion-360-cad-software-product-design', 'autodesk-inventor-mechanical-engineers-beginners-guide', 'creo-vs-solidworks-which-cad-software-to-learn'],
  'windows-server-2016-end-of-support-uae': ['server-administration-careers-uae-vps-skills', 'linux-vs-windows-vps-uae-small-businesses', 'vps-vs-shared-hosting-dedicated-servers-uae'],
  'will-ai-replace-bim-modelers-cad-draftsmen-dubai': ['bim-careers-in-dubai-job-roles-skills-career-path-explained', 'bim-coordinator-vs-bim-manager-dubai-career-guide', 'bim-manager-career-path-dubai-skills-salary-guide'],
  'autocad-ai-assistant': ['what-is-new-in-autocad-2025', 'autocad-certification-in-dubai-is-it-worth-it-in-2026', 'thriving-in-dubais-booming-autocad-job-market'],
  'bim-civil-3d-skills-dubai-metro-blue-line-etihad-rail': ['civil-3d-career-guide-infrastructure-roles-in-dubai', 'openroads-vs-civil-3d-dubai', 'road-highway-design-careers-dubai', 'civil-3d-2025-shaping-the-infrastructure-of-the-future'],
};

const decode = (s) => s.replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, '&');
const escHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

(async () => {
  const slugs = [...new Set([...Object.keys(LINKS), ...Object.values(LINKS).flat()])];
  const posts = new Map((await prisma.blogPost.findMany({ where: { slug: { in: slugs } } })).map((p) => [p.slug, p]));
  const pending = new Map(); // source slug -> new body
  let added = 0;
  for (const [target, sources] of Object.entries(LINKS)) {
    const t = posts.get(target);
    if (!t?.isPublished || t.section) { console.log('!! target not a live blog post:', target); continue; }
    for (const s of sources) {
      const src = posts.get(s);
      if (!src?.isPublished || src.section) { console.log('!! source not a live blog post:', s); continue; }
      const body = pending.get(s) ?? src.bodyHtml ?? '';
      if (body.includes(`href="/blog/${target}"`) || body.includes(`orbittraining.ae/blog/${target}"`)) continue;
      pending.set(s, `${body}\n<p><strong>Read next:</strong> <a href="/blog/${target}">${escHtml(decode(t.title))}</a></p>`);
      added += 1;
      console.log(APPLY ? '' : '[dry]', s, '->', target);
    }
  }
  if (APPLY) {
    for (const [s, bodyHtml] of pending) await prisma.blogPost.update({ where: { slug: s }, data: { bodyHtml } });
    await revalidateTag('blog-posts');
    console.log('IndexNow', await submitIndexNow([...pending.keys()].map((s) => `/blog/${s}`)));
  }
  console.log(`${added} links in ${pending.size} posts`);
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
