const express = require('express');
const { prisma } = require('@orbit/db');
const { requireAuth, optionalAuth } = require('../middleware/auth');
const { pingIndexNow } = require('../lib/indexnow');
const { revalidatePath, revalidateTag } = require('../lib/revalidate');

const router = express.Router();

const detailInclude = {
  category: true,
  ogImage: true,
  curriculumItems: { orderBy: { position: 'asc' } },
  faqs: { orderBy: { position: 'asc' } },
  courseTrainers: { include: { trainer: { include: { photo: true } } } },
  relatedFrom: {
    orderBy: { position: 'asc' },
    include: { relatedCourse: { include: { ogImage: true } } },
  },
};

function serializeCourse(course) {
  if (!course) return course;
  return {
    ...course,
    trainers: (course.courseTrainers || []).map((ct) => ct.trainer),
    relatedCourses: (course.relatedFrom || []).map((rc) => rc.relatedCourse),
    courseTrainers: undefined,
    relatedFrom: undefined,
  };
}

// GET /api/courses — public list (published only unless an admin passes ?all=1).
// Deliberately excludes the heavy description/HTML fields (full article bodies run to tens of
// KB each) — the list is used for cards, sitemaps and static-param generation, none of which
// need them, and including them was pushing the payload past Next's 2MB fetch-cache limit.
const listSelect = {
  id: true,
  slug: true,
  name: true,
  hours: true,
  modules: true,
  certificateType: true,
  coursePrice: true,
  searchKeywords: true,
  isPublished: true,
  updatedAt: true,
  category: true,
  ogImage: true,
};

router.get('/', optionalAuth, async (req, res) => {
  const showAll = req.query.all === '1' && req.user;
  const courses = await prisma.course.findMany({
    where: showAll ? {} : { isPublished: true },
    select: listSelect,
    orderBy: { name: 'asc' },
  });
  res.json(courses);
});

// GET /api/courses/id/:id — admin detail fetch (the admin edit screen loads by the
// course's cuid, not its slug, so this can't share the public `/:slug` route below).
router.get('/id/:id', requireAuth, async (req, res) => {
  const course = await prisma.course.findUnique({
    where: { id: req.params.id },
    include: detailInclude,
  });
  if (!course) return res.status(404).json({ error: 'Course not found' });
  res.json(serializeCourse(course));
});

// GET /api/courses/translations/:locale — published translations (e.g. the Arabic mirror),
// for sitemaps and static params. Declared before /:slug so 'translations' isn't read as a slug.
router.get('/translations/:locale', async (req, res) => {
  const rows = await prisma.courseTranslation.findMany({
    where: { locale: req.params.locale, isPublished: true, course: { isPublished: true } },
    select: { name: true, updatedAt: true, course: { select: { slug: true } } },
    orderBy: { course: { slug: 'asc' } },
  });
  res.json(rows.map((r) => ({ slug: r.course.slug, name: r.name, updatedAt: r.updatedAt })));
});

// GET /api/courses/:slug/translations/:locale — the localised page: translated text plus the
// English course's shared data (images, category, trainers, related courses, mode, price).
router.get('/:slug/translations/:locale', optionalAuth, async (req, res) => {
  const course = await prisma.course.findUnique({ where: { slug: req.params.slug }, include: detailInclude });
  if (!course || (!course.isPublished && !req.user)) return res.status(404).json({ error: 'Course not found' });
  const translation = await prisma.courseTranslation.findUnique({
    where: { courseId_locale: { courseId: course.id, locale: req.params.locale } },
  });
  if (!translation || (!translation.isPublished && !req.user)) return res.status(404).json({ error: 'Translation not found' });
  res.json({ course: serializeCourse(course), translation });
});

// GET /api/courses/:slug — public detail
router.get('/:slug', optionalAuth, async (req, res) => {
  const course = await prisma.course.findUnique({
    where: { slug: req.params.slug },
    include: { ...detailInclude, translations: { where: { isPublished: true }, select: { locale: true } } },
  });
  if (!course) return res.status(404).json({ error: 'Course not found' });
  if (!course.isPublished && !req.user) return res.status(404).json({ error: 'Course not found' });
  // `locales` lets the English page emit hreflang alternates for its translations.
  const { translations, ...rest } = course;
  res.json({ ...serializeCourse(rest), locales: translations.map((t) => t.locale) });
});

function extractNested(body) {
  const {
    curriculumItems = [],
    faqs = [],
    trainerIds = [],
    relatedCourseIds = [],
    category, // ignore any nested category object if sent by mistake
    locales, translations, // read-only, from the public detail route
    ...rest
  } = body;
  return { rest, curriculumItems, faqs, trainerIds, relatedCourseIds };
}

// POST /api/courses — admin create
router.post('/', requireAuth, async (req, res) => {
  const { rest, curriculumItems, faqs, trainerIds, relatedCourseIds } = extractNested(req.body);

  const course = await prisma.course.create({
    data: {
      ...rest,
      curriculumItems: {
        create: curriculumItems.map((item, i) => ({ text: item.text, position: item.position ?? i })),
      },
      faqs: {
        create: faqs.map((f, i) => ({ question: f.question, answer: f.answer, position: f.position ?? i })),
      },
      courseTrainers: { create: trainerIds.map((trainerId) => ({ trainerId })) },
      relatedFrom: {
        create: relatedCourseIds.map((relatedCourseId, i) => ({ relatedCourseId, position: i })),
      },
    },
    include: detailInclude,
  });

  pingIndexNow(`/courses/${course.slug}`);
  revalidatePath(`/courses/${course.slug}`);
  revalidateTag('courses');
  res.status(201).json(serializeCourse(course));
});

// PUT /api/courses/:id — admin update (full replace of nested collections)
router.put('/:id', requireAuth, async (req, res) => {
  const { rest, curriculumItems, faqs, trainerIds, relatedCourseIds } = extractNested(req.body);
  const { id } = req.params;

  await prisma.courseCurriculumItem.deleteMany({ where: { courseId: id } });
  await prisma.courseFaq.deleteMany({ where: { courseId: id } });
  await prisma.courseTrainer.deleteMany({ where: { courseId: id } });
  await prisma.relatedCourse.deleteMany({ where: { courseId: id } });

  const course = await prisma.course.update({
    where: { id },
    data: {
      ...rest,
      curriculumItems: {
        create: curriculumItems.map((item, i) => ({ text: item.text, position: item.position ?? i })),
      },
      faqs: {
        create: faqs.map((f, i) => ({ question: f.question, answer: f.answer, position: f.position ?? i })),
      },
      courseTrainers: { create: trainerIds.map((trainerId) => ({ trainerId })) },
      relatedFrom: {
        create: relatedCourseIds
          .filter((relatedCourseId) => relatedCourseId !== id)
          .map((relatedCourseId, i) => ({ relatedCourseId, position: i })),
      },
    },
    include: detailInclude,
  });

  pingIndexNow(`/courses/${course.slug}`);
  revalidatePath(`/courses/${course.slug}`);
  revalidateTag('courses');
  res.json(serializeCourse(course));
});

router.delete('/:id', requireAuth, async (req, res) => {
  const course = await prisma.course.delete({ where: { id: req.params.id } });
  revalidatePath(`/courses/${course.slug}`);
  revalidateTag('courses');
  res.json({ ok: true });
});

module.exports = router;
