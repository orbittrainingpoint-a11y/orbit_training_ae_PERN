/**
 * SEO content fixes, round 7: retire the vendor-voice "Introducing X 2026" posts.
 *
 *   node scripts/seo-content-fixes-7.js --dry-run [--out=changes.json]   # show changes only
 *   node scripts/seo-content-fixes-7.js [--out=changes.json]             # apply
 *
 * These posts were written as if they were the software vendor's own release announcements
 * ("Today, we're excited to announce the release of AutoCAD 2026…", "At Autodesk, we're…").
 * They are not real vendor announcements, so they are unpublished and each URL gets a 301 to
 * the Orbit course page for the same software (the redirect keeps any links they earned).
 */
require('dotenv').config();
const fs = require('fs');
const { prisma } = require('@orbit/db');
const { revalidateTag } = require('../src/lib/revalidate');

const DRY = process.argv.includes('--dry-run');
const OUT = (process.argv.find((a) => a.startsWith('--out=')) || '').slice(6);

// post path -> course path
const RETIRE = {
  '/software/whats-new-in-fusion-360-2026-generative-intelligence-meets-design': '/courses/fusion-360-training-course-in-dubai',
  '/software/website-development-in-2026-how-ai-spatial-web-and-composable-architecture-are-transforming-digital-experiences': '/courses/website-development-course',
  '/software/introducing-wordpress-2026-revolutionary-ai-powered-content-management-system': '/courses/wordpress-development-training',
  '/software/introducing-web-designer-2026-revolutionary-ai-powered-web-creation-platform': '/courses/website-development-course',
  '/software/introducing-vue-js-2026-revolutionizing-web-development-with-ai-enhanced-frameworks-and-seamless-integration': '/courses/vue-js-course-in-dubai',
  '/software/introducing-tekla-structures-2026-revolutionizing-structural-bim-with-ai-powered-modeling-and-extended-reality-integration': '/courses/tekla-structure-training-in-dubai',
  '/software/introducing-solar-technician-2026-revolutionary-ai-powered-solar-design-and-maintenance-platform': '/courses/solar-technician-training-course',
  '/software/introducing-solar-professional-2026-revolutionizing-solar-design-with-ai-powered-modeling-and-extended-reality': '/courses/solar-professional-course',
  '/software/introducing-smo-2026-revolutionary-ai-powered-social-media-optimization-platform': '/courses/social-media-optimization-course',
  '/software/introducing-smm-2026-the-future-of-ai-powered-social-media-marketing': '/courses/social-media-marketing-course',
  '/software/introducing-seo-2026-revolutionary-ai-powered-search-engine-optimization-platform': '/courses/search-engine-optimization-training',
  '/software/introducing-rhino-2026-revolutionizing-3d-modeling-with-ai-powered-design-and-extended-reality-integration': '/courses/rhino-course-in-dubai',
  '/software/introducing-revolution-edit-2026-the-future-of-ai-powered-video-creation': '/courses/video-editing-course',
  '/software/introducing-revit-structure-2026-revolutionizing-structural-design-with-ai-powered-analysis-and-advanced-collaboration': '/courses/revit-structure-training-in-dubai',
  '/software/introducing-revit-mep-2026-transforming-mep-design-with-ai-and-extended-reality': '/courses/revit-mep-training-course-in-dubai',
  '/software/introducing-revit-infrastructure-2026-revolutionizing-infrastructure-bim-with-ai-powered-modeling-and-extended-reality': '/courses/revit-infrastructure-course-in-dubai-2',
  '/software/introducing-revit-architecture-2026-redefining-bim-with-generative-design-and-immersive-collaboration': '/courses/revit-architecture-training-course-dubai',
  '/software/introducing-revit-2026-transforming-bim-with-generative-design-and-seamless-interoperability': '/courses/revit-courses',
  '/software/introducing-react-js-2026-revolutionizing-web-development-with-ai-powered-components-and-extended-reality-integration': '/courses/react-js-course-in-dubai',
  '/software/introducing-python-flask-2026-revolutionizing-web-development-with-ai-enhanced-framework-capabilities-and-seamless-integration': '/courses/python-flask-web-development',
  '/software/introducing-primavera-p6-2026-revolutionizing-project-management-with-ai-powered-planning-and-real-time-collaboration': '/courses/primavera-course-in-dubai-2',
  '/software/introducing-planswift-2026-revolutionizing-construction-takeoff-with-ai-powered-estimation-and-intelligent-project-analysis': '/courses/planswift-course',
  '/software/introducing-photoshop-2026-the-future-of-ai-powered-creative-design': '/courses/photoshop-course-in-dubai',
  '/software/introducing-node-js-2026-revolutionizing-server-side-javascript-with-ai-enhanced-performance-and-seamless-integration': '/courses/node-js-course-in-dubai',
  '/software/introducing-microsoft-office-2026-revolutionizing-productivity-with-ai-powered-tools-and-enhanced-collaboration': '/courses/microsoft-office-advance-course',
  '/software/introducing-mern-stack-2026-revolutionizing-full-stack-javascript-development-with-ai-enhanced-integration-and-unified-workflow': '/courses/mern-stack-course-in-dubai',
  '/software/introducing-mastercam-2026-redefining-cnc-programming-with-intelligent-machining-technology': '/courses/solidworks-course-dubai',
  '/software/introducing-laravel-2026-revolutionary-ai-powered-php-framework': '/courses/php-laravel-course-in-dubai',
  '/software/introducing-javascript-2026-revolutionizing-web-development-with-ai-enhanced-language-features-and-seamless-integration': '/courses/javascript-course',
  '/software/introducing-e-commerce-marketing-2026-revolutionary-ai-powered-e-commerce-marketing-platform': '/courses/e-commerce-marketing',
  '/software/introducing-django-2026-revolutionary-ai-powered-python-web-framework': '/courses/python-django-web-development',
  '/software/introducing-data-analytics-2026-revolutionizing-business-intelligence-with-ai-enhanced-insights-and-seamless-integration': '/courses/data-analytics-training-course',
  '/software/introducing-creo-parametric-2026-transforming-cad-with-ai-driven-design-intelligence': '/courses/creo-parametric-course',
  '/software/introducing-cctv-2026-revolutionizing-video-surveillance-with-ai-powered-analytics-and-extended-reality-integration': '/courses/cctv-training-in-dubai',
  '/software/introducing-ccna-2026-revolutionizing-network-certification-with-ai-powered-analytics-and-extended-reality-integration': '/courses/ccna-course-in-dubai',
  '/software/introducing-autodesk-inventor-2026-next-generation-mechanical-design-with-intelligent-engineering-technology': '/courses/autodesk-inventor-course',
  '/software/introducing-autocad-civil-3d-2026-transforming-infrastructure-design-with-ai-and-reality-capture': '/courses/autocad-civil-3d-training-course-in-dubai',
  '/software/introducing-autocad-2026-revolutionizing-design-with-ai-powered-tools-and-enhanced-collaboration': '/courses/autocad-training-course-in-dubai-4',
  '/software/introducing-archicad-2026-revolutionizing-architectural-design-with-ai-enhanced-bim-and-immersive-visualization': '/courses/archicad-course',
  '/software/introducing-3ds-max-2026-transforming-3d-creation-with-ai-powered-animation-and-real-time-ray-tracing': '/courses/3ds-max-training-course-in-dubai',
  '/software/interior-design-in-2026-how-bioadaptive-materials-spatial-computing-and-sustainability-are-reshaping-living-spaces': '/courses/interior-design-training-course-in-dubai',
  '/software/digital-marketing-in-2026-how-ai-immersive-experiences-and-privacy-first-strategies-are-reshaping-the-landscape': '/courses/digital-marketing-course',
  '/software/canva-2026-democratizing-design-with-revolutionary-ai-powered-creation-tools': '/courses/canva-course-in-dubai',
  '/software/c-2026-revolutionizing-systems-programming-with-ai-enhanced-development-and-modern-capabilities': '/courses/c-course',
  '/software/adobe-xd-2026-revolutionizing-design-with-ai-enhanced-features-and-seamless-collaboration': '/courses/adobe-xd-course-in-dubai',
  '/blog/top-5-new-features-in-revit-mep-2025-that-will-transform-your-workflow': '/courses/revit-mep-training-course-in-dubai',
};

async function main() {
  const changes = [];
  const ops = [];
  for (const [from, to] of Object.entries(RETIRE)) {
    const [, section, slug] = from.split('/');
    const post = await prisma.blogPost.findUnique({ where: { slug }, select: { id: true, section: true, isPublished: true } });
    if (!post) { console.warn('WARN no post', slug); continue; }
    if ((post.section || 'blog') !== section) { console.warn('WARN section mismatch', slug, post.section); continue; }
    if (post.isPublished) {
      ops.push(prisma.blogPost.update({ where: { id: post.id }, data: { isPublished: false } }));
      changes.push({ kind: 'post', record: from, field: 'isPublished', before: 'published', after: 'unpublished' });
    }
    const existing = await prisma.redirect.findUnique({ where: { fromPath: from } });
    if (!existing || existing.toPath !== to) {
      ops.push(prisma.redirect.upsert({ where: { fromPath: from }, create: { fromPath: from, toPath: to, statusCode: 301 }, update: { toPath: to, statusCode: 301 } }));
      changes.push({ kind: 'redirect', record: from, field: '301', before: existing ? existing.toPath : '', after: to });
    }
  }
  console.log(`${changes.length} changes (${Object.keys(RETIRE).length} posts)`);
  if (OUT) fs.writeFileSync(OUT, JSON.stringify({ changes }, null, 1));
  if (DRY || !ops.length) return;
  await prisma.$transaction(ops);
  for (const t of ['blog-posts', 'redirects']) console.log('revalidated', t, await revalidateTag(t));
}

if (require.main === module) main().catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => prisma.$disconnect());
