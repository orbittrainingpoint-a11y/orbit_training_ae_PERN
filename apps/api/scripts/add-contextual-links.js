/**
 * Links established blog posts to newer ones on the same topic by turning a phrase that is
 * already in the older post into a link; when no phrase is given, a "Read next" line is added.
 *
 *   node scripts/add-contextual-links.js <links.json>            # dry run
 *   node scripts/add-contextual-links.js <links.json> --apply
 *
 * links.json: [{ "to": slug, "from": slug, "phrase": regex source | null }]
 * A link waits until its target is published, so the list may include scheduled posts: run it
 * again after they go live. Safe to re-run: a post that already links to the target is skipped.
 * Text inside links, headings, tables and figures is never touched. Each changed body is first
 * saved to <links.json>.backup.jsonl.
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { prisma } = require('@orbit/db');
const { revalidateTag } = require('../src/lib/revalidate');
const { submitIndexNow } = require('../src/lib/indexnow');

const file = process.argv.slice(2).find((a) => !a.startsWith('--'));
const APPLY = process.argv.includes('--apply');
const SKIP = /<a\b[\s\S]*?<\/a>|<h[1-6]\b[\s\S]*?<\/h[1-6]>|<(table|figure|script|style|pre)\b[\s\S]*?<\/\1>|<[^>]+>|&[#\w]+;/gi;
const escHtml = (s) => s.replace(/&(?!#?\w+;)/g, '&amp;').replace(/</g, '&lt;');

/** Links the first occurrence of `phrase` in running text; null when there is none. */
function linkPhrase(html, phrase, href) {
  const text = html.replace(SKIP, (m) => '\u0001'.repeat(m.length));
  const m = new RegExp(phrase, 'i').exec(text);
  if (!m || !m[0].trim() || m[0].includes('\u0001')) return null;
  const end = m.index + m[0].length;
  const clean = (s) => s.replace(/\u0001+/g, ' ').replace(/\s+/g, ' ');
  return {
    html: `${html.slice(0, m.index)}<a href="${href}">${html.slice(m.index, end)}</a>${html.slice(end)}`,
    context: `${clean(text.slice(Math.max(0, m.index - 60), m.index))}[${m[0]}]${clean(text.slice(end, end + 50))}`,
  };
}

async function main() {
  if (!file) throw new Error('usage: add-contextual-links.js <links.json> [--apply]');
  const links = JSON.parse(fs.readFileSync(file, 'utf8'));
  const slugs = [...new Set(links.flatMap((l) => [l.to, l.from]))];
  const posts = new Map((await prisma.blogPost.findMany({ where: { slug: { in: slugs } } })).map((p) => [p.slug, p]));
  const live = (s) => posts.get(s)?.isPublished && !posts.get(s).section;
  const changed = new Map();
  const n = { added: 0, already: 0, waiting: 0, problem: 0 };

  for (const l of links) {
    if (!posts.has(l.to) || !live(l.from)) { n.problem += 1; console.log('!!', !posts.has(l.to) ? `no target ${l.to}` : `source not live ${l.from}`); continue; }
    if (!live(l.to)) { n.waiting += 1; continue; }
    const body = changed.get(l.from) ?? posts.get(l.from).bodyHtml ?? '';
    const href = `/blog/${l.to}`;
    if (body.includes(`${href}"`)) { n.already += 1; continue; }
    let after;
    if (l.phrase) {
      const r = linkPhrase(body, l.phrase, href);
      if (!r) { n.problem += 1; console.log('!! phrase not found:', l.from, '->', l.to, l.phrase); continue; }
      after = r.html;
      console.log(`${l.from} -> ${l.to}\n     ${r.context}`);
    } else {
      after = `${body}\n<p><strong>Read next:</strong> <a href="${href}">${escHtml(posts.get(l.to).title)}</a></p>`;
      console.log(`${l.from} -> ${l.to}\n     (Read next line)`);
    }
    changed.set(l.from, after);
    n.added += 1;
  }

  if (APPLY && changed.size) {
    for (const [slug, bodyHtml] of changed) {
      fs.appendFileSync(`${path.resolve(file)}.backup.jsonl`, `${JSON.stringify({ at: new Date().toISOString(), slug, bodyHtml: posts.get(slug).bodyHtml })}\n`);
      await prisma.blogPost.update({ where: { slug }, data: { bodyHtml } });
    }
    await revalidateTag('blog-posts');
    console.log('IndexNow', await submitIndexNow([...changed.keys()].map((s) => `/blog/${s}`)));
  }
  console.log(`${new Date().toISOString()} ${APPLY ? '' : '[dry] '}${n.added} links in ${changed.size} posts; ${n.already} already there, ${n.waiting} waiting for publication, ${n.problem} problems`);
}

module.exports = { linkPhrase };
if (require.main === module) main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
