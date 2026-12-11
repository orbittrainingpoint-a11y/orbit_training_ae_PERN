require('dotenv').config();
const { prisma } = require('@orbit/db');

// The two known duplicate-slug pairs from the original WP migration plan — never
// actually seeded. Confirmed duplicates via the audit: both "invetor-course" and
// "fortinet-firewall-course" are live, separate Course rows covering the same
// subject as their canonical counterpart, with thinner content and no og:image.
const REDIRECTS = [
  { fromPath: '/courses/invetor-course', toPath: '/courses/autodesk-inventor-course' },
  { fromPath: '/courses/fortinet-firewall-course', toPath: '/courses/fortinet-fortigate-firewall-course-in-dubai' },
];

async function main() {
  for (const r of REDIRECTS) {
    await prisma.redirect.upsert({
      where: { fromPath: r.fromPath },
      update: { toPath: r.toPath },
      create: r,
    });
    console.log(`seeded: ${r.fromPath} -> ${r.toPath}`);
  }
}

main()
  .catch((e) => { console.error(e); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
