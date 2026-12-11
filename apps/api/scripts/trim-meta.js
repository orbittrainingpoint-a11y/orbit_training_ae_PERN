require('dotenv').config();
const { prisma } = require('@orbit/db');

// Trimmed to fit Google's practical SERP snippet limits (~65 chars for titles,
// ~160 for descriptions) without dropping the primary keyword, "Dubai" locality
// signal, or changing the meaning of the original copy. Length is not a Google
// ranking factor; this only prevents mid-word/mid-clause truncation in SERPs.
const TITLES = {
  'ai-web-development-course-in-dubai': 'AI Web Development Course in Dubai | Orbit Training Center',
  'cctv-training-in-dubai': 'CCTV Installation & Maintenance Course in Dubai | Orbit Training',
  'fintech-development-course-in-dubai': 'Fintech & Blockchain Course in Dubai | Fintech Development',
  'graphic-design-training-in-dubai': 'Graphic Design Course in Dubai | Orbit Training Center',
  'lumion-training-course-in-dubai': 'Lumion Visualization Course in Dubai | Orbit Training Center',
  'mern-stack-course-in-dubai': 'MERN Stack Development Course in Dubai | Orbit Training Center',
  'node-js-course-in-dubai': 'Node.js Development Course in Dubai | Orbit Training Center',
  'python-flask-web-development': 'Python Flask Development Course in Dubai | Orbit Training Center',
  'quickbooks-accounting-course-in-dubai': 'QuickBooks Accounting Course in Dubai | Orbit Training Center',
  'react-js-course-in-dubai': 'React.js Development Course in Dubai | Orbit Training Center',
  'revit-facade-design-training-course-in-dubai': 'Revit Facade Design Course in Dubai | Orbit Training Center',
  'revit-infrastructure-training-course-in-dubai': 'Revit Infrastructure Course in Dubai | Orbit Training Center',
  'search-engine-optimization-training': 'Search Engine Optimization Course in Dubai | Orbit Training',
  'social-media-marketing-course': 'Social Media Marketing Course in Dubai | SMM Training',
  'vue-js-course-in-dubai': 'Vue.js Development Course in Dubai | Orbit Training Center',
  'website-development-course': 'Website Development Course in Dubai | Orbit Training Center',
  'windows-server-course-in-dubai': 'Windows Server Course in Dubai | Active Directory Training',
};

const DESCRIPTIONS = {
  '3d-printing-course': 'Join our 3D printing course in Dubai, available in-person and online. Learn to design, slice, and print functional 3D objects using industry-standard tools.',
  '3ds-max-training-course-in-dubai': 'Join our 3DS Max course in Dubai, available in-person and online. Learn 3D modeling, texturing, lighting, and photorealistic rendering using 3ds Max.',
  'accounting-course-in-dubai': 'Join our Accounting course in Dubai! Master bookkeeping, taxes, and financial reporting with hands-on training. Earn an accounting certification today.',
  'advance-excel-course-in-dubai': "Join Orbit Training Center's Advance Excel course in Dubai, available in-person and online. Master advanced formulas, PivotTables, VBA macros, and Power Query.",
  'after-effects-course': 'Join our After Effects Course in Dubai to master motion graphics, VFX, and video editing. Industry-standard training with expert instructors.',
  'ai-marketing-course-in-dubai': 'Master AI Marketing in Dubai with our comprehensive, project-based course. Learn cutting-edge AI marketing skills, get certified, and boost your career.',
  'ai-web-development-course-in-dubai': 'Join our AI Web Development course in Dubai! Master AI tools, HTML, CSS, and JavaScript to build dynamic websites. Earn AI certification today.',
  'allplan-course-in-dubai': 'Join our Allplan course in Dubai, available in-person and online. Learn to design, model, and document architecture, structural engineering, and MEP projects.',
  'archicad-course': "Join Orbit Training Center's ArchiCAD course in Dubai, available in-person and online. Learn to design, model, and document buildings using Graphisoft ArchiCAD.",
  'autocad-civil-3d-training-course-in-dubai': 'Join our AutoCAD Civil 3D training course in Dubai, available in-person and online. Learn to design road alignments and terrain surfaces.',
  'autocad-electrical-course': 'Join our AutoCAD Electrical course in Dubai, available in-person and online. Learn to design, draft, and document electrical control systems.',
  'autocad-training-course-in-dubai-4': 'Join our professional AutoCAD course in Dubai, available both in-person and online. Learn to draft precise 2D technical drawings and build detailed 3D models.',
  'azure-server-course-in-dubai': "Join Orbit Training Center's Azure Server course in Dubai, available in-person and online. Learn to deploy, administer, and secure Azure SQL databases.",
  'bim-manager-training-program': "Master BIM with Orbit Digital's BIM Manager Training in Dubai. Expert-led Revit & Navisworks courses for architects & engineers. Enroll for a FREE consultation.",
  'blender-3d-animation-course-training-in-dubai': 'Join our Blender 3D Animation Course in Dubai, available both in-person and online. Learn to model, texture, rig, and animate 3D scenes using Blender.',
  'c-course': 'Join our Professional C++ Programming course in Dubai, available both in-person & online. Learn the fundamentals and advanced techniques in C++.',
  'catia-course-in-dubai': 'Join our professional CATIA course in Dubai, available in-person and online. Learn to design, model, and manufacture complex 3D parts and assemblies.',
  'ccna-course-in-dubai': "Join our CCNA course in Dubai, available in-person and online. Learn to configure, manage, and troubleshoot networks per Cisco's CCNA curriculum.",
  'ccnp-course-in-dubai': 'Join the CCNP course in Dubai at Orbit Training Center, available in-person and online. Gain advanced Cisco certification skills in CCNP Enterprise & Security.',
  'cctv-training-in-dubai': 'Join our CCTV installation course in Dubai, available both in-person and online. Learn to install, configure, and maintain analog and IP-based CCTV systems.',
  'creo-parametric-course': "Master Creo Parametric with Dubai's top project-based training program. From basics to advanced 3D modeling, gain in-demand CAD skills for UAE engineering jobs.",
  'data-analytics-training-course': "Join Orbit Training Center's Data Analytics training course in Dubai, offered in-person and online. Learn to collect, clean, analyse, and visualise data.",
  'digital-marketing-course': 'Join our Digital Marketing course in Dubai, available both in-person and online. Master Google Ads, SEO, social media marketing, email campaigns, and analytics.',
  'dynamo-course': 'Join our Dynamo training course in Dubai, available both in-person and online. Learn to automate repetitive BIM tasks and build parametric design scripts.',
  'enscape-render-course': "Join Orbit Training Center's Enscape course in Dubai, available in-person and online. Learn to produce photorealistic renders and real-time walkthroughs.",
  'essential-networking-course': 'Join our Essential Networking Course in Dubai for hands-on, project-based training. Get certified and learn skills that meet UAE industry standards.',
  'etabs-structure-course-training-in-dubai': 'Join our ETABS Structure course in Dubai, available both in-person and online. Learn to model, analyse, and design multi-storey reinforced concrete structures.',
  'figma-ui-ux-course-in-dubai': 'Join our Figma UI & UX course in Dubai, available in-person and online. Learn to design, prototype, and deliver production-ready user interfaces.',
  'fortinet-firewall-course': 'Join the Fortinet Firewall course in Dubai. Gain hands-on training with expert instructors, learn to configure advanced firewalls, and earn a certification.',
  'fusion-360-training-course-in-dubai': 'Join our Autodesk Fusion 360 course in Dubai, available both in-person and online. Learn to design, simulate, and prepare products for manufacturing.',
  'graphic-design-training-in-dubai': 'Join our Graphic Designing Course in Dubai, available in-person and online. Master Adobe Photoshop, Illustrator, InDesign, and Corel Draw.',
  'grasshopper-course-in-dubai': "Join Orbit Training Center's Grasshopper course in Dubai, available in-person and online. Learn parametric and computational design using Rhino Grasshopper.",
  'html-web-development-course': 'Join our Frontend Development course in Dubai, available in-person and online. Master HTML, CSS, JavaScript, and Tailwind CSS to build responsive websites.',
  'illustrator-course-in-dubai': 'Join our Adobe Illustrator Course in Dubai, available in-person and online. Learn to create vector graphics, logos, brand identities, icons, and illustrations.',
  'interior-design-certified-diploma-course-dubai': 'Job-oriented Interior Design Diploma in Dubai - 3-Month or 6-Month tracks covering AutoCAD, 3ds Max, SketchUp, and V-Ray. KHDA-aligned certificate.',
  'interior-design-training-course-in-dubai': "Enroll in Orbit Training Center's 3-month Interior Design course in Dubai - a certificate program for aspiring designers in Architecture and Construction.",
  'invetor-course': 'Join our Autodesk Inventor course in Dubai, available in-person and online. Learn to create 3D parametric parts, assemblies, and sheet metal designs.',
  'javascript-course': "Join Orbit Training Center's JavaScript course in Dubai, offered in-person and as a live online class. Learn to build interactive websites and dynamic web apps.",
  'lumion-training-course-in-dubai': 'Join our Lumion training course in Dubai, available in-person and online. Learn to create photorealistic architectural renders and walkthrough animations.',
  'mern-stack-course-in-dubai': 'Join our MERN Stack Development course in Dubai, available in-person and online. Learn to build web apps using MongoDB, Express.js, React, and Node.',
  'microsoft-office-advance-course': 'Join our Microsoft Office course in Dubai, available in-person and online. Master Excel, Word, PowerPoint, and Outlook through practical, real-world exercises.',
  'microsoft-project-course': 'Join our Microsoft Project course in Dubai, available in-person and online. Learn to plan, schedule, and track tasks and control project budgets.',
  'navisworks-course': 'Join our Navisworks course in Dubai, available both in-person and online. Learn to perform clash detection and 4D construction simulation.',
  'node-js-course-in-dubai': "Join Orbit Training Center's Node.js Development Course in Dubai, available both in-person and online. Build scalable REST APIs and real-time server apps.",
  'php-laravel-course-in-dubai': 'Join our PHP Laravel course in Dubai, available both in-person and online. Learn to build database-driven web applications using the Laravel PHP framework.',
  'planswift-course': 'Join our PlanSwift course in Dubai, available both in-person and online. Learn to perform fast, accurate digital takeoffs and cost estimates.',
  'power-bi-course': 'Join our Power BI course in Dubai, available both in-person and online. Build skills in data modelling, DAX formulas, and interactive dashboard creation.',
  'premiere-pro-course-in-dubai': 'Join our Adobe Premiere Pro course in Dubai, available in-person and online. Learn to edit, colour grade, and deliver professional video projects.',
  'primavera-course-in-dubai-2': 'Join our Primavera P6 course in Dubai, available in-person and online. Build skills in project planning, scheduling, resource management, and cost control.',
  'pvsyst-course-in-dubai': 'Enroll in our PVsyst course in Dubai, available in-person and online. Master solar PV system simulation for energy yield analysis and shading assessment.',
  'python-course-in-dubai': 'Join our Python course in Dubai, available both in-person and online. Build practical skills in Python coding, data structures, and automation.',
  'python-django-web-development': "Join our Python Django Web Development course in Dubai, available in-person and online. Learn to build scalable web apps using Django's MVT architecture.",
  'react-js-course-in-dubai': 'Join our React.js Development Course in Dubai, available both in-person and online. Learn to build dynamic, component-based web interfaces using React.js.',
  'revit-architecture-training-course-dubai': 'Join our Revit Architecture course in Dubai, available both in-person and online. Learn to create intelligent 3D BIM models and construction documents.',
  'revit-bim-training-course': 'Enroll in our Revit BIM course in Dubai, available in-person and online. Master Revit Architecture, Structure, MEP, Navisworks, and BIM 360 Collaborate.',
  'revit-facade-design-training-course-in-dubai': 'Join our Revit Facade Design training course in Dubai, available both in-person and online. Learn to model, document, and detail building facades.',
  'revit-infrastructure-course-in-dubai-2': 'Learn Infrastructure BIM and AutoCAD Civil 3D in Dubai. Model roads, utilities, and site infrastructure to Dubai Municipality BIM standards. KHDA-aligned.',
  'revit-infrastructure-training-course-in-dubai': 'Join our Revit Infrastructure course in Dubai, available in-person and online. Learn to model, document, and coordinate civil infrastructure projects.',
  'revit-mep-training-course-in-dubai': 'Join our Revit MEP training course in Dubai, available in-person and online. Learn to design and model Mechanical, Electrical, and Plumbing systems.',
  'revit-structure-training-in-dubai': 'Join our Revit Structure training course in Dubai, available both in-person and online. Learn to model reinforced concrete buildings.',
  'safe-structure-course-training-in-dubai': 'Join our SAFE Structure course in Dubai, available both in-person and online. Learn to design and analyse flat slabs, mat foundations, and raft foundations.',
  'sap2000-course': 'Join our SAP2000 course in Dubai, available in-person and online. Learn to model, analyse, and design reinforced concrete and steel structures.',
  'sketch-ui-ux-course': 'Join our Sketch UI & UX course in Dubai! Master user-friendly design, wireframes, and prototypes with hands-on training. Earn your Sketch certification.',
  'sketchup-training-course-in-dubai': 'Join our SketchUp training course in Dubai, available in-person & online. Learn to create detailed 3D models, interior layouts, and architectural visuals.',
  'social-media-marketing-course': "Join Orbit's Social Media Marketing course in Dubai. Hands-on training in Facebook, Instagram & LinkedIn strategy, paid ads, and analytics.",
  'solar-professional-course': 'Join our Solar Course in Dubai, available in-person and online. Covers solar PV system design, installation, and DEWA Shams Dubai compliance.',
  'solar-technician-training-course': 'Enroll in our Solar Technician Course in Dubai, available in-person and online. Build hands-on skills in solar panel installation and system maintenance.',
  'solidworks-course-dubai': 'Join our SolidWorks course in Dubai, available in-person and online. Learn to build 3D parametric models, detailed assemblies, and engineering drawings.',
  'staad-pro-course': 'Join our STAAD Pro course in Dubai, available in-person and online. Learn to model, analyse, and design concrete and steel structures.',
  'tekla-structure-training-in-dubai': "Join Orbit Training Center's Tekla Structures course in Dubai, available in-person and online. Learn to build detailed 3D structural BIM models.",
  'vectorworks-course': 'Join our Vectorworks course in Dubai, available in-person and online. Learn architectural design, 3D BIM modeling, landscape planning, and stage design.',
  'vibe-coding-course': "Join Orbit Training Center's Vibe Coding course in Dubai, available in-person and online. Learn to build real apps, websites, and automation tools with AI.",
  'video-editing-course': "Master video editing with Dubai's best hands-on training course. From basics to advanced techniques, our project-based course builds in-demand skills.",
  'vray-training-course-in-dubai': "Master V-Ray rendering with Dubai's leading training program. Learn photorealistic visualization from industry experts in project-based sessions.",
  'webflow-development-course-in-dubai': 'Join our Webflow development course in Dubai! Master no-code web design, responsive layouts, and animations with hands-on training.',
  'website-development-course': 'Join our Website Development Course in Dubai, available both in-person and online. Learn to build dynamic, responsive websites and full-stack web applications.',
  'windows-server-course-in-dubai': 'Join the Windows Server Course in Dubai and learn server administration from industry experts. Get hands-on training with real-world projects.',
};

async function main() {
  const dryRun = process.argv.includes('--dry-run');
  const slugs = new Set([...Object.keys(TITLES), ...Object.keys(DESCRIPTIONS)]);
  let violations = 0;

  for (const slug of slugs) {
    const course = await prisma.course.findUnique({ where: { slug }, select: { id: true, metaTitle: true, metaDescription: true } });
    if (!course) { console.log('MISSING SLUG:', slug); continue; }

    const data = {};
    if (TITLES[slug]) {
      if (TITLES[slug].length > 65) { console.log('TITLE STILL TOO LONG', slug, TITLES[slug].length); violations++; }
      data.metaTitle = TITLES[slug];
    }
    if (DESCRIPTIONS[slug]) {
      if (DESCRIPTIONS[slug].length > 160) { console.log('DESC STILL TOO LONG', slug, DESCRIPTIONS[slug].length); violations++; }
      data.metaDescription = DESCRIPTIONS[slug];
    }

    if (dryRun) {
      if (data.metaTitle) console.log(`[title] ${slug}: ${course.metaTitle.length} -> ${data.metaTitle.length}`);
      if (data.metaDescription) console.log(`[desc]  ${slug}: ${course.metaDescription.length} -> ${data.metaDescription.length}`);
    } else {
      await prisma.course.update({ where: { id: course.id }, data });
    }
  }

  console.log(dryRun ? '\nDry run complete.' : '\nUpdate complete.', `${violations} length violations.`);
  await prisma.$disconnect();
}

main();
