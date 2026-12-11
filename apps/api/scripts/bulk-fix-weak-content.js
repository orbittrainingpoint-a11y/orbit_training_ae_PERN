require('dotenv').config();
const { prisma } = require('@orbit/db');

// Rewrites the generic "Welcome to the best X course in Dubai!" templated
// webDescription (and, where also templated, fullDescription1) for the 17
// real courses flagged by the bulk pass's heuristic. Skips
// fortinet-firewall-course deliberately — it's the deactivated duplicate that
// now only exists as a redirect target, so content there is never seen.
// fullDescription2 already got its heading/links/related-courses paragraph
// from the earlier bulk pass and is left alone here.

const DATA = {
  'chat-gpt-course-in-dubai': {
    webDescription: 'ChatGPT training at Orbit Training Centre takes you from the fundamentals of large language models through to practical, professional use of AI-driven chatbots and natural language tools. The course is hands-on throughout, so you build real AI-powered workflows rather than just learning the concepts in theory.\n\nBy the end of the course, you will be comfortable building and configuring conversational AI systems for real business use cases, and you receive an Orbit Training Centre certificate recognised by UAE employers.',
  },
  'quickbooks-accounting-course-in-dubai': {
    webDescription: 'QuickBooks training at Orbit Training Centre covers hands-on bookkeeping, payroll processing, and financial reporting inside QuickBooks, for both complete beginners and working accounting professionals. Training is project-based, so you work through real QuickBooks company files rather than just following demonstrations.\n\nBy the end of the course, you will be comfortable managing accounts and producing financial reports independently, backed by an Orbit Training Centre certificate recognised across Dubai’s finance sector.',
  },
  'quantity-estimation-course': {
    webDescription: 'Quantity Estimation training at Orbit Training Centre covers measuring and costing construction projects from drawings through to a finished estimate, for both complete beginners and professionals refining their existing skills. Training is project-based throughout, working from real drawing sets rather than abstract examples.\n\nBy the end of the course, you will be comfortable producing a construction cost estimate independently, with an Orbit Training Centre certificate recognised across Dubai’s construction sector.',
  },
  'fintech-development-course-in-dubai': {
    webDescription: 'Fintech Development training at Orbit Training Centre covers building financial technology applications, from payment integrations through to the core concepts of digital banking and blockchain systems that Dubai’s finance sector increasingly runs on. Training is project-based, so you build real fintech features rather than just studying the concepts.\n\nBy the end of the course, you will be comfortable building and integrating fintech features independently, with an Orbit Training Centre certificate recognised by UAE employers.',
  },
  'microsoft-dynamics-course': {
    webDescription: 'Microsoft Dynamics training at Orbit Training Centre covers Microsoft’s CRM and ERP platform, from core navigation through to the business processes that run on it, for professionals working in sales, operations, or finance roles. Training is hands-on, working directly inside a real Dynamics environment.\n\nBy the end of the course, you will be comfortable configuring and working inside Dynamics independently, with an Orbit Training Centre certificate recognised across Dubai’s business and enterprise sector.',
  },
  'essential-networking-course': {
    webDescription: 'Essential Networking training at Orbit Training Centre takes you from core networking concepts through to practical, hands-on configuration, led by Shabeer Ismail, an electrical and electronics engineering professional with 15 years of UAE training experience. The course suits both complete beginners and professionals building a networking foundation before specialising further.\n\nTraining is project-based throughout, working with real network equipment and simulations rather than slides alone, and you finish with an Orbit Training Centre certificate recognised by UAE employers.',
  },
  'odoo-accounting-course-in-dubai': {
    webDescription: 'Odoo Accounting training at Orbit Training Centre covers bookkeeping, invoicing, and financial reporting inside Odoo’s finance module, for both complete beginners and working accounting professionals. Training is hands-on throughout, working inside a real Odoo environment rather than just following along with slides.\n\nBy the end of the course, you will be comfortable managing day-to-day finance tasks inside Odoo independently, with an Orbit Training Centre certificate recognised across Dubai’s finance sector.',
  },
  'odoo-development-course-in-dubai': {
    webDescription: 'Odoo Development training at Orbit Training Centre covers building custom modules and integrating APIs on the Odoo framework using Python, for developers looking to specialise in ERP customisation. Training is project-based, so you build and deploy real custom modules rather than just studying the framework in theory.\n\nBy the end of the course, you will be comfortable developing and deploying Odoo customisations independently, with an Orbit Training Centre certificate recognised by UAE employers.',
  },
  'tally-accounting-course-in-dubai': {
    webDescription: 'Tally Accounting training at Orbit Training Centre covers bookkeeping, GST handling, and financial reporting inside Tally ERP, for both complete beginners and working accounting professionals. Training is hands-on throughout, working with real Tally company data rather than just following demonstrations.\n\nBy the end of the course, you will be comfortable managing accounts and GST documentation inside Tally independently, with an Orbit Training Centre certificate recognised across Dubai’s finance sector.',
  },
  'fortinet-fortigate-firewall-course-in-dubai': {
    webDescription: 'Fortinet FortiGate Firewall training at Orbit Training Centre covers configuring firewalls, security policies, and VPNs on real FortiGate hardware, led by Shabeer Ismail, an electrical and electronics engineering professional with 15 years of UAE training experience across networking and security. The course prepares you toward Fortinet NSE certification alongside the practical configuration skills themselves.\n\nTraining is hands-on throughout, working directly on FortiGate devices rather than just studying the theory, and you finish with an Orbit Training Centre certificate recognised across Dubai’s IT security sector.',
    fullDescription1Heading: '<h3>What Is Fortinet FortiGate Firewall?</h3>\n<p>FortiGate is Fortinet’s firewall and network security platform, used to configure security policies, VPNs, and intrusion prevention for business networks. This course covers FortiGate configuration and management hands-on, preparing you for real network security roles and Fortinet NSE certification alongside the practical skills themselves.</p>',
  },
  'webflow-development-course-in-dubai': {
    webDescription: 'Webflow training at Orbit Training Centre covers building and launching responsive, no-code websites, including animations and CMS-driven content, for both complete beginners and working designers moving into no-code development. Training is project-based, so you build and publish a real website rather than just following along with demonstrations.\n\nBy the end of the course, you will be comfortable designing and launching a Webflow site independently, with an Orbit Training Centre certificate recognised by UAE employers.',
  },
  'sketch-ui-ux-course': {
    webDescription: 'Sketch training at Orbit Training Centre covers UI/UX design fundamentals, wireframing, prototyping, and building responsive interfaces, for both complete beginners and working designers adding Sketch to their toolkit. Training is hands-on throughout, working on real design briefs rather than just following demonstrations.\n\nBy the end of the course, you will be comfortable designing and prototyping interfaces in Sketch independently, with an Orbit Training Centre certificate recognised by UAE employers.',
  },
  'vray-training-course-in-dubai': {
    webDescription: 'V-Ray training at Orbit Training Centre covers photorealistic rendering, from core lighting and materials concepts through to advanced visualization techniques used across Dubai’s architecture and interior design industry. Training is hands-on throughout, working on real rendering projects rather than just following along with demonstrations.\n\nBy the end of the course, you will be comfortable producing client-ready photorealistic renders independently, with an Orbit Training Centre certificate recognised across Dubai’s design and visualization sector.',
  },
  'framer-development-course-in-dubai': {
    webDescription: 'Framer training at Orbit Training Centre covers building responsive, interactive websites with advanced animations and reusable components, for both complete beginners and working designers moving into no-code development. Training is project-based, so you build and publish a real website rather than just following along with demonstrations.\n\nBy the end of the course, you will be comfortable designing and launching a Framer site independently, with an Orbit Training Centre certificate recognised by UAE employers.',
  },
  'video-editing-course': {
    webDescription: 'Video Editing training at Orbit Training Centre covers the full editing workflow, from footage organisation and cutting through to colour grading and audio mixing, for both complete beginners and working creative professionals. Training is project-based, so you build a real portfolio of edited work rather than just following along with demonstrations.\n\nBy the end of the course, you will be comfortable editing a complete project independently, with an Orbit Training Centre certificate recognised across Dubai’s media and creative industry.',
  },
  'creo-parametric-course': {
    webDescription: 'Creo Parametric training at Orbit Training Centre covers parametric 3D modelling for mechanical design, from core interface and modelling techniques through to assembly and drawing documentation. Training is hands-on throughout, working on real mechanical design projects rather than just following along with demonstrations.\n\nBy the end of the course, you will be comfortable modelling and documenting mechanical parts and assemblies independently, with an Orbit Training Centre certificate recognised across Dubai’s engineering sector.',
  },
  'revit-infrastructure-course-in-dubai-2': {
    webDescription: 'Infrastructure BIM training at Orbit Training Centre covers modelling roads, utilities, and site infrastructure in Revit, for both complete beginners and experienced BIM professionals specialising further. Training is project-based, working on real infrastructure modelling scenarios rather than just following along with demonstrations.\n\nBy the end of the course, you will be comfortable producing infrastructure BIM models independently, with an Orbit Training Centre certificate recognised across Dubai’s construction and infrastructure sector.',
  },
};

async function main() {
  for (const [slug, cfg] of Object.entries(DATA)) {
    const course = await prisma.course.findUnique({ where: { slug } });
    if (!course) { console.log('SKIP (not found):', slug); continue; }
    const data = { webDescription: cfg.webDescription };
    if (cfg.fullDescription1Heading) data.fullDescription1 = cfg.fullDescription1Heading;
    await prisma.course.update({ where: { slug }, data });
    console.log('Updated', slug);
  }
}

main()
  .catch((e) => { console.error(e); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
