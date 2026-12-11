const express = require('express');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const multer = require('multer');
const sharp = require('sharp');
const { prisma } = require('@orbit/db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

const UPLOAD_DIR = path.resolve(process.cwd(), process.env.UPLOAD_DIR || './uploads');
const PUBLIC_BASE = process.env.PUBLIC_UPLOAD_BASE_URL || 'http://localhost:4000/uploads';

if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 15 * 1024 * 1024 } });

router.get('/', requireAuth, async (req, res) => {
  const media = await prisma.media.findMany({ orderBy: { createdAt: 'desc' }, take: 200 });
  res.json(media);
});

router.post('/', requireAuth, upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

  const id = crypto.randomUUID();
  const filename = `${id}.webp`;
  const outputPath = path.join(UPLOAD_DIR, filename);

  const image = sharp(req.file.buffer).rotate();
  const metadata = await image.metadata();
  await image.webp({ quality: 82 }).toFile(outputPath);

  const media = await prisma.media.create({
    data: {
      url: `${PUBLIC_BASE}/${filename}`,
      altText: req.body.altText || null,
      width: metadata.width || null,
      height: metadata.height || null,
    },
  });

  res.status(201).json(media);
});

router.delete('/:id', requireAuth, async (req, res) => {
  const media = await prisma.media.findUnique({ where: { id: req.params.id } });
  if (!media) return res.status(404).json({ error: 'Not found' });

  const filename = media.url.split('/').pop();
  const filePath = path.join(UPLOAD_DIR, filename);
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

  await prisma.media.delete({ where: { id: req.params.id } });
  res.json({ ok: true });
});

module.exports = router;
