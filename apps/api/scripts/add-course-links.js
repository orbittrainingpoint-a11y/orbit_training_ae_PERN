/**
 * Missing internal links between related courses (Orbit_Compiled_Course_Ranking_and_Trimming_Plan.docx, 4.6).
 * Adds one short paragraph to each source course, right after its opening introduction
 * (before the first heading of fullDescription1, or at the end of its first section when
 * the text starts with a heading), linking to the related courses.
 *
 *   node scripts/add-course-links.js            # dry run
 *   node scripts/add-course-links.js --apply
 * Safe to re-run: a source that already links to all its targets is skipped.
 */
require('dotenv').config();
const { prisma } = require('@orbit/db');

const APPLY = process.argv.includes('--apply');

// {Slug|anchor} becomes a link to /courses/slug.
const LINKS = {
  'revit-structure-training-in-dubai': 'Structural engineers often pair Revit Structure with analysis and detailing software. For those next steps, see our {robot-structural-analysis-course-in-dubai|Robot Structural Analysis course}, {tekla-structure-training-in-dubai|Tekla Structures course} and {allplan-course-in-dubai|Allplan course}.',
  'revit-mep-training-course-in-dubai': 'If lighting layouts are part of your MEP work, our {dialux-course-in-dubai|DIALux course} covers indoor and outdoor lighting calculations.',
  'openroads-course-in-dubai': 'OpenRoads Designer runs on the MicroStation platform, so our {bentley-microstation-course-in-dubai|Bentley MicroStation course} is a useful companion for drafting and file management.',
  'enscape-render-course': 'Enscape renders models built in design software such as Revit; if you are new to modelling, start with our {revit-architecture-training-course-dubai|Revit Architecture course}. For another real-time rendering tool, compare it with our {twinmotion-course-in-dubai|Twinmotion course}.',
  'sketchup-training-course-in-dubai': 'If you also need 2D drawings and BIM from the same software, see our {vectorworks-course|Vectorworks course}.',
  'autocad-electrical-course': 'Electrical drafters who move into solar projects can continue with our {solar-professional-course|Solar PV course}, which covers on-grid, off-grid and hybrid system design.',
  'ccnp-course-in-dubai': 'CCNP builds on CCNA-level knowledge. If you still need that foundation, take our {ccna-course-in-dubai|CCNA course}, or our {ccna-200-301-exam-preparation-course-dubai|CCNA 200-301 Exam Prep course} if you are preparing for the exam itself.',
  'windows-server-course-in-dubai': 'If you are new to IT, our {comptia-course-in-dubai|CompTIA course} covers the hardware, networking and security basics that server administration builds on.',
  'aws-server-course-in-dubai': 'To practise server setup and security on a single server, see our {vps-server-course-in-dubai|VPS Server course}.',
  'javascript-course': 'JavaScript builds on HTML and CSS, so complete beginners may want to start with our {html-web-development-course|HTML & CSS course}. Developers interested in payments and digital banking can continue with our {fintech-development-course-in-dubai|Fintech Development course}.',
  'react-js-course-in-dubai': 'To use React in a full application with a server and database, continue with our {mern-stack-course-in-dubai|MERN Stack course}.',
  'figma-ui-ux-course-in-dubai': 'If your team designs in Sketch rather than Figma, see our {sketch-ui-ux-course|Sketch UI/UX course}.',
  'illustrator-course-in-dubai': 'To place your illustrations in brochures and multi-page layouts, continue with our {adobe-indesign-course-in-dubai|Adobe InDesign course}.',
  'digital-marketing-course': 'If you sell online, our {e-commerce-marketing|E-commerce Marketing course} applies these skills to online stores, product pages and ads.',
  'accounting-course-in-dubai': 'For accounting staff who handle bank payments, our {swift-banking-operations-course-in-dubai|SWIFT Banking course} covers payment messages and trade finance.',
  'quickbooks-accounting-course-in-dubai': 'If your role includes international payments, our {swift-banking-operations-course-in-dubai|SWIFT Banking course} explains how banks send and settle them.',
  'revit-bim-training-course': 'Teams that exchange drawings with consultants working in Bentley software can learn that platform in our {bentley-microstation-course-in-dubai|Bentley MicroStation course}.',
  'autocad-training-course-in-dubai-4': 'AutoCAD skills carry over to other CAD software such as MicroStation, taught in our {bentley-microstation-course-in-dubai|Bentley MicroStation course}. If you draw interiors, continue with our {interior-design-training-course-in-dubai|Interior Design course}.',
  'graphic-design-training-in-dubai': 'To turn your designs into tutorial or screen-recorded videos, see our {camtasia-course|Camtasia course}.',
  'blender-3d-animation-course-training-in-dubai': 'To present your 3D work in recorded walkthroughs and tutorials, see our {camtasia-course|Camtasia course}.',
  'essential-networking-course': 'After this course, the usual next step is Cisco certification: our {ccna-200-301-exam-preparation-course-dubai|CCNA 200-301 Exam Prep course}, and later our {ccnp-encor-350-401-preparation-course-dubai|CCNP ENCOR course}. Networking skills also apply to IP camera systems in our {cctv-training-in-dubai|CCTV course} and to database servers in our {oracle-database-course|Oracle Database course}.',
  'python-course-in-dubai': 'Python leads into AI work in our {ai-llm-course-in-dubai|AI LLM course}. For full-stack JavaScript web development, see our {mern-stack-course-in-dubai|MERN Stack course}.',
  'ccna-course-in-dubai': 'Network engineers who also look after database servers can add our {oracle-database-course|Oracle Database course}.',
  'autocad-civil-3d-training-course-in-dubai': 'For mapping and spatial analysis alongside Civil 3D, see our {qgis-course-in-dubai|QGIS course}. To combine Civil 3D with Revit for roads and utilities, see our {revit-infrastructure-course-in-dubai-2|Infrastructure BIM course}.',
  'infraworks-course-in-dubai': 'For GIS mapping and terrain analysis with free software, see our {qgis-course-in-dubai|QGIS course}.',
  'vray-training-course-in-dubai': 'V-Ray is often used with SketchUp, which we teach in our {sketchup-training-course-in-dubai|SketchUp course}. For 2D drafting and BIM in one program, see our {vectorworks-course|Vectorworks course}.',
  'bim-manager-training-program': 'Clash detection is a core part of BIM coordination; learn it in depth in our {navisworks-course|Navisworks course}.',
  'revit-infrastructure-training-course-in-dubai': 'Infrastructure models often start from road and terrain design done in Civil 3D, which we teach in our {autocad-civil-3d-training-course-in-dubai|Civil 3D course}.',
  'cost-x-training-course-in-dubai': 'To learn the measurement and BOQ work that CostX takeoffs feed into, see our {quantity-surveying-course|Quantity Surveying course}.',
  'advance-excel-course-in-dubai': 'To cover Word and PowerPoint as well, see our {microsoft-office-advance-course|Microsoft Office course}.',
  'node-js-course-in-dubai': 'To build the front end for your Node.js APIs, see our {react-js-course-in-dubai|React.js course}.',
  'mern-stack-course-in-dubai': 'To go deeper on the server side of the stack, see our {node-js-course-in-dubai|Node.js course}.',
  'wordpress-development-training': 'To code websites from scratch with HTML, CSS, JavaScript and PHP, see our {website-development-course|Website Development course}.',
  'webflow-development-course-in-dubai': 'For an open-source alternative to Webflow, compare it with our {wordpress-development-training|WordPress Development course}.',
  'html-web-development-course': 'To add PHP and MySQL back-end skills, continue with our {website-development-course|Website Development course}.',
  'canva-course-in-dubai': 'To plan and run the campaigns your Canva graphics are made for, see our {social-media-marketing-course|Social Media Marketing course}.',
};

const targets = (s) => [...s.matchAll(/\{([^|}]+)\|/g)].map((m) => m[1]);
const render = (s) => `<p>${s.replace(/&/g, '&amp;').replace(/\{([^|}]+)\|([^}]+)\}/g, '<a href="/courses/$1">$2</a>')}</p>`;

(async () => {
  const slugs = [...new Set([...Object.keys(LINKS), ...Object.values(LINKS).flatMap(targets)])];
  const courses = new Map((await prisma.course.findMany({ where: { slug: { in: slugs } } })).map((c) => [c.slug, c]));
  const work = [];
  let links = 0;
  for (const [src, text] of Object.entries(LINKS)) {
    const c = courses.get(src);
    const bad = [src, ...targets(text)].filter((s) => !courses.get(s)?.isPublished);
    if (bad.length) { console.log('!! not a published course:', bad.join(', ')); process.exitCode = 1; continue; }
    const body = `${c.fullDescription1 || ''}${c.fullDescription2 || ''}`;
    const todo = targets(text).filter((t) => !body.includes(`/courses/${t}"`));
    if (!todo.length) continue;
    if (todo.length !== targets(text).length) { console.log('!! partly linked already, check by hand:', src); process.exitCode = 1; continue; }
    const p = render(text);
    const html = c.fullDescription1 || '';
    // After the opening text; if the text starts with a heading, at the end of that first section.
    const heads = [...html.matchAll(/<h[2-4][\s>]/g)].map((m) => m.index);
    const at = heads.length && /\S/.test(html.slice(0, heads[0]).replace(/<[^>]+>/g, "")) ? heads[0] : heads[1] ?? -1;
    const next = at < 0 ? `${html}\n${p}` : `${html.slice(0, at)}${p}\n\n${html.slice(at)}`;
    work.push([c, next]);
    links += todo.length;
    console.log(`${src}: +${todo.length} (${at < 0 ? 'end' : `at ${at}`})\n   ${p}`);
  }
  console.log(`\n${work.length} pages, ${links} links${APPLY ? '' : ' (dry run)'}`);
  if (APPLY && work.length && !process.exitCode) {
    for (const [c, fullDescription1] of work) await prisma.course.update({ where: { id: c.id }, data: { fullDescription1 } });
    const { revalidateTag, revalidatePath } = require('../src/lib/revalidate');
    await revalidateTag('courses');
    const paths = work.map(([c]) => `/courses/${c.slug}`);
    for (const p of paths) await revalidatePath(p);
    console.log('applied; revalidated', paths.length);
    try { await require('../src/lib/indexnow').submitIndexNow(paths); } catch (e) { console.log('IndexNow:', e.message); }
  }
  await prisma.$disconnect();
})();
