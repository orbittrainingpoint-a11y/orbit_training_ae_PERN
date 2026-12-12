/**
 * SEO content fixes, round 3: answer-first openings for blog and news posts.
 *
 *   node scripts/seo-content-fixes-3.js --dry-run --out=/path/plan.json   # plan only
 *   node scripts/seo-content-fixes-3.js --out=/path/applied.json          # apply
 *
 * A post "answers first" when its opening sentence states what the topic is (no filler such as
 * "In today's fast-paced world…") and the opening paragraph is at most 80 words.
 *   - Opening already direct but too long  → split after the first sentences (~20–50 words).
 *   - Opening is a hook or filler          → a one-to-two sentence summary from
 *                                           data/post-leads.json is placed before it. Each lead
 *                                           was written from that post's own title, headings
 *                                           and intro; none adds a fact the post doesn't state.
 *   - Posts written as a vendor's own product announcement ("Today, we're excited to announce
 *     the release of AutoCAD 2026") are left untouched and only listed: they need an editorial
 *     decision (rewrite, unpublish or delete), not a better opening.
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { prisma } = require('@orbit/db');
const { revalidateTag } = require('../src/lib/revalidate');

const DRY = process.argv.includes('--dry-run');
const OUT = (process.argv.find((a) => a.startsWith('--out=')) || '').slice(6) || 'seo-content-changes-3.json';
const LEADS = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'post-leads.json'), 'utf8'));

const tokens = (s) => (s.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []);
const strip = (h) => (h || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
  .replace(/&#8217;|&rsquo;/g, "'").replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').trim();
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Kept identical to the SEO agent's answer-first rule (apps/seo-agent/src/parse.js).
const FILLER = /^(in (today[’']?s?|the (ever|rapid|fast|dynamic|competitive|digital|modern|current|constantly)[\w-]*|an era|an age|a world|the world of|the realm of|recent years)|as (we|businesses|technology|technologies|the world|web|industries|organizations|companies)\b|imagine\b|have you\b|ever wondered|picture this|let[’']?s\b|welcome\b|when it comes to)/i;
const VERBS = /\b(is|are|was|were|teaches|covers|helps|means|refers|represents|encompasses|includes|provides|offers|enables|allows|describes|defines|serves|remains|requires|powers|gives|lets|launched|announced|unveiled|introduced|stands)\b/i;
const firstSentence = (t) => (t.split(/[.!?؟](?=\s|$)/)[0] || '').trim();
const direct = (t) => !FILLER.test(firstSentence(t)) && VERBS.test(firstSentence(t));

const VENDOR_VOICE = /(today|as we move deeper into 2026),?\s+we(?:’|'|&#8217;|&rsquo;)re\s+(?:excited|thrilled|proud)\s+to\s+(?:announce|unveil)|we(?:’|'|&#8217;|&rsquo;)re thrilled to unveil|at autodesk,\s+we(?:’|'|&#8217;|&rsquo;)re/i;

// Split a paragraph's inner HTML after whole sentences once ~20 words are reached (never inside a tag).
function splitOpening(inner) {
  let depth = 0;
  let words = 0;
  for (let i = 0; i < inner.length; i += 1) {
    const ch = inner[i];
    if (ch === '<') { depth += 1; continue; }
    if (ch === '>') { depth -= 1; continue; }
    if (depth) continue;
    if (/\s/.test(ch) && i > 0 && !/\s/.test(inner[i - 1])) words += 1;
    if (!/[.!?]/.test(ch) || words < 20) continue;
    // A sentence may end inside inline markup ("…programme.</strong> For a beginner…").
    let j = i + 1;
    while (inner.startsWith('</', j) && inner.indexOf('>', j) > 0) j = inner.indexOf('>', j) + 1;
    if (/\s/.test(inner[j] || '')) {
      const a = inner.slice(0, j).trim();
      const b = inner.slice(j).trim();
      if (tokens(strip(b)).length >= 8) return [a, b];
      return null;
    }
  }
  return null;
}

async function main() {
  const changes = [];
  const vendorVoice = [];
  const updates = [];
  const posts = await prisma.blogPost.findMany({ where: { isPublished: true }, select: { id: true, slug: true, section: true, title: true, bodyHtml: true } });
  for (const p of posts) {
    const url = p.section ? `/${p.section}/${p.slug}` : `/blog/${p.slug}`;
    const html = p.bodyHtml || '';
    if (VENDOR_VOICE.test(html)) { vendorVoice.push({ url, title: p.title }); continue; }

    const m = [...html.matchAll(/<p([^>]*)>([\s\S]*?)<\/p>/gi)].find((x) => tokens(strip(x[2])).length >= 12);
    if (!m) continue;
    const text = strip(m[2]);
    const len = tokens(text).length;
    if (direct(text) && len <= 80) continue;

    let next = null;
    let kind = null;
    if (direct(text)) {
      // Opening already answers the question; it is only too long to be quoted as one passage.
      let inner = m[2];
      const parts = [];
      for (let guard = 0; guard < 4 && tokens(strip(inner)).length > 80; guard += 1) {
        const s = splitOpening(inner);
        if (!s) break;
        parts.push(s[0]);
        [, inner] = s;
      }
      if (parts.length && tokens(strip(parts[0])).length <= 80) {
        next = html.replace(m[0], [...parts, inner].map((x) => `<p${m[1]}>${x}</p>`).join('\n'));
        kind = 'Opening paragraph split';
      }
    }
    if (!next && LEADS[p.slug]) {
      next = html.replace(m[0], `<p>${esc(LEADS[p.slug])}</p>\n${m[0]}`);
      kind = 'Answer-first lead added';
    }
    if (!next) { changes.push({ kind: 'No change (no lead written)', record: url, before: firstSentence(text).slice(0, 160) }); continue; }
    changes.push({ kind, record: url, field: 'bodyHtml', before: firstSentence(text).slice(0, 200), after: kind.startsWith('Answer') ? LEADS[p.slug] : '(split)' });
    updates.push(() => prisma.blogPost.update({ where: { id: p.id }, data: { bodyHtml: next } }));
  }

  const summary = changes.reduce((acc, c) => ({ ...acc, [c.kind]: (acc[c.kind] || 0) + 1 }), {});
  summary['Vendor-voice announcement (left for editorial decision)'] = vendorVoice.length;
  fs.writeFileSync(OUT, JSON.stringify({ generatedAt: new Date().toISOString(), dryRun: DRY, summary, changes, vendorVoice }, null, 1));
  console.log(DRY ? 'DRY RUN — nothing written' : `Applying ${updates.length} post updates…`);
  console.log(summary);
  if (!DRY) {
    for (let i = 0; i < updates.length; i += 25) await prisma.$transaction(updates.slice(i, i + 25).map((f) => f()));
    console.log('Done; cache tag revalidated: blog-posts:', await revalidateTag('blog-posts'));
  }
}

module.exports = { main, LEADS };

if (require.main === module) {
  main().catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => prisma.$disconnect());
}
