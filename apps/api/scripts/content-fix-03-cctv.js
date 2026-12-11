require('dotenv').config();
const { prisma } = require('@orbit/db');

// Batch 3/10 — cctv-training-in-dubai. Also updates "Shabeer" -> "Shabeer Ismail"
// (his real full name per this session's earlier rename) while linking him.

const metaTitle = 'CCTV Installation and Maintenance Course in Dubai | Orbit Training Centre';

const webDescription = `CCTV installation and maintenance training at Orbit Training Centre covers the full technical scope of surveillance systems — from analog and IP camera types, cabling and mounting, through to DVR/NVR configuration, remote viewing setup, and fault diagnosis. Trainer Shabeer Ismail has 11 years of UAE training experience and has trained over 1,000 professionals. He teaches practical skills aligned with the SIRA standards that govern CCTV installation across Dubai's commercial and residential sectors. You complete the course with an internationally recognised, UAE-accepted CCTV certification.

Sessions run in small batches of 5–8 students or one-to-one, with hands-on practice on live equipment throughout the course. Training covers SIRA compliance requirements, including storage duration rules, approved camera specifications, and installation standards. You leave prepared to work on real sites in Dubai, not just pass a theory test. Electricians adding CCTV to their skill set, IT technicians moving into security systems, fresh graduates targeting ELV and security roles, and building owners managing their own systems all fit this course directly.`;

const fullDescription1 = `<h3>What Is CCTV Installation and Maintenance?</h3>
<p>CCTV installation and maintenance is the technical discipline of designing, installing, configuring, and servicing closed-circuit television surveillance systems — covering everything from camera selection and cabling to DVR/NVR setup, remote access, and system troubleshooting. In Dubai, CCTV installation is a regulated activity governed by <a href="https://sira.gov.ae/" target="_blank" rel="noopener noreferrer">SIRA</a>, the Security Industry Regulatory Agency, which mandates technical standards for camera resolution, data storage, coverage, and installer competency across all commercial properties. Hotels, malls, banks, warehouses, healthcare facilities, and retail outlets in Dubai must all operate SIRA-compliant CCTV systems or risk fines, trade licence delays, and business licence suspension. CCTV installation course training at Orbit in Dubai equips you with the practical skills and knowledge to work on these systems legally and confidently.</p>`;

const RELATED_COURSES_PARAGRAPH = `
<h3>Related Security &amp; Networking Courses at Orbit</h3>
<p>CCTV technicians often pair this course with networking fundamentals, since most modern CCTV systems run over IP: <a href="/courses/essential-networking-course">Essential Networking</a> covers the core concepts, while <a href="/courses/ccna-course-in-dubai">CCNA</a> and <a href="/courses/ccnp-course-in-dubai">CCNP</a> build toward full network engineering roles. For securing the network a CCTV system runs on, Orbit also offers <a href="/courses/fortinet-fortigate-firewall-course-in-dubai">Fortinet FortiGate Firewall</a> training.</p>`;

async function main() {
  const course = await prisma.course.findUnique({ where: { slug: 'cctv-training-in-dubai' } });
  if (!course) throw new Error('Course not found');

  let fullDescription2 = (course.fullDescription2 || '')
    .replace(
      '<p>Shabeer, trainer at Orbit Training Centre with 11 years of UAE experience',
      '<p><a href="/trainers/shabeer-ismail">Shabeer Ismail</a>, trainer at Orbit Training Centre with 11 years of UAE experience',
    )
    .replace(
      "it's CCTV course is taught by Shabeer, a trainer with 11 years of UAE experience",
      "it's CCTV course is taught by <a href=\"/trainers/shabeer-ismail\">Shabeer Ismail</a>, a trainer with 11 years of UAE experience",
    );
  fullDescription2 += RELATED_COURSES_PARAGRAPH;

  await prisma.course.update({
    where: { slug: 'cctv-training-in-dubai' },
    data: {
      metaTitle, webDescription, fullDescription1, fullDescription2,
    },
  });
  console.log('Updated cctv-training-in-dubai. New metaTitle length:', metaTitle.length);
}

main()
  .catch((e) => { console.error(e); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
