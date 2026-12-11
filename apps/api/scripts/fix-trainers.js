require('dotenv').config();
const { prisma } = require('@orbit/db');

const TRAINERS = {
  'Karthikayan Balamurugan': {
    keepId: 'cmxfabryi000210qku3q7g6q8',
    mergeIds: ['cmxfabs4a002110qkavzawqam', 'cmxfabvf301ka10qkl9s8ucou'],
    title: 'CAD, BIM & Visualization Trainer',
    photoUrl: '/trainers/karthikayan.jpeg',
    bio: [
      'Karthikayan B is a seasoned professional with over 15 years of experience in CAD engineering, 3D modeling, visualization, corporate training, and project management. Starting his career in 2011 as a CAD Draftsman, he has progressed through various roles involving site design, 3D visualization, and advanced training delivery.',
      'As a skilled communicator and corporate trainer, he excels in delivering training on IT-related products, Autodesk AEC/M&E solutions, and design software. He has successfully trained professionals at institutions and corporations across the globe, including Ghana, Oman, Sri Lanka, Malaysia, Bangladesh, and multiple cities in India.',
      'His expertise in business profit maneuvering is reflected through revenue generation, operational management, and curriculum development in diverse international locations. Karthikayan has conducted numerous workshops and corporate training programs, helping professionals enhance their skills in advanced design and visualization tools.',
      'Flexible and analytical with a keen eye for detail, he is passionate about 3D modeling, visualization, and training, with a strong appetite for adopting new technologies. His extensive international exposure and hands-on experience enable him to approach training with seriousness, diligence, and a clear focus on real-world industry applications.',
    ].join('\n'),
  },
  'Nishank Kumar': {
    title: 'CAD, BIM & MEP Trainer',
    photoUrl: '/trainers/nishank.jpeg',
    bio: [
      'Nishank Kumar is a dedicated and versatile engineering professional with over 6 years of hands-on experience in CAD design, mechanical engineering, BIM modeling, and technical training. He specializes in delivering innovative solutions for product development, interior design, MEP systems, and skill enhancement programs.',
      'With strong expertise in AutoCAD, SolidWorks, Revit MEP, and C++ programming, Nishank has conducted numerous workshops and training sessions in CAD, BIM, and MEP domains for corporate teams and individual learners. He has actively contributed to team projects, trained peers, and led BIM-focused workshops in educational and industrial settings across India and the UAE.',
      'Since February 2024, he has been working as a CAD, BIM, and MEP Trainer at Orbit Training Center in Dubai, UAE. He delivers specialized training in Revit MEP and MEP Technician/Engineer courses, helping candidates build practical skills for the construction and engineering industry.',
      'Nishank stays updated with the latest industry developments in the UAE and Middle East region. His practical mechanical and MEP engineering experience, combined with a passion for teaching, allows him to approach training with seriousness, diligence, and a strong focus on real-world applications.',
    ].join('\n'),
  },
  'Mukesh Raiya': {
    title: 'BIM & Structural Design Trainer',
    photoUrl: null,
    bio: [
      'Mr. Mukesh has 11 years of experience in training, which helps organizational development and executive leadership approach training with seriousness and diligence. He has conducted several workshops in STAAD Pro, Revit BIM, Microsoft Project, and Primavera P6, Structure Design, and 3D Architecture Design for the corporate sector in the UAE and India. He has trained more than 1,000 candidates at Orbit Training Center and delivered corporate training for various leading companies in the UAE, alongside several freelance projects for companies and the academic sector.',
      'He has work experience as a Civil Engineer and professional training experience in the UAE and India, and has been with Orbit Training Center – Dubai for over five years across corporate training for companies and in-house training for batches and individuals. He has trained more than 1,000 candidates in courses including Revit BIM, AutoCAD, STAAD Pro, Lumion, Navisworks, Sketchup, and ETABS, staying current with industry developments across the UAE and the wider Middle East region.',
    ].join('\n'),
  },
  Shabeer: {
    title: 'Head of Department – IT & Engineering',
    photoUrl: '/trainers/shabeer.png',
    bio: [
      'Shabeer is a seasoned electrical and electronics engineering professional with over 15 years of rich experience in technical training and implementing innovative solutions. As Head of the Department – IT & Engineering at Orbit Training Center, Dubai since February 2020, he has played a pivotal role in leading high-impact training programs and contributing to significant business growth in the fields of Renewable Energy, Information Technology, and Management Skills.',
      'He has successfully trained over 1,000 professionals across various nationalities through major corporate training programs, including Fortinet FCP (Network Security), Enterprise Windows Server 2022 Administration for Al Rafidian Bank (Iraq), Surveillance & Security Systems for Central Bank of South Sudan, Renewable Energy training for the Department of Electricity (Erbil, Iraq), and comprehensive Cyber Security programs.',
      'Shabeer excels in delivering training on Fortinet NSE 4/5/6, Cisco CCNA/CCNP, Azure Administrator, Microsoft 365, Networking, Security Systems, and Renewable Energy. He also designs course content, training modules, IT infrastructure (Windows Server, Firewall, CCTV), and Solar PV Systems while coordinating industrial orientation programs for international delegates.',
      'His patience, strong listening skills, and passion for new technologies enable him to approach training with seriousness, diligence, and a clear focus on real-world applications and career advancement.',
    ].join('\n'),
  },
  'Juraij V U': {
    title: 'Web Development Trainer',
    photoUrl: '/trainers/juraij.webp',
    bio: null,
  },
};

async function main() {
  const all = await prisma.trainer.findMany();
  const byName = new Map();
  for (const t of all) {
    const key = t.name.trim().toLowerCase();
    if (!byName.has(key)) byName.set(key, []);
    byName.get(key).push(t);
  }

  // Merge the three Karthikayan duplicates into one canonical row.
  const karthi = TRAINERS['Karthikayan Balamurugan'];
  for (const mergeId of karthi.mergeIds) {
    const links = await prisma.courseTrainer.findMany({ where: { trainerId: mergeId } });
    for (const link of links) {
      const existing = await prisma.courseTrainer.findUnique({
        where: { courseId_trainerId: { courseId: link.courseId, trainerId: karthi.keepId } },
      });
      if (existing) {
        await prisma.courseTrainer.delete({ where: { courseId_trainerId: { courseId: link.courseId, trainerId: mergeId } } });
      } else {
        await prisma.courseTrainer.update({
          where: { courseId_trainerId: { courseId: link.courseId, trainerId: mergeId } },
          data: { trainerId: karthi.keepId },
        });
      }
    }
    await prisma.trainer.delete({ where: { id: mergeId } });
    console.log(`merged + deleted duplicate trainer ${mergeId}`);
  }

  for (const [name, info] of Object.entries(TRAINERS)) {
    const id = info.keepId || all.find((t) => t.name.trim().toLowerCase() === name.toLowerCase())?.id;
    if (!id) {
      console.log(`SKIP (not found): ${name}`);
      continue;
    }
    let photoId;
    if (info.photoUrl) {
      const media = await prisma.media.create({
        data: { url: info.photoUrl, altText: `${name} — Orbit Training Centre trainer` },
      });
      photoId = media.id;
    }
    await prisma.trainer.update({
      where: { id },
      data: {
        name: name === 'Shabeer' ? 'Shabeer S.' : name,
        title: info.title,
        bio: info.bio,
        ...(photoId ? { photoId } : {}),
      },
    });
    console.log(`updated trainer: ${name} (${id})`);
  }

  const final = await prisma.trainer.findMany({ include: { photo: true } });
  console.log('\nFinal trainers:');
  for (const t of final) {
    console.log(`- ${t.name} | title=${t.title} | photo=${t.photo?.url} | bioLen=${t.bio?.length || 0}`);
  }
}

main()
  .catch((e) => { console.error(e); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
