require('dotenv').config();
const { prisma } = require('@orbit/db');

// Seeds the `pages` CMS rows for the 6 static pages (Home, About Us, Contact Us, Career
// listing, For Corporate, Thank You) with `sections` that exactly match the hardcoded
// copy currently in each page component's DEFAULT_SECTIONS fallback — this is a plumbing
// change (wiring the CMS up), not a content rewrite, so the live site must look identical
// before and after this seed runs.
const PAGES = [
  {
    slug: 'home',
    title: 'Home',
    metaTitle: null,
    metaDescription: null,
    sections: {
      hero: {
        eyebrow: 'Join Our Free Workshop Programs',
        title: 'Best Professional {{Training Institute}} Where {{Professionals}} can Upgrade their {{Skills}}',
        subtitle: 'Orbit Training in Dubai provides a variety of over 60+ professional certification courses across diverse fields.',
      },
      stats: [
        { value: '60+', label: 'Certified courses' },
        { value: '5,000+', label: 'Professionals trained' },
        { value: 'KHDA', label: 'Certified center' },
      ],
      vocational: {
        eyebrow: 'Hands-on & job-ready',
        title: 'Explore Our Best {{Vocational Skills}}',
      },
      faq: {
        eyebrow: 'FAQ',
        title: 'Common Questions Answered Here and About {{Our Institute}}',
      },
    },
  },
  {
    slug: 'about-us',
    title: 'About Us',
    metaTitle: 'About Us',
    metaDescription: 'Founded in 2023, Orbit Training Center bridges the gap between academic education and industry-ready skills across Dubai and the UAE.',
    sections: {
      hero: {
        eyebrow: 'About Orbit',
        title: 'About Orbit Training Center',
        subtitle: 'Bridging the gap between academic education and industry-ready skills across Dubai and the UAE.',
      },
      intro: [
        'Founded in 2023, Orbit Training bridges the gap between academic education and industry skills in Dubai and the UAE. With over 15 years of experience, our founder recognized the need for hands-on vocational training. We offer 50+ certificate programs and have successfully trained over 400 students from diverse backgrounds.',
        'Our expert instructors bring current industry experience, ensuring our programs align with the latest market trends. Our focus on practical, real-world learning has earned us recognition from WSU California. With an outstanding 4.9/5 student satisfaction score, we aim to empower 10,000 learners annually, equipping them with the skills needed for rewarding careers in their chosen fields. Our commitment to continuous improvement and innovation ensures that we remain at the forefront of vocational education in the region.',
      ],
      mission: {
        heading: 'Orbit Training Center {{Mission}}',
        body: 'Our mission at Orbit Training is to be a pioneer in skill-based education by delivering impactful, industry-focused training through continuously expanding our course portfolio based on market insights and employer demands. We are committed to equipping classrooms with state-of-the-art equipment and infrastructure to simulate real work environments, hiring only the most qualified industry experts as trainers, and developing symbiotic partnerships with leading companies across sectors to facilitate internships, projects and job placements for our trainees.',
      },
      vision: {
        heading: 'Orbit Training Center {{Vision}}',
        body: 'Our vision at Orbit Training is to become the leading vocational training provider in the United Arab Emirates. We aim to empower individuals with practical skills and qualifications that are in demand by local and global industries. Through our hands-on training programs, we want to equip students with career-ready competencies so that they can excel in their chosen fields, and cultivate a spirit of lifelong learning at our institute.',
      },
    },
  },
  {
    slug: 'contact-us',
    title: 'Contact Us',
    metaTitle: 'Contact Us',
    metaDescription: 'Get in touch with Orbit Training Center Dubai — send a query, book a free demo, or find us on the map.',
    sections: {
      hero: {
        eyebrow: 'Get in Touch',
        title: 'Contact Orbit Training Center',
        subtitle: 'Send a query, ask about a course, or reach out directly — our team replies the same day.',
      },
      address: {
        line1: '211, Pinnacle Building, Sheikh Zayed Road,',
        line2: 'Al Barsha 1, Dubai, UAE',
        mapQuery: 'Orbit Training Center, 211, Pinnacle Sheikh Zayed Road, Al Barsha Dubai, United Arab Emirates',
      },
      whatsapp: '+971 58 227 4991',
      whatsappHref: 'https://wa.me/971582274991',
      landline: '+971 4 885 7590 (landline)',
      landlineHref: 'tel:+97148857590',
      email: 'training@orbittraining.ae',
      formats: 'Every course runs in-person at our Dubai campus or as live online classes with the same trainer and content — choose whichever fits your schedule.',
    },
  },
  {
    slug: 'career',
    title: 'Careers (listing)',
    metaTitle: 'Careers',
    metaDescription: 'Current job openings at Orbit Training Center, Dubai.',
    sections: {
      hero: {
        eyebrow: 'Join Our Team',
        title: 'Careers at Orbit Training Center',
        subtitle: 'Open positions across our Dubai campus — explore current openings below.',
      },
      emptyMessage: 'No open positions right now — check back soon.',
    },
  },
  {
    slug: 'for-corporate',
    title: 'For Corporate',
    metaTitle: 'Corporate Training Programs in Dubai | Employee Upskilling',
    metaDescription: "Orbit Training Center delivers customized, project-based technical training for companies across Dubai's engineering, construction, IT, and design sectors — on-site at your office, at our Dubai campus, or fully online. KHDA-aligned certification, trusted by Wattz, Emkaan, GBI, Crescent Engineering, HunterDouglas, and Svitzer.",
    sections: {
      hero: {
        eyebrow: 'For Corporate',
        title: "Give Your Team Skills They'll Actually Use on the Job",
        subtitle: "Orbit Training Center delivers customized, project-based technical training for companies across Dubai's engineering, construction, IT, and design sectors — on-site at your office, at our Dubai campus, or fully online.",
      },
    },
  },
  {
    slug: 'thank-you',
    title: 'Thank You',
    metaTitle: null,
    metaDescription: null,
    sections: {
      eyebrow: 'Request Received',
      heading: 'Thank You!',
      body: "We've received your request. Our team will reach out shortly — or message us on WhatsApp for a faster response.",
      whatsappLabel: 'WhatsApp Us',
      exploreLabel: 'Explore Courses',
    },
  },
];

async function main() {
  for (const p of PAGES) {
    await prisma.page.upsert({
      where: { slug: p.slug },
      update: {},
      create: p,
    });
    console.log(`seeded page: ${p.slug}`);
  }
}

main()
  .catch((e) => { console.error(e); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
