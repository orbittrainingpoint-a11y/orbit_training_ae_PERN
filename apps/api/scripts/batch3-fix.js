require('dotenv').config();
const { prisma } = require('@orbit/db');

// Batch 3/10 (second round of 10). Two courses (AI Marketing, AWS Server) had
// the same generic "Welcome to..." templated intro as batch 2's weak group,
// plus no trainer mention despite having one assigned — rewritten. The other
// 8 just needed a heading, trainer link, external link, and related-courses
// paragraph.

const TRAINER_LINK = {
  Mukesh: ['mukesh-raiya', 'Mukesh Raiya'],
  Karthikayan: ['karthikayan-balamurugan', 'Karthikayan Balamurugan'],
  Shabeer: ['shabeer-ismail', 'Shabeer Ismail'],
};

const COURSES = {
  'ai-marketing-course-in-dubai': {
    rewrite: {
      webDescription: `AI Marketing training at Orbit Training Centre teaches both beginners and working marketers how to use AI tools inside a real marketing workflow — content generation, campaign optimisation, audience analysis, and automation — rather than treating AI as a separate add-on skill. The course is led by Mukesh Raiya, who brings his broader digital marketing and training background to the AI-specific tools covered here.

Training is hands-on throughout, so you leave with campaigns and content you have actually built, plus an Orbit Training Centre certificate recognised by UAE employers.`,
      fullDescription1: `<h3>What You Will Learn in This AI Marketing Course</h3>
<p>The course covers practical AI marketing tools and workflows — from AI-assisted content and ad copy generation through to campaign analysis and automation — so you can apply AI directly to real marketing tasks rather than just understanding the concepts in theory.</p>`,
    },
    trainer: 'Mukesh',
    trainerInsertAfter: 'led by ',
    related: ['search-engine-optimization-training', 'social-media-marketing-course', 'e-commerce-marketing'],
    relatedHeading: 'Related Marketing Courses at Orbit',
    relatedIntro: 'AI Marketing pairs well with',
  },
  'ai-prompt-engineering-course': {
    heading: '<h3>What Is Prompt Engineering?</h3>\n',
    related: ['chat-gpt-course-in-dubai', 'ai-llm-course-in-dubai', 'power-bi-course'],
    relatedHeading: 'Related AI Courses at Orbit',
    relatedIntro: 'This course pairs well with',
  },
  'ai-web-development-course-in-dubai': {
    heading: '<h3>What Is AI Web Development?</h3>\n',
    metaTitle: 'AI-Assisted Web Development Course in Dubai | Orbit Training Centre',
    related: ['mern-stack-course-in-dubai', 'python-django-web-development', 'webflow-development-course-in-dubai'],
    relatedHeading: 'Related Web Development Courses at Orbit',
    relatedIntro: 'This course pairs well with',
  },
  'allplan-course-in-dubai': {
    heading: '<h3>What Is Allplan?</h3>\n',
    externalFind: 'Allplan',
    externalOnce: true,
    externalUrl: 'https://www.allplan.com/',
    trainer: 'Mukesh',
    trainerFinds: [
      'Mukesh Raiya, trainer at Orbit Training Centre with 11 years of UAE experience, has traine',
      'Mukesh Raiya, a trainer with 11 years of UAE experience who has trained over 1,000 profess',
    ],
    related: ['autodesk-inventor-course', 'catia-course-in-dubai', 'autocad-electrical-course'],
    relatedHeading: 'Related CAD Courses at Orbit',
    relatedIntro: 'Allplan pairs well with',
  },
  'archicad-course': {
    heading: '<h3>What Is ArchiCAD?</h3>\n',
    trainer: 'Karthikayan',
    trainerFinds: [
      'Karthikayan Balamurugan, trainer at Orbit Training Centre with 15 years of experience, has',
      'Karthikayan Balamurugan, a trainer with 15 years of experience who has trained over 2,000 ',
    ],
    related: ['revit-bim-training-course', 'revit-structure-training-in-dubai', 'navisworks-course'],
    relatedHeading: 'Related BIM Courses at Orbit',
    relatedIntro: 'ArchiCAD pairs well with',
  },
  'autocad-training-course-in-dubai-4': {
    heading: '<h3>What Is AutoCAD?</h3>\n',
    trainer: 'Karthikayan',
    trainerFinds: [
      'Karthikayan Balamurugan, CAD and BIM trainer with 15 years of UAE experience, has trained ',
      'Karthikayan Balamurugan, a CAD and BIM trainer with 15 years of UAE experience who has tra',
    ],
    related: ['autocad-electrical-course', 'autodesk-inventor-course', 'catia-course-in-dubai'],
    relatedHeading: 'Related CAD Courses at Orbit',
    relatedIntro: 'AutoCAD pairs well with',
  },
  'autocad-civil-3d-training-course-in-dubai': {
    heading: '<h3>What Is AutoCAD Civil 3D?</h3>\n',
    trainer: 'Mukesh',
    trainerFinds: [
      'Mukesh Raiya, CAD and BIM trainer with 11 years of UAE experience, has trained over 1,000 ',
      'Mukesh Raiya, a CAD and BIM trainer with 11 years of UAE experience who has trained over 1',
    ],
    related: ['staad-pro-course', 'primavera-course-in-dubai-2', 'fusion-360-training-course-in-dubai'],
    relatedHeading: 'Related Civil &amp; Structural Courses at Orbit',
    relatedIntro: 'AutoCAD Civil 3D pairs well with',
  },
  'autocad-mep-course-in-dubai': {
    heading: '<h3>What Is AutoCAD MEP?</h3>\n',
    trainer: 'Karthikayan',
    trainerFinds: [
      'Karthikayan Balamurugan, trainer at Orbit Training Centre with 15 years of training experi',
      'Karthikayan Balamurugan, a trainer with 15 years of training experience who has trained ov',
    ],
    related: ['autocad-training-course-in-dubai-4', 'allplan-course-in-dubai', 'creo-parametric-course'],
    relatedHeading: 'Related CAD Courses at Orbit',
    relatedIntro: 'AutoCAD MEP pairs well with',
  },
  'autodesk-inventor-course': {
    heading: '<h3>What Is Autodesk Inventor?</h3>\n',
    externalFind: 'Autodesk Inventor',
    externalOnce: true,
    externalUrl: 'https://www.autodesk.com/products/inventor/overview',
    related: ['autocad-civil-3d-training-course-in-dubai', 'fusion-360-training-course-in-dubai', 'autocad-mep-course-in-dubai'],
    relatedHeading: 'Related CAD Courses at Orbit',
    relatedIntro: 'Autodesk Inventor pairs well with',
  },
  'aws-server-course-in-dubai': {
    rewrite: {
      webDescription: `AWS Server training at Orbit Training Centre covers hands-on cloud server administration on Amazon Web Services — EC2 instance deployment, server management, and cloud security configuration. The course is led by Shabeer Ismail, an electrical and electronics engineering professional with 15 years of UAE training experience across networking and IT infrastructure.

Training is practical throughout, so you work directly in a live AWS environment rather than just following slides, and you leave with an Orbit Training Centre certificate recognised by UAE employers.`,
      fullDescription1: `<h3>What Is AWS Server Administration?</h3>
<p><a href="https://aws.amazon.com/" target="_blank" rel="noopener noreferrer">Amazon Web Services (AWS)</a> is the cloud platform most widely used by Dubai businesses for hosting servers, applications, and infrastructure. This course covers deploying and managing EC2 server instances, configuring networking and security groups, and running a cloud environment in production rather than just in theory.</p>`,
    },
    trainer: 'Shabeer',
    trainerInsertAfter: 'led by ',
    related: ['linux-server-course-in-dubai', 'oracle-server-course', 'fortinet-fortigate-firewall-course-in-dubai'],
    relatedHeading: 'Related Server &amp; Networking Courses at Orbit',
    relatedIntro: 'AWS Server pairs well with',
  },
};

async function main() {
  for (const [slug, cfg] of Object.entries(COURSES)) {
    const course = await prisma.course.findUnique({
      where: { slug },
      include: { relatedFrom: { include: { relatedCourse: true } } },
    });
    if (!course) { console.log('SKIP (not found):', slug); continue; }

    let webDescription = course.webDescription;
    let fullDescription1 = course.fullDescription1 || '';
    let fullDescription2 = course.fullDescription2 || '';

    if (cfg.rewrite) {
      webDescription = cfg.rewrite.webDescription;
      fullDescription1 = cfg.rewrite.fullDescription1;
    } else if (cfg.heading) {
      fullDescription1 = cfg.heading + fullDescription1;
    }

    if (cfg.externalFind && cfg.externalOnce) {
      const idx = fullDescription1.indexOf(cfg.externalFind);
      if (idx !== -1 && !fullDescription1.slice(0, idx).includes('<a ')) {
        fullDescription1 = `${fullDescription1.slice(0, idx)}<a href="${cfg.externalUrl}" target="_blank" rel="noopener noreferrer">${cfg.externalFind}</a>${fullDescription1.slice(idx + cfg.externalFind.length)}`;
      }
    }

    if (cfg.trainerFinds) {
      const [trainerSlug, trainerName] = TRAINER_LINK[cfg.trainer];
      for (const find of cfg.trainerFinds) {
        if (!fullDescription2.includes(find)) { console.warn('  WARN trainer find missing:', slug); continue; }
        fullDescription2 = fullDescription2.replace(find, find.replace(trainerName, `<a href="/trainers/${trainerSlug}">${trainerName}</a>`));
      }
    } else if (cfg.trainer && cfg.trainerInsertAfter) {
      const [trainerSlug, trainerName] = TRAINER_LINK[cfg.trainer];
      fullDescription1 = fullDescription1.replace(cfg.trainerInsertAfter, `${cfg.trainerInsertAfter}<a href="/trainers/${trainerSlug}">${trainerName}</a>, `);
    }

    const relatedLinks = cfg.related
      .map((s) => course.relatedFrom.find((r) => r.relatedCourse.slug === s))
      .filter(Boolean)
      .map((r) => `<a href="/courses/${r.relatedCourse.slug}">${r.relatedCourse.name}</a>`);
    if (relatedLinks.length) {
      fullDescription2 += `\n<h3>${cfg.relatedHeading}</h3>\n<p>${cfg.relatedIntro} ${relatedLinks.join(', ')}.</p>`;
    } else {
      console.warn('  WARN no related links resolved for', slug);
    }

    const data = { webDescription, fullDescription1, fullDescription2 };
    if (cfg.metaTitle) data.metaTitle = cfg.metaTitle;

    await prisma.course.update({ where: { slug }, data });
    console.log('Updated', slug);
  }
}

main()
  .catch((e) => { console.error(e); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
