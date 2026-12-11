const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const sharp = require('sharp');
const { prisma } = require('@orbit/db');

const SOURCE_DIR = 'D:/orbit_Training_Website/course_feature_images';
const UPLOAD_DIR = path.resolve(__dirname, '..', process.env.UPLOAD_DIR || './uploads');
const PUBLIC_BASE = process.env.PUBLIC_UPLOAD_BASE_URL || 'http://localhost:4010/uploads';

async function main() {
  const files = fs.readdirSync(SOURCE_DIR).filter((f) => /\.(png|jpe?g|webp)$/i.test(f));
  const courses = await prisma.course.findMany({ select: { id: true, slug: true, name: true } });
  const bySlug = new Map(courses.map((c) => [c.slug, c]));

  let matched = 0;
  let unmatchedFiles = [];
  const matchedSlugs = new Set();

  for (const file of files) {
    const slug = file.replace(/\.(png|jpe?g|webp)$/i, '');
    const course = bySlug.get(slug);
    if (!course) {
      unmatchedFiles.push(file);
      continue;
    }
    matchedSlugs.add(slug);

    const filePath = path.join(SOURCE_DIR, file);
    const buffer = fs.readFileSync(filePath);
    const id = crypto.randomUUID();
    const outFilename = `${id}.webp`;
    const outputPath = path.join(UPLOAD_DIR, outFilename);

    const image = sharp(buffer).rotate();
    const metadata = await image.metadata();
    await image.webp({ quality: 82 }).toFile(outputPath);

    const media = await prisma.media.create({
      data: {
        url: `${PUBLIC_BASE}/${outFilename}`,
        altText: `${course.name} course banner`,
        width: metadata.width || null,
        height: metadata.height || null,
      },
    });

    await prisma.course.update({
      where: { id: course.id },
      data: { ogImageId: media.id },
    });

    matched++;
  }

  const coursesWithoutFile = courses.filter((c) => !matchedSlugs.has(c.slug));

  console.log(`Matched & imported: ${matched}`);
  console.log(`Files with no matching course (${unmatchedFiles.length}):`, unmatchedFiles);
  console.log(`Courses with no feature image file (${coursesWithoutFile.length}):`, coursesWithoutFile.map((c) => c.slug));

  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
