import { decodeEntities } from './safeHtml';

// Contextual internal links between articles, and from course pages to the guides about them.
// Matching uses titles plus the links between posts (the list API carries no bodies):
// distinctive shared words score, common words don't. Deterministic, so the same page always links the same articles.

const STOP = new Set(('a an and are as at be best by can do does dubai for from guide how in into is it its '
  + 'of on or our the their this to top uae vs what when where which who why will with you your 2024 2025 '
  + '2026 2027 new tips course courses training learn learning beginners complete explained important factors '
  + 'consider reasons essential role ways things should need know '
  // Headline filler that says nothing about the topic ("What Changes", "Starts Now", "What It Means").
  + 'changes change changed starts now actually means really work works works can\'t cannot get getting '
  + 'whats what\'s does doesn\'t here why next first ultimate guide part revolution revolutionizing introducing').split(' '));

// Entities are decoded first: "Dubai&#x27;s" must not yield a rare shared word "x27".
const words = (s) => [...new Set(decodeEntities(String(s || '')).toLowerCase().replace(/['’]s\b/g, '')
  .split(/[^a-z0-9+#.]+/).map((w) => w.replace(/\.$/, '')).filter((w) => w.length > 2 && !STOP.has(w)))];

export const postPath = (p) => (p.section ? `/${p.section}/${p.slug}` : `/blog/${p.slug}`);

// Off-topic general news is not a good related read.
const LINKABLE = (p) => !['news', 'technology'].includes(p.section);

// Slugs of the /blog and section posts an article body links to.
const linkedSlugs = (html) => new Set([...String(html || '').matchAll(/href="(?:https:\/\/orbittraining\.ae)?\/(?:blog|software|computer_and_ai)\/([a-z0-9-]+)\/?["#]/g)].map((m) => m[1]));

// Shared words are weighted by rarity (IDF): two posts that both say "Revit" are related,
// two that both say "career" are not. An editorial link between the two posts, either way
// (the list API gives each post's outgoing `links`), counts as a strong match on its own.
export function relatedPosts(post, all, limit = 4) {
  const outgoing = post.bodyHtml ? linkedSlugs(post.bodyHtml) : new Set(post.links || []);
  const pool = (all || []).filter((p) => LINKABLE(p));
  const df = new Map();
  for (const p of pool) for (const w of words(p.title)) df.set(w, (df.get(w) || 0) + 1);
  const idf = (w) => Math.log((pool.length + 1) / ((df.get(w) || 0) + 1));
  const mine = words(post.title);
  if (!mine.length) return [];
  const scored = pool
    .filter((p) => p.slug !== post.slug)
    .map((p) => {
      const theirs = new Set(words(p.title));
      const shared = mine.filter((w) => theirs.has(w));
      const linked = (outgoing.has(p.slug) ? 3 : 0) + ((p.links || []).includes(post.slug) ? 3 : 0);
      const score = shared.reduce((n, w) => n + idf(w), 0) + linked + (p.section ? 0 : 0.1);
      // One rare word in common ("Extended" Support vs "Extended" Reality) can be a coincidence:
      // such matches only fill in when a post has fewer than two stronger ones.
      return { p, score, strong: shared.length >= 2 || linked > 0 };
    })
    .filter((x) => x.score >= 3)
    .sort((a, b) => b.score - a.score || String(b.p.publishedAt).localeCompare(String(a.p.publishedAt)));
  const strong = scored.filter((x) => x.strong).slice(0, limit);
  const weak = strong.length >= 2 ? [] : scored.filter((x) => !x.strong).slice(0, 2 - strong.length);
  return [...strong, ...weak].map((x) => x.p);
}

// "Revit MEP Training Course in Dubai" -> "revit mep"
const GENERIC = /\b(course|courses|training|program|programme|diploma|development|certified|certification|in dubai|dubai)\b/gi;
export function courseTopic(name) {
  return String(name || '').replace(/\(.*?\)/g, '').replace(GENERIC, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
}

// Articles whose title names the course's tool ("Twinmotion", "Power BI", "Revit MEP").
const BROAD = new Set('microsoft autodesk adobe bentley data web social game video structural essential accounting digital search quantity interior graphic python3 cisco oracle windows linux aws azure ai chat solar bim revit autocad advance advanced frontend'.split(' '));
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function guidesForCourse(course, all, limit = 4) {
  const topic = courseTopic(course.name).replace(/&/g, 'and');
  if (topic.length < 3) return [];
  // The full topic ("revit mep"); for a long name also its distinctive first word ("figma").
  const first = topic.split(' ')[0];
  const terms = [topic, ...(first !== topic && first.length >= 4 && !BROAD.has(first) ? [first] : [])];
  // A brand-led name is also matched without the brand ("autocad civil 3d" -> "civil 3d"), when
  // what is left is still a specific phrase of two or more words.
  const rest = topic.split(' ').slice(1);
  if (BROAD.has(first) && rest.length >= 2) terms.push(rest.join(' '));
  const re = new RegExp(`(^|[^a-z0-9])(${terms.map(esc).join('|')})($|[^a-z0-9])`, 'i');
  return (all || [])
    .filter((p) => LINKABLE(p) && re.test(p.title.replace(/&amp;/g, '&').replace(/&/g, 'and')))
    .sort((a, b) => (a.section ? 1 : 0) - (b.section ? 1 : 0) || String(b.publishedAt).localeCompare(String(a.publishedAt)))
    .slice(0, limit);
}
