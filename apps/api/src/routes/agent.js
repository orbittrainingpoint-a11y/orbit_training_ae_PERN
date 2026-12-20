const express = require('express');
const { prisma } = require('@orbit/db');
const { requireAgent } = require('../middleware/agentAuth');
const { mailProposal, mailBlogDraft, strip } = require('../lib/agentMail');

// Access for the marketing agents (Orbit AI, /opt/orbit-ai). Deliberately narrow:
// - add a blog post as an unpublished draft;
// - read which pages to work on and what they contain now;
// - PROPOSE a page change. Proposals never touch the live page: a person approves them in the admin.
// Titles, H1s and URLs are not proposable (frozen until February 2027).
const router = express.Router();

const str = (v, max) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);
const SITE = 'https://orbittraining.ae';

// ------------------------------------------------------------------ safe HTML for agent content
// An allow-list check, not a cleaner: anything outside it is refused so the agent rewrites it.
const ALLOWED_TAGS = new Set(['h2', 'h3', 'h4', 'p', 'ul', 'ol', 'li', 'strong', 'b', 'em', 'i', 'a', 'br', 'table', 'thead', 'tbody', 'tr', 'th', 'td']);
function htmlProblem(html) {
  if (typeof html !== 'string' || !html.trim()) return 'empty';
  if (/<!--|<!\[|<\?/i.test(html)) return 'comments or processing instructions are not allowed';
  for (const m of html.matchAll(/<\s*(\/?)\s*([a-zA-Z0-9]+)([^>]*)>/g)) {
    const [, closing, tagRaw, attrs] = m;
    const tag = tagRaw.toLowerCase();
    if (!ALLOWED_TAGS.has(tag)) return `<${tag}> is not allowed`;
    if (closing) continue;
    const a = attrs.replace(/\/\s*$/, '').trim();
    if (!a) continue;
    if (tag !== 'a') return `attributes are not allowed on <${tag}>`;
    const hrefOnly = a.match(/^href\s*=\s*"([^"]*)"$/i);
    if (!hrefOnly) return 'links may only have an href attribute';
    const href = hrefOnly[1];
    if (!(href.startsWith('/') && !href.startsWith('//')) && !/^https:\/\/(www\.)?orbittraining\.ae(\/|$)/i.test(href)) {
      return `links must point to orbittraining.ae pages (got ${href.slice(0, 80)})`;
    }
  }
  return null;
}
const toRelative = (html) => html.replace(/href="https:\/\/(www\.)?orbittraining\.ae/gi, 'href="');

// Owner rule (20 Dec 2026): Orbit is an Autodesk testing center through Certiport, not a training partner.
const FALSE_CLAIM = /\bautodesk(['’]s)?[- ]+((certified|authori[sz]ed|official|approved|accredited)\s+)?(training|learning)\s+(partner|cent(er|re)|provider)\b|\b(certified|authori[sz]ed|official)\s+(autodesk\s+)?(training|learning)\s+partner\b|\b(certified|authori[sz]ed|official)\s+autodesk\s+(training|learning)\s+(cent(er|re)|provider)\b|\bpartner(ed|ship)?\s+(with|of)\s+autodesk\b/i;
const falseClaim = (text) => (FALSE_CLAIM.test(strip(text || '')) ? 'Orbit is an Autodesk testing center through Certiport, not a training partner: reword it' : null);

// Things a person must check before approving: prices, percentages, counts, years, guarantees.
function factFlags(text) {
  const t = strip(text);
  const flags = [];
  if (/\bAED\b|\bdirhams?\b|\$\s?\d|\bfee[s]?\b.*\d/i.test(t)) flags.push('mentions a price or fee');
  if (/\d+(\.\d+)?\s?%/.test(t)) flags.push('mentions a percentage');
  if (/\b\d{2,}[,\d]*\+?\s+(students|graduates|learners|candidates|trainees|professionals|companies|clients|reviews)\b/i.test(t)) flags.push('mentions a count of people or clients');
  if (/\b(guarantee[ds]?|100%|best in|number one|#1|top-rated|accredited|approved by|certified by)\b/i.test(t)) flags.push('makes a strong or official claim');
  if (/\b(19|20)\d{2}\b/.test(t)) flags.push('mentions a year');
  return flags;
}

// ------------------------------------------------------------------ blog drafts
router.post('/blog-drafts', requireAgent, async (req, res, next) => {
  try {
    const b = req.body || {};
    const title = str(b.title, 300);
    const slug = str(b.slug, 120);
    const bodyHtml = typeof b.bodyHtml === 'string' ? b.bodyHtml : '';
    if (!title || !slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || bodyHtml.length < 200) {
      return res.status(400).json({ error: 'title, slug (a-z, 0-9, -) and bodyHtml are required' });
    }
    if (/<script|<iframe|\son[a-z]+\s*=|javascript:/i.test(bodyHtml)) {
      return res.status(400).json({ error: 'bodyHtml may not contain scripts, iframes or event handlers' });
    }
    const claim = falseClaim(`${title} ${bodyHtml} ${b.excerpt || ''} ${b.metaTitle || ''} ${b.metaDescription || ''}`);
    if (claim) return res.status(400).json({ error: claim });
    const existing = await prisma.blogPost.findUnique({ where: { slug }, select: { id: true, isPublished: true } });
    if (existing) return res.status(409).json({ error: 'A post with this slug already exists', id: existing.id });
    const redirect = await prisma.redirect.findUnique({ where: { fromPath: `/blog/${slug}` } });
    if (redirect) return res.status(409).json({ error: `/blog/${slug} is a redirect; choose another slug` });

    const post = await prisma.blogPost.create({
      data: {
        slug, title, bodyHtml,
        excerpt: str(b.excerpt, 500),
        metaTitle: str(b.metaTitle, 120),
        metaDescription: str(b.metaDescription, 320),
        metaKeywords: str(b.metaKeywords, 500),
        author: str(b.author, 120),
        section: null,
        isPublished: false,
        publishedAt: null, // a draft with no date is never picked up by the publish scheduler
      },
      select: { id: true, slug: true, title: true, excerpt: true },
    });
    mailBlogDraft(post, str(b.agent, 60) || 'blog-writer');
    const admin = (process.env.ADMIN_URL || '').replace(/\/$/, '');
    return res.status(201).json({ id: post.id, slug: post.slug, adminUrl: admin ? `${admin}/blog/${post.id}` : null });
  } catch (e) {
    return next(e);
  }
});

// ------------------------------------------------------------------ which pages to work on
const COOLDOWN_DAYS = 14; // after a decision, leave a page alone so the change can show in the data

// Searches that are not from people looking for training (buyers of services, job seekers, operators).
const NOT_LEARNERS = /\b(hire|hiring|white label|outsourc\w*|agency|agencies|freelancers?|services?|company|companies|quote|quotation|jobs?|vacanc\w+|salary|salaries|login|free download|crack)\b|["]|site:/i;
// People searching our own name already know us: nothing to research or improve for those.
const OWN_NAME = /\borbit\b/i;
const isLearnerQuery = (q) => !OWN_NAME.test(q || '') && (!NOT_LEARNERS.test(q));

/**
 * Ranks course pages and blog posts by search demand. band=near (default): terms at 4-20, or page-1 terms
 * with few clicks. band=deep: terms ranking below 20, where the page has to beat its competitors on content.
 */
router.get('/page-work', requireAgent, async (req, res, next) => {
  try {
    const limit = Math.min(10, Math.max(1, Number(req.query.limit) || 3));
    const deep = req.query.band === 'deep';
    const last = await prisma.searchRow.findFirst({ where: { source: 'gsc' }, orderBy: { date: 'desc' }, select: { date: true } });
    if (!last) return res.json({ pages: [], note: 'No Search Console data yet.' });
    const end = last.date;
    const start = new Date(end.getTime() - 27 * 864e5);
    const rows = await prisma.$queryRawUnsafe(
      `SELECT page, query, SUM(clicks)::int AS clicks, SUM(impressions)::int AS impressions,
              SUM(position * impressions) / NULLIF(SUM(impressions), 0) AS position
         FROM search_rows
        WHERE source = 'gsc' AND date BETWEEN $1 AND $2 AND query <> '' AND page <> ''
          AND (page LIKE $3 OR page LIKE $4)
        GROUP BY page, query`,
      start, end, `${SITE}/courses/%`, `${SITE}/blog/%`,
    );
    const busy = await prisma.pageProposal.findMany({
      where: { OR: [{ status: 'pending' }, { decidedAt: { gte: new Date(Date.now() - COOLDOWN_DAYS * 864e5) } }] },
      select: { targetType: true, targetSlug: true },
    });
    const skip = new Set(busy.map((b) => `${b.targetType}:${b.targetSlug}`));
    // Search Console lists /slug and /slug/ separately (old and new addresses): count them as one page.
    const merged = new Map();
    const bestFor = new Map(); // query -> best position of any of our pages
    for (const r of rows) {
      const m = r.page.match(/^https:\/\/orbittraining\.ae\/(courses|blog)\/([a-z0-9-]+)\/?$/);
      if (!m || !isLearnerQuery(r.query)) continue;
      const key = `${m[1] === 'courses' ? 'course' : 'blogPost'}:${m[2]}`;
      const id = `${key}|${r.query}`;
      const t = merged.get(id) || { key, query: r.query, page: r.page.replace(/\/$/, ''), clicks: 0, impressions: 0, weighted: 0 };
      t.clicks += r.clicks;
      t.impressions += r.impressions;
      t.weighted += Number(r.position) * r.impressions;
      merged.set(id, t);
    }
    for (const t of merged.values()) {
      t.position = t.weighted / Math.max(1, t.impressions);
      if (t.impressions >= 3 && !(bestFor.get(t.query) <= t.position)) bestFor.set(t.query, t.position);
    }
    const byPage = new Map();
    for (const r of merged.values()) {
      const { key } = r;
      const [type, slug] = key.split(':');
      if (skip.has(key)) continue;
      const pos = r.position;
      if (deep) {
        // Leave a term alone when another of our pages ranks clearly better for it: pushing this one would compete with it.
        if (pos <= 20 || pos > 80 || bestFor.get(r.query) < pos - 3) continue;
        if (!byPage.has(key)) byPage.set(key, { type, slug, url: r.page, score: 0, terms: [] });
        const d = byPage.get(key);
        d.score += r.impressions;
        d.terms.push({ query: r.query, position: Math.round(pos * 10) / 10, impressions: r.impressions, clicks: r.clicks });
        continue;
      }
      // Demand worth chasing: terms at 4-20 (top of page 1 to page 2), and page-1 terms that get few clicks.
      const near = pos > 3 && pos <= 20 ? r.impressions * (pos <= 10 ? 1 : 0.7) : 0;
      const lowCtr = pos <= 6 && r.impressions >= 50 && r.clicks / r.impressions < 0.02 ? r.impressions * 0.5 : 0;
      if (!near && !lowCtr) continue;
      if (!byPage.has(key)) byPage.set(key, { type, slug, url: r.page, score: 0, terms: [] });
      const p = byPage.get(key);
      p.score += near + lowCtr;
      p.terms.push({ query: r.query, position: Math.round(pos * 10) / 10, impressions: r.impressions, clicks: r.clicks });
    }
    const ranked = [...byPage.values()].sort((a, b) => b.score - a.score);
    const out = [];
    for (const p of ranked) {
      if (out.length >= limit) break;
      const exists = p.type === 'course'
        ? await prisma.course.findFirst({ where: { slug: p.slug, isPublished: true }, select: { id: true } })
        : await prisma.blogPost.findFirst({ where: { slug: p.slug, isPublished: true }, select: { id: true } });
      if (!exists) continue;
      p.terms.sort((a, b) => b.impressions - a.impressions);
      out.push({ ...p, score: Math.round(p.score), terms: p.terms.slice(0, 25) });
    }
    return res.json({ band: deep ? 'deep' : 'near', period: { start: start.toISOString().slice(0, 10), end: end.toISOString().slice(0, 10) }, pages: out });
  } catch (e) {
    return next(e);
  }
});

/** What a page has now, so the agent writes changes that fit it (and does not repeat existing FAQs). */
router.get('/page-context', requireAgent, async (req, res, next) => {
  try {
    const type = req.query.type === 'blogPost' ? 'blogPost' : 'course';
    const slug = String(req.query.slug || '');
    if (type === 'course') {
      const c = await prisma.course.findFirst({
        where: { slug, isPublished: true },
        select: {
          id: true, slug: true, name: true, metaTitle: true, metaDescription: true, heroDescription: true,
          fullDescription1: true, fullDescription2: true, hours: true, coursePrice: true, courseMode: true, certificateType: true,
          category: { select: { name: true } },
          faqs: { orderBy: { position: 'asc' }, select: { question: true, answer: true } },
          relatedFrom: { orderBy: { position: 'asc' }, select: { relatedCourse: { select: { slug: true, name: true } } } },
        },
      });
      if (!c) return res.status(404).json({ error: 'No published course with this slug' });
      return res.json({ type, url: `${SITE}/courses/${c.slug}`, page: c, editable: ['meta_description', 'add_faqs', 'add_section'] });
    }
    const b = await prisma.blogPost.findFirst({
      where: { slug, isPublished: true },
      select: { id: true, slug: true, title: true, metaTitle: true, metaDescription: true, excerpt: true, bodyHtml: true },
    });
    if (!b) return res.status(404).json({ error: 'No published blog post with this slug' });
    return res.json({ type, url: `${SITE}/blog/${b.slug}`, page: b, editable: ['meta_description', 'add_section'] });
  } catch (e) {
    return next(e);
  }
});

// ------------------------------------------------------------------ proposals
const KINDS = { course: ['meta_description', 'add_faqs', 'add_section'], blogPost: ['meta_description', 'add_section'] };

router.post('/page-proposals', requireAgent, async (req, res, next) => {
  try {
    const b = req.body || {};
    const targetType = b.targetType === 'blogPost' ? 'blogPost' : b.targetType === 'course' ? 'course' : null;
    const kind = String(b.kind || '');
    const agent = str(b.agent, 60) || 'seo-optimizer';
    const summary = str(b.summary, 200);
    if (!targetType || !KINDS[targetType].includes(kind) || !summary) {
      return res.status(400).json({ error: `targetType (course|blogPost), kind (${KINDS.course.join('|')}) and summary are required; titles, H1s and URLs cannot be changed` });
    }
    const target = targetType === 'course'
      ? await prisma.course.findFirst({ where: { slug: String(b.slug || '') }, select: { id: true, slug: true, metaDescription: true, faqs: { select: { question: true } } } })
      : await prisma.blogPost.findFirst({ where: { slug: String(b.slug || '') }, select: { id: true, slug: true, metaDescription: true } });
    if (!target) return res.status(404).json({ error: 'Page not found' });

    let proposed;
    let current = null;
    const p = b.proposed || {};
    if (kind === 'meta_description') {
      const text = str(p.text, 400);
      if (!text || text.length < 70 || text.length > 165 || /<[^>]+>/.test(text)) return res.status(400).json({ error: 'meta description must be plain text, 70-165 characters' });
      if (text === target.metaDescription) return res.status(400).json({ error: 'same as the current meta description' });
      proposed = { text };
      current = { text: target.metaDescription || '' };
    } else if (kind === 'add_faqs') {
      const faqs = Array.isArray(p.faqs) ? p.faqs.slice(0, 5) : [];
      if (!faqs.length) return res.status(400).json({ error: 'proposed.faqs needs 1-5 { question, answer }' });
      const have = new Set((target.faqs || []).map((f) => f.question.trim().toLowerCase()));
      for (const f of faqs) {
        const q = str(f.question, 200);
        const a = typeof f.answer === 'string' ? f.answer.trim() : '';
        if (!q || a.length < 60) return res.status(400).json({ error: 'each FAQ needs a question and an answer of at least 60 characters' });
        if (have.has(q.toLowerCase())) return res.status(400).json({ error: `the page already has the FAQ "${q}"` });
        const problem = htmlProblem(a.startsWith('<') ? a : `<p>${a}</p>`);
        if (problem) return res.status(400).json({ error: `FAQ answer: ${problem}` });
      }
      proposed = { faqs: faqs.map((f) => ({ question: f.question.trim(), answer: toRelative(f.answer.trim()) })) };
      current = { count: (target.faqs || []).length };
    } else {
      const html = typeof p.html === 'string' ? p.html.trim() : '';
      if (html.length < 200 || html.length > 8000) return res.status(400).json({ error: 'a new section needs 200-8000 characters of HTML' });
      const problem = htmlProblem(html);
      if (problem) return res.status(400).json({ error: `section HTML: ${problem}` });
      if (/<h1/i.test(html)) return res.status(400).json({ error: 'no H1 in a section' });
      proposed = { html: toRelative(html) };
    }
    const claim = falseClaim(JSON.stringify(proposed));
    if (claim) return res.status(400).json({ error: claim });
    const flags = factFlags(JSON.stringify(proposed));

    // One open proposal per page and kind: a newer one replaces the older.
    await prisma.pageProposal.updateMany({
      where: { targetType, targetId: target.id, kind, status: 'pending' },
      data: { status: 'superseded', decidedAt: new Date(), note: 'Replaced by a newer proposal' },
    });
    const created = await prisma.pageProposal.create({
      data: {
        agent, targetType, targetId: target.id, targetSlug: target.slug, kind, summary,
        reason: str(b.reason, 2000),
        evidence: {
          terms: Array.isArray(b.evidence?.terms) ? b.evidence.terms.slice(0, 25) : [],
          factFlags: flags,
          competitors: (Array.isArray(b.evidence?.competitors) ? b.evidence.competitors : []).slice(0, 5)
            .filter((c) => /^https?:\/\//i.test(c?.url || ''))
            .map((c) => ({ url: String(c.url).slice(0, 500), title: String(c.title || '').slice(0, 200), words: Number(c.words) || 0 })),
          gaps: (Array.isArray(b.evidence?.gaps) ? b.evidence.gaps : []).slice(0, 8).map((g) => String(g).slice(0, 300)),
        },
        current, proposed,
      },
    });
    mailProposal({ ...created, reason: [created.reason, flags.length ? `Check before approving: it ${flags.join(', ')}.` : ''].filter(Boolean).join(' ') });
    return res.status(201).json({ id: created.id, status: created.status, factFlags: flags });
  } catch (e) {
    return next(e);
  }
});

module.exports = router;
module.exports.htmlProblem = htmlProblem;
module.exports.factFlags = factFlags;
module.exports.isLearnerQuery = isLearnerQuery;
