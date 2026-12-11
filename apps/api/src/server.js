require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/auth');
const courseRoutes = require('./routes/courses');
const trainerRoutes = require('./routes/trainers');
const blogPostRoutes = require('./routes/blogPosts');
const jobRoutes = require('./routes/jobs');
const categoryRoutes = require('./routes/categories');
const redirectRoutes = require('./routes/redirects');
const leadRoutes = require('./routes/leads');
const mediaRoutes = require('./routes/media');
const pageRoutes = require('./routes/pages');
const settingsRoutes = require('./routes/settings');
const eventRoutes = require('./routes/events');
const menuRoutes = require('./routes/menu');

const app = express();

const allowedOrigins = (process.env.CORS_ORIGIN || '').split(',').filter(Boolean);
app.use(cors({ origin: allowedOrigins.length ? allowedOrigins : true }));
app.use(express.json({ limit: '2mb' }));

const UPLOAD_DIR = path.resolve(process.cwd(), process.env.UPLOAD_DIR || './uploads');
app.use('/uploads', express.static(UPLOAD_DIR));

app.get('/health', (_req, res) => res.json({ ok: true }));

app.use('/api/auth', authRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/trainers', trainerRoutes);
app.use('/api/blog-posts', blogPostRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/redirects', redirectRoutes);
app.use('/api/leads', leadRoutes);
app.use('/api/media', mediaRoutes);
app.use('/api/pages', pageRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/menu', menuRoutes);

app.use((req, res) => {
  res.status(404).json({ error: `No route for ${req.method} ${req.path}` });
});

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

const PORT = process.env.PORT || 4000;
// HOST=127.0.0.1 in production keeps the API reachable only through the web server's reverse proxy.
const HOST = process.env.HOST || '0.0.0.0';
app.listen(PORT, HOST, () => {
  console.log(`Orbit API listening on http://${HOST}:${PORT}`);
});
