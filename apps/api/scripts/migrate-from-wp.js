/**
 * One-time WordPress -> Postgres content migration (Phase 1: English core).
 *
 * Prerequisite: import the WP SQL dump (orbit_database_production_v13.sql.gz,
 * confirmed the latest export) into a local MySQL/MariaDB instance, and point
 * WP_DATABASE_URL at it. WP_UPLOADS_DIR must point at the WP install's
 * wp-content/uploads folder so referenced images can be copied over.
 *
 * Run with: node scripts/migrate-from-wp.js
 *
 * Scope, matching the approved migration plan:
 *  - Migrates: courses (post_type='courses'), blog posts (post_type='post'),
 *    jobs (post_type='jobs'), categories.
 *  - Explicitly skips the ~2,684 auto-syndicated software/technology/
 *    computerandai/news posts (Phase 2 decision, not this run).
 *  - Merges WP's two parallel FAQ mechanisms (flat question1-10/answer1-10,
 *    and the faq_items repeater) into one deduplicated list per course.
 *  - Flattens autocad_course_content1-15 into ordered curriculum rows.
 *  - Seeds partial trainer data from instructor_name/instructor_credentials/
 *    certificate_type where present (76/115 courses had this).
 */

require('dotenv').config();
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const mysql = require('mysql2/promise');
const sharp = require('sharp');
const { prisma } = require('@orbit/db');

const WP_UPLOADS_DIR = process.env.WP_UPLOADS_DIR;
const MEDIA_OUT_DIR = path.resolve(process.cwd(), process.env.UPLOAD_DIR || './uploads');
const PUBLIC_BASE = process.env.PUBLIC_UPLOAD_BASE_URL || 'http://localhost:4010/uploads';

if (!fs.existsSync(MEDIA_OUT_DIR)) fs.mkdirSync(MEDIA_OUT_DIR, { recursive: true });

const SKIPPED_POST_TYPES = ['software', 'technology', 'computerandai', 'news'];

let wpConn;
const mediaCache = new Map(); // wp attachment ID -> our Media.id

function slugify(value) {
  return String(value)
    .toLowerCase()
    .trim()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

const HTML_ENTITIES = {
  '&amp;': '&', '&#038;': '&', '&#38;': '&',
  '&#8217;': '’', '&#8216;': '‘',
  '&#8220;': '“', '&#8221;': '”',
  '&#8211;': '–', '&#8212;': '—',
  '&quot;': '"', '&#039;': "'", '&apos;': "'",
};

// wp_terms.name is sometimes stored HTML-entity-encoded (a known WP quirk) — decoding here
// avoids creating a second, visually-duplicate category (e.g. "Architecture &amp; Engineering"
// alongside the already-seeded "Architecture & Engineering") on every re-run.
function decodeHtmlEntities(value) {
  if (!value) return value;
  return String(value).replace(/&#?\w+;/g, (m) => HTML_ENTITIES[m] ?? m);
}

async function loadPostMeta(postId) {
  const [rows] = await wpConn.query(
    'SELECT meta_key, meta_value FROM wp_postmeta WHERE post_id = ?',
    [postId]
  );
  const meta = {};
  for (const row of rows) {
    // ACF stores the first occurrence per key for non-repeater fields; later
    // duplicate rows (a known WP data-quality issue on this site) are ignored.
    if (!(row.meta_key in meta)) meta[row.meta_key] = row.meta_value;
  }
  return meta;
}

async function loadCategoryForPost(postId) {
  const [rows] = await wpConn.query(
    `SELECT t.name, t.slug FROM wp_term_relationships tr
     JOIN wp_term_taxonomy tt ON tt.term_taxonomy_id = tr.term_taxonomy_id
     JOIN wp_terms t ON t.term_id = tt.term_id
     WHERE tr.object_id = ? AND tt.taxonomy = 'category'
     LIMIT 1`,
    [postId]
  );
  return rows[0] || null;
}

/** Copies a WP attachment's file into our media storage and creates a Media row. Cached per attachment ID. */
async function migrateImage(attachmentId) {
  if (!attachmentId) return null;
  if (mediaCache.has(attachmentId)) return mediaCache.get(attachmentId);

  const [rows] = await wpConn.query('SELECT guid FROM wp_posts WHERE ID = ?', [attachmentId]);
  const guid = rows[0]?.guid;
  if (!guid) return null;

  const uploadsMarker = '/wp-content/uploads/';
  const idx = guid.indexOf(uploadsMarker);
  if (idx === -1) return null;
  const relativePath = guid.slice(idx + uploadsMarker.length);
  const sourcePath = path.join(WP_UPLOADS_DIR, relativePath);
  if (!fs.existsSync(sourcePath)) {
    console.warn(`  (media missing on disk, skipping: ${relativePath})`);
    return null;
  }

  const id = crypto.randomUUID();
  const filename = `${id}.webp`;
  const outputPath = path.join(MEDIA_OUT_DIR, filename);

  try {
    const image = sharp(sourcePath).rotate();
    const metadata = await image.metadata();
    await image.webp({ quality: 85 }).toFile(outputPath);

    const media = await prisma.media.create({
      data: { url: `${PUBLIC_BASE}/${filename}`, width: metadata.width || null, height: metadata.height || null },
    });
    mediaCache.set(attachmentId, media.id);
    return media.id;
  } catch (err) {
    console.warn(`  (failed to process media ${relativePath}: ${err.message})`);
    return null;
  }
}

const inlineImageCache = new Map(); // relative path -> new public URL

/** Downloads and converts an inline content image (referenced by a raw URL in post HTML,
 * not a WP attachment ID) found under /wp-content/uploads/ or the /storage/ CDN-rewrite alias
 * observed on a subset of posts — both map to the same files on disk. */
async function migrateInlineImage(relativePath) {
  if (inlineImageCache.has(relativePath)) return inlineImageCache.get(relativePath);

  const sourcePath = path.join(WP_UPLOADS_DIR, relativePath);
  if (!fs.existsSync(sourcePath)) {
    console.warn(`  (inline media missing on disk, skipping: ${relativePath})`);
    return null;
  }

  const id = crypto.randomUUID();
  const filename = `${id}.webp`;
  const outputPath = path.join(MEDIA_OUT_DIR, filename);

  try {
    await sharp(sourcePath).rotate().webp({ quality: 85 }).toFile(outputPath);
    const url = `${PUBLIC_BASE}/${filename}`;
    inlineImageCache.set(relativePath, url);
    return url;
  } catch (err) {
    console.warn(`  (failed to process inline media ${relativePath}: ${err.message})`);
    return null;
  }
}

/** Rewrites <img src="https://orbittraining.ae/wp-content/uploads/..."> (and the /storage/
 * alias some posts use) to point at our own migrated media, so content doesn't keep hot-linking
 * to the live WP site after cutover. */
async function rewriteInlineImages(html) {
  if (!html) return html;
  const pattern = /https?:\/\/orbittraining\.ae\/(?:wp-content\/uploads|storage)\/([^"'\s)]+)/gi;
  const matches = [...html.matchAll(pattern)];
  if (matches.length === 0) return html;

  let result = html;
  for (const match of matches) {
    const [fullUrl, relativePath] = match;
    const newUrl = await migrateInlineImage(decodeURIComponent(relativePath));
    if (newUrl) {
      result = result.split(fullUrl).join(newUrl);
    }
  }
  return result;
}

function buildCurriculumItems(meta) {
  const items = [];
  for (let i = 1; i <= 15; i += 1) {
    const text = meta[`autocad_course_content${i}`];
    if (text && text.trim()) items.push({ position: items.length, text: text.trim() });
  }
  return items;
}

function buildFaqs(meta) {
  const seen = new Set();
  const faqs = [];

  function add(question, answer) {
    if (!question || !answer) return;
    const key = question.trim().toLowerCase();
    if (seen.has(key)) return; // de-dupe across the two legacy mechanisms
    seen.add(key);
    faqs.push({ position: faqs.length, question: question.trim(), answer: answer.trim() });
  }

  // Legacy flat mechanism: question1-10 / answer1-10 (observed up to 16 on one outlier).
  for (let i = 1; i <= 16; i += 1) {
    add(meta[`question${i}`], meta[`answer${i}`]);
  }

  // Newer repeater mechanism: faq_items_N_faq_question / faq_items_N_faq_answer.
  for (let i = 0; i <= 17; i += 1) {
    add(meta[`faq_items_${i}_faq_question`], meta[`faq_items_${i}_faq_answer`]);
  }

  return faqs;
}

// Ported from orbit-related-courses.php: keyword-cluster matching against the course title,
// with the site's `category` taxonomy used only as a fallback when no cluster matches.
const COURSE_CLUSTERS = {
  academic_test_prep: ['ged', 'igcse'],
  marketing: ['marketing', 'seo', 'search engine optimization', 'social media', 'e-commerce', 'smo'],
  webdev: ['python', 'javascript', 'node.js', 'react', 'vue', 'php', 'laravel', 'mern', 'frontend', 'web development', 'wordpress', 'webflow', 'framer', 'c++', 'vibe coding', 'ai web development', 'django', 'flask'],
  creative: ['adobe', 'illustrator', 'indesign', 'photoshop', 'premiere', 'after effects', 'canva', 'coreldraw', 'figma', 'sketch ui', 'graphic design', 'video editing', 'camtasia', 'ui & ux', 'ui ux', 'interior design'],
  '3d_viz': ['3ds max', 'blender', 'enscape', 'lumion', 'vray', 'v-ray', 'rhino', 'grasshopper', '3d printing', 'game development'],
  cad_mech: ['autocad', 'inventor', 'solidworks', 'catia', 'creo', 'fusion 360', 'allplan', 'vectorworks'],
  bim_arch: ['revit', 'bim', 'navisworks', 'archicad', 'dynamo', 'tekla', 'sketchup'],
  structural: ['staad', 'etabs', 'sap2000', 'safe structure', 'civil 3d', 'quantity surveying', 'quantity estimation', 'cost x', 'planswift', 'primavera'],
  gis_energy: ['arcgis', 'gis', 'solar', 'pvsyst'],
  it_network: ['ccna', 'ccnp', 'cisco', 'fortinet', 'windows server', 'linux server', 'aws server', 'azure server', 'oracle', 'networking', 'cctv'],
  ai_data: ['ai llm', 'ai prompt', 'chat gpt', 'chatgpt', 'data analyst', 'power bi'],
  business_sw: ['accounting', 'excel', 'microsoft office', 'microsoft project', 'microsoft dynamics', 'odoo', 'quickbooks', 'tally'],
};

const RELATED_COURSE_COUNT = 5;

function getCourseClusters(title) {
  const lower = String(title || '').toLowerCase();
  const matched = [];
  for (const [cluster, keywords] of Object.entries(COURSE_CLUSTERS)) {
    if (keywords.some((kw) => lower.includes(kw))) matched.push(cluster);
  }
  return matched;
}

// Deterministic per-source-page shuffle (stands in for the PHP plugin's crc32-based sort) —
// every rebuild picks the same related set for a given course, but different source courses
// in a shared cluster surface different members instead of always favouring the same ones.
function stableHash(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return hash;
}

async function migrateRelatedCourses(courseRecords) {
  console.log(`Seeding related courses for ${courseRecords.length} courses...`);

  for (const course of courseRecords) {
    const myClusters = getCourseClusters(course.title);
    let relatedIds = [];

    if (myClusters.length > 0) {
      const clusterMatches = courseRecords.filter((other) => {
        if (other.id === course.id) return false;
        const otherClusters = getCourseClusters(other.title);
        return myClusters.some((c) => otherClusters.includes(c));
      });
      clusterMatches.sort(
        (a, b) => stableHash(`${course.id}:${a.id}`) - stableHash(`${course.id}:${b.id}`)
      );
      relatedIds = clusterMatches.slice(0, RELATED_COURSE_COUNT).map((c) => c.id);
    }

    if (relatedIds.length === 0 && course.categoryId) {
      relatedIds = courseRecords
        .filter((other) => other.id !== course.id && other.categoryId === course.categoryId)
        .slice(0, RELATED_COURSE_COUNT)
        .map((c) => c.id);
    }

    await prisma.relatedCourse.deleteMany({ where: { courseId: course.id } });
    if (relatedIds.length > 0) {
      await prisma.relatedCourse.createMany({
        data: relatedIds.map((relatedCourseId, position) => ({
          courseId: course.id,
          relatedCourseId,
          position,
        })),
      });
    }
  }
}

async function findOrCreateTrainer(name, credentials, certifications) {
  if (!name || !name.trim()) return null;
  const existing = await prisma.trainer.findFirst({ where: { name: name.trim() } });
  if (existing) return existing.id;
  const created = await prisma.trainer.create({
    data: { name: name.trim(), credentials: credentials || null, certifications: certifications || null },
  });
  return created.id;
}

async function migrateCourses() {
  const [posts] = await wpConn.query(
    "SELECT ID, post_title, post_name FROM wp_posts WHERE post_type = 'courses' AND post_status = 'publish'"
  );
  console.log(`Migrating ${posts.length} courses...`);
  const courseRecords = [];

  for (const post of posts) {
    const meta = await loadPostMeta(post.ID);
    const category = await loadCategoryForPost(post.ID);

    let categoryId = null;
    if (category) {
      const categoryName = decodeHtmlEntities(category.name);
      const cat = await prisma.category.upsert({
        where: { slug: slugify(category.slug) },
        update: {},
        create: { name: categoryName, slug: slugify(category.slug) },
      });
      categoryId = cat.id;
    }

    const ogImageId = meta.og_image ? await migrateImage(Number(meta.og_image)) : null;
    const trainerId = await findOrCreateTrainer(
      meta.instructor_name,
      meta.instructor_credentials,
      meta.certificate_type
    );

    const data = {
      slug: post.post_name,
      name: meta.course_name_page || post.post_title,
      heroDescription: meta.hero_section_description_Course || null,
      mobileDescription: meta.mobile_course_description || null,
      webDescription: meta.Web_course_description || null,
      fullDescription1: await rewriteInlineImages(meta.Web_course_full_description1 || null),
      fullDescription2: await rewriteInlineImages(meta.Web_course_full_description2 || null),
      hours: meta.hours || null,
      modules: meta.modules || null,
      coursePrice: meta.course_price || null,
      schemaType: meta.schema_type || 'Course',
      courseDurationHours: meta.course_duration_hours ? Number(meta.course_duration_hours) : null,
      certificateType: meta.certificate_type || null,
      categoryId,
      metaTitle: meta.meta_title || null,
      metaDescription: meta.meta_description || null,
      metaKeywords: meta.meta_keywords || null,
      ogImageId,
      isPublished: true,
    };

    const course = await prisma.course.upsert({
      where: { slug: data.slug },
      update: data,
      create: data,
    });

    await prisma.courseCurriculumItem.deleteMany({ where: { courseId: course.id } });
    await prisma.courseCurriculumItem.createMany({
      data: buildCurriculumItems(meta).map((item) => ({ ...item, courseId: course.id })),
    });

    await prisma.courseFaq.deleteMany({ where: { courseId: course.id } });
    await prisma.courseFaq.createMany({
      data: buildFaqs(meta).map((faq) => ({ ...faq, courseId: course.id })),
    });

    if (trainerId) {
      await prisma.courseTrainer.upsert({
        where: { courseId_trainerId: { courseId: course.id, trainerId } },
        update: {},
        create: { courseId: course.id, trainerId },
      });
    }

    courseRecords.push({ wpId: post.ID, id: course.id, title: data.name, categoryId });

    console.log(`  - ${data.name} (${data.slug})`);
  }

  return courseRecords;
}

async function migrateBlogPosts() {
  const [posts] = await wpConn.query(
    "SELECT ID, post_title, post_name, post_content, post_excerpt, post_date FROM wp_posts WHERE post_type = 'post' AND post_status = 'publish'"
  );
  console.log(`Migrating ${posts.length} blog posts...`);

  for (const post of posts) {
    const meta = await loadPostMeta(post.ID);
    const ogImageId = meta.og_image ? await migrateImage(Number(meta.og_image)) : null;
    const featuredImageId = meta._thumbnail_id ? await migrateImage(Number(meta._thumbnail_id)) : null;

    // The real article body lives in the ACF `news_complete_description` field (confirmed on
    // 86/87 posts) — classic `post_content` is usually just a single leftover image block from
    // when the post was first created, not the actual article text.
    const rawBody = meta.news_complete_description || post.post_content;

    const data = {
      slug: post.post_name,
      title: post.post_title,
      excerpt: post.post_excerpt || null,
      bodyHtml: await rewriteInlineImages(rawBody || null),
      featuredImageId,
      metaTitle: meta.meta_title || null,
      metaDescription: meta.meta_description || null,
      metaKeywords: meta.meta_keywords || null,
      ogImageId,
      isPublished: true,
      publishedAt: post.post_date ? new Date(post.post_date) : null,
    };

    await prisma.blogPost.upsert({ where: { slug: data.slug }, update: data, create: data });
    console.log(`  - ${data.title} (${data.slug})`);
  }
}

async function migrateJobs() {
  const [posts] = await wpConn.query(
    "SELECT ID, post_title, post_name FROM wp_posts WHERE post_type = 'jobs' AND post_status = 'publish'"
  );
  console.log(`Migrating ${posts.length} jobs...`);

  for (const post of posts) {
    const meta = await loadPostMeta(post.ID);
    const data = {
      slug: post.post_name,
      jobTitle: meta.job_title || post.post_title,
      jobDescription: meta.job_description || null,
      jobType: meta.job_type || null,
      salaryRange: meta.salary_range || null,
      jobLocation: meta.job_location || null,
      isPublished: true,
    };
    await prisma.job.upsert({ where: { slug: data.slug }, update: data, create: data });
    console.log(`  - ${data.jobTitle} (${data.slug})`);
  }
}

async function main() {
  if (!process.env.WP_DATABASE_URL) {
    throw new Error('Set WP_DATABASE_URL (and WP_UPLOADS_DIR) in apps/api/.env before running this script.');
  }

  wpConn = await mysql.createConnection(process.env.WP_DATABASE_URL);

  const [typeCounts] = await wpConn.query(
    'SELECT post_type, COUNT(*) as n FROM wp_posts WHERE post_status = "publish" GROUP BY post_type'
  );
  console.log('WP post_type counts:', typeCounts);
  console.log(`Skipping auto-syndicated types: ${SKIPPED_POST_TYPES.join(', ')}`);

  const courseRecords = await migrateCourses();
  await migrateRelatedCourses(courseRecords);
  await migrateBlogPosts();
  await migrateJobs();

  console.log('Migration complete.');
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (wpConn) await wpConn.end();
    await prisma.$disconnect();
  });
