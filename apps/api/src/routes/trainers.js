const express = require('express');
const { prisma } = require('@orbit/db');
const { requireAuth } = require('../middleware/auth');
const { revalidatePath } = require('../lib/revalidate');

const router = express.Router();

// ?active=1 (the public site): only trainers who teach at least one live course, so a
// trainer with no current courses drops off /trainers and the sitemap without being deleted.
const ACTIVE = { courseTrainers: { some: { course: { isPublished: true } } } };

router.get('/', async (req, res) => {
  const trainers = await prisma.trainer.findMany({
    where: req.query.active ? ACTIVE : undefined,
    include: { photo: true },
    orderBy: { name: 'asc' },
  });
  res.json(trainers);
});

router.get('/slug/:slug', async (req, res) => {
  const trainer = await prisma.trainer.findUnique({
    where: { slug: req.params.slug },
    include: { photo: true, courseTrainers: { include: { course: true } } },
  });
  const courses = (trainer?.courseTrainers || []).map((ct) => ct.course).filter((c) => c.isPublished);
  // No live courses = not a current trainer: the public profile 404s (the record stays for the admin).
  if (!trainer || !courses.length) return res.status(404).json({ error: 'Trainer not found' });
  res.json({
    ...trainer,
    // Public endpoint: never leak an unpublished/duplicate course onto a trainer's bio page.
    courses,
    courseTrainers: undefined,
  });
});

router.get('/:id', async (req, res) => {
  const trainer = await prisma.trainer.findUnique({
    where: { id: req.params.id },
    include: { photo: true, courseTrainers: { include: { course: true } } },
  });
  if (!trainer) return res.status(404).json({ error: 'Trainer not found' });
  res.json(trainer);
});

// Fields the admin's rich trainer-profile sections write — each one is an optional
// JSON array, stored as given (an empty array clears the section on the public page).
function extractTrainerFields(body) {
  const {
    name, slug, title, badge, bio, credentials, certifications, photoId,
    stats, careerJourney, skillGroups, publications, certificationCards,
  } = body;
  return {
    name,
    slug: slug ? slug.trim() : null,
    title,
    badge,
    bio,
    credentials,
    certifications,
    photoId,
    stats,
    careerJourney,
    skillGroups,
    publications,
    certificationCards,
  };
}

router.post('/', requireAuth, async (req, res) => {
  const trainer = await prisma.trainer.create({ data: extractTrainerFields(req.body) });
  revalidatePath('/trainers');
  if (trainer.slug) revalidatePath(`/trainers/${trainer.slug}`);
  res.status(201).json(trainer);
});

router.put('/:id', requireAuth, async (req, res) => {
  const trainer = await prisma.trainer.update({
    where: { id: req.params.id },
    data: extractTrainerFields(req.body),
    include: { courseTrainers: { include: { course: { select: { slug: true } } } } },
  });
  revalidatePath('/trainers');
  if (trainer.slug) revalidatePath(`/trainers/${trainer.slug}`);
  // Course pages embed trainer bio/credentials directly, so a trainer edit must
  // also bust every course page that lists them — otherwise it sits stale for
  // up to the full 1-hour revalidate window.
  trainer.courseTrainers.forEach((ct) => revalidatePath(`/courses/${ct.course.slug}`));
  res.json(trainer);
});

router.delete('/:id', requireAuth, async (req, res) => {
  const trainer = await prisma.trainer.delete({ where: { id: req.params.id } });
  revalidatePath('/trainers');
  if (trainer.slug) revalidatePath(`/trainers/${trainer.slug}`);
  res.json({ ok: true });
});

module.exports = router;
