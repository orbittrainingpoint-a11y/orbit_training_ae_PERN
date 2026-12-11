require('dotenv').config();
const { prisma } = require('@orbit/db');

// Sourced directly from the real WordPress page at orbittraining.ae/karthikayan-profile/
// (wp_posts.ID 6775, post_name "karthikayan-profile"), which the user built by hand.
// Duplicate skill/cert entries present in that page's own Elementor data (e.g. "Staad
// Pro" and "Power BI" repeated) are deduped here rather than reproduced.
const DATA = {
  tagline: '3D Visualization · BIM · Corporate Trainer · CAD Expert',
  badge: 'Senior Expert Trainer',
  bio: [
    'A highly accomplished Corporate Trainer, 3D Visualization Specialist and BIM professional with 13+ years of experience spanning 8 countries. Formerly with Pearson VUE and CADD Centre Training Services, Karthikayan brings world-class certification expertise and hands-on technical mastery to every session.',
    'Karthikayan B is a seasoned professional with over 15 years of experience in CAD engineering, 3D modeling, visualization, corporate training, and project management. Starting his career in 2011 as a CAD Draftsman, he has progressed through various roles involving site design, 3D visualization, and advanced training delivery.',
    'As a skilled communicator and corporate trainer, he excels in delivering training on IT-related products, Autodesk AEC/M&E solutions, and design software. He has successfully trained professionals at institutions and corporations across the globe, including Ghana, Oman, Sri Lanka, Malaysia, Bangladesh, and multiple cities in India.',
    'His expertise in business profit maneuvering is reflected through revenue generation, operational management, and curriculum development in diverse international locations. Karthikayan has conducted numerous workshops and corporate training programs, helping professionals enhance their skills in advanced design and visualization tools.',
    'Flexible and analytical with a keen eye for detail, he is passionate about 3D modeling, visualization, and training, with a strong appetite for adopting new technologies. His extensive international exposure and hands-on experience enable him to approach training with seriousness, diligence, and a clear focus on real-world industry applications.',
  ].join('\n'),
  stats: [
    { value: '13+', label: 'Years Experience' },
    { value: '8', label: 'Countries' },
    { value: '30+', label: 'Corporates Trained' },
    { value: '11', label: 'Certifications' },
  ],
  careerJourney: [
    {
      company: 'Pearson VUE Testing Center',
      role: 'Test Admin & Corporate Trainer — IT Products',
      location: 'Tirunelveli',
      dateRange: '2021 – Present',
      description: 'Administering international IT certification exams and delivering corporate training across various IT-related products at one of the world’s most recognized testing organizations.',
    },
    {
      company: 'Principle ACS',
      role: 'Senior 3D CADD Engineer',
      location: 'Hyderabad',
      dateRange: '2021',
      description: 'Created high-impact marketing materials for Telecom Tower Installation projects, combining 3D visualization skills with engineering documentation.',
    },
    {
      company: 'Sniper Systems & Solutions Pvt. Ltd.',
      role: 'Solution Specialist — AEC / M&E Products',
      location: 'Chennai',
      dateRange: '2020 – 2021',
      description: 'Served as Solution Specialist for Autodesk AEC and M&E product suite, advising clients on best-fit BIM and MEP workflows.',
    },
    {
      company: 'CADD Centre Training Services Pvt. Ltd.',
      role: 'Senior CADD Engineer & 3D Visualizer',
      location: 'Chennai',
      dateRange: '2018 – 2020',
      description: 'Facilitated high-level corporate and institutional training programs. Compiled and published V-Ray courseware officially distributed by CADD Centre.',
    },
    {
      company: 'CADD Centre Training Services Pvt. Ltd.',
      role: 'CADD Engineer – V-Ray Light Artist | Ghana Operations',
      location: 'Ghana, West Africa',
      dateRange: '2015 – 2018',
      description: 'Led centre operations in Ghana, running Engineering & Design training programs for school students and corporate clients. Managed an entire regional centre with revenue responsibility.',
    },
    {
      company: 'Skydome Design / Dzign Thoughts / Spaceterior',
      role: '3D Visualizer & Guest Lecturer',
      location: 'India',
      dateRange: '2014',
      description: 'Conceptual design visualization and guest lecturing, simplifying complex design briefs for execution teams.',
    },
    {
      company: 'Thyssen Groups',
      role: 'Site Designer / Site Engineer',
      location: 'India',
      dateRange: '2012',
      description: 'Client-facing design, planning, and site execution role — communicating briefs from concept through to on-site delivery.',
    },
  ],
  skillGroups: [
    { category: '3D Visualization', items: ['3ds Max', 'V-Ray 5', 'Revit (V-Ray)', 'SketchUp', 'Staad Pro'] },
    { category: 'Engineering & BIM', items: ['AutoCAD', 'Revit Architecture', 'Revit MEP', 'Navisworks', 'BIM Coordination'] },
    { category: 'Project Management', items: ['Primavera P6', 'MS Project', 'Excel Expert', 'Power BI'] },
    { category: 'Design & Media', items: ['Photoshop', 'CorelDraw', 'Camtasia', 'PowerPoint'] },
  ],
  publications: [
    { title: 'V-Ray Courseware', description: 'Compiled & published by CADD Centre Training Services' },
    { title: 'Revit Structure Handout', description: 'Prepared for CADD Centre Malaysia' },
    { title: 'CloudKampus', description: 'Key resource & video content creator for online platform launch' },
    { title: 'Tailored Curricula', description: 'Industry-aligned course design for 10+ universities & colleges' },
  ],
  certificationCards: [
    { title: 'V-Ray 5 SRW Certified', issuer: 'CG World' },
    { title: 'AutoCAD Professional', issuer: 'Autodesk Certified' },
    { title: '3ds Max Professional', issuer: 'Autodesk Certified' },
    { title: 'Revit User', issuer: 'Autodesk Certified' },
    { title: 'AEC Building Technical', issuer: 'Autodesk ALC' },
    { title: 'Excel Expert', issuer: 'Microsoft Certified' },
    { title: 'Excel Associate', issuer: 'Microsoft Certified' },
    { title: 'Adobe Photoshop Professional', issuer: 'Adobe Certified' },
  ],
};

async function main() {
  const trainer = await prisma.trainer.findFirst({ where: { name: 'Karthikayan Balamurugan' } });
  if (!trainer) throw new Error('Karthikayan not found');

  await prisma.trainer.update({
    where: { id: trainer.id },
    data: {
      title: DATA.tagline,
      badge: DATA.badge,
      bio: DATA.bio,
      stats: DATA.stats,
      careerJourney: DATA.careerJourney,
      skillGroups: DATA.skillGroups,
      publications: DATA.publications,
      certificationCards: DATA.certificationCards,
    },
  });
  console.log('Karthikayan rich profile saved.');
}

main()
  .catch((e) => { console.error(e); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
