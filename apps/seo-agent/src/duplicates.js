const config = require('../config');
const { tokens } = require('./parse');

const group = (pages, key) => {
  const m = new Map();
  for (const p of pages) {
    const k = (key(p) || '').toLowerCase().trim();
    if (!k) continue;
    if (!m.has(k)) m.set(k, []);
    m.get(k).push(p.url);
  }
  return [...m.entries()].filter(([, v]) => v.length > 1).map(([value, urls]) => ({ value, urls }));
};

// 32-bit FNV-1a with seed
function hash(str, seed) {
  let h = 0x811c9dc5 ^ seed;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}
const K = 96;
function minhash(words) {
  const sig = new Array(K).fill(0xffffffff);
  for (let i = 0; i + 4 < words.length; i += 1) {
    const sh = words.slice(i, i + 5).join(' ');
    for (let k = 0; k < K; k += 1) {
      const h = hash(sh, k * 2654435761);
      if (h < sig[k]) sig[k] = h;
    }
  }
  return sig;
}

function analyseDuplicates(pages) {
  const ok = pages.filter((p) => p.status === 200 && p.text);

  // Boilerplate: sentences present on many pages
  const sentFreq = new Map();
  const pageSents = new Map();
  for (const p of ok) {
    const sents = [...new Set(p.text.split(/(?<=[.!?؟])\s+/).map((s) => s.trim().toLowerCase()).filter((s) => tokens(s).length >= 6))];
    pageSents.set(p.url, sents);
    sents.forEach((s) => sentFreq.set(s, (sentFreq.get(s) || 0) + 1));
  }
  const boilerThreshold = Math.max(5, Math.round(ok.length * 0.03));
  for (const p of ok) {
    const sents = pageSents.get(p.url);
    let total = 0;
    let unique = 0;
    for (const s of sents) {
      const n = tokens(s).length;
      total += n;
      if (sentFreq.get(s) < boilerThreshold) unique += n;
    }
    p.uniqueContentWords = unique;
    p.uniqueRatio = total ? Math.round((unique / total) * 100) : 0;
    if (total > 200 && p.uniqueRatio < 50) {
      p.issues.push({ severity: 'High', area: 'Duplicate', msg: `Only ${p.uniqueRatio}% of the text is unique to this page (rest is shared template text)`, fix: 'Replace templated paragraphs with course-specific content (tools, projects, outcomes, local job market).' });
    }
  }

  // Exact duplicates
  const dupTitles = group(ok, (p) => p.title);
  const dupMetas = group(ok, (p) => p.meta);
  const dupH1s = group(ok, (p) => p.h1s && p.h1s[0]);
  for (const g of dupTitles) for (const u of g.urls) ok.find((p) => p.url === u).issues.push({ severity: 'High', area: 'Duplicate', msg: `Title shared with ${g.urls.length - 1} other page(s)`, fix: 'Write a unique title.' });
  for (const g of dupMetas) for (const u of g.urls) ok.find((p) => p.url === u).issues.push({ severity: 'Medium', area: 'Duplicate', msg: `Meta description shared with ${g.urls.length - 1} other page(s)`, fix: 'Write a unique description.' });
  for (const g of dupH1s) for (const u of g.urls) ok.find((p) => p.url === u).issues.push({ severity: 'High', area: 'Duplicate', msg: `H1 shared with ${g.urls.length - 1} other page(s)`, fix: 'Write a unique H1.' });

  // Headings reused across the site (template headings)
  const headMap = new Map();
  for (const p of ok) {
    for (const h of new Set((p.outline || []).filter((x) => x.level >= 2 && x.level <= 3).map((x) => `H${x.level}|${x.text.toLowerCase()}`))) {
      if (!headMap.has(h)) headMap.set(h, []);
      headMap.get(h).push(p.url);
    }
  }
  const repeatedHeadings = [...headMap.entries()]
    .filter(([, urls]) => urls.length >= 3)
    .map(([k, urls]) => ({ level: k.split('|')[0], heading: k.split('|').slice(1).join('|'), count: urls.length, urls }))
    .sort((a, b) => b.count - a.count);

  // Near-duplicate pairs (minhash on 5-word shingles, boilerplate kept — this finds templated pages)
  const sigs = ok.filter((p) => p.wordCount > 150).map((p) => ({ p, sig: minhash(tokens(p.text)) }));
  const nearDup = [];
  for (let i = 0; i < sigs.length; i += 1) {
    for (let j = i + 1; j < sigs.length; j += 1) {
      let same = 0;
      const a = sigs[i].sig;
      const b = sigs[j].sig;
      for (let k = 0; k < K; k += 1) if (a[k] === b[k]) same += 1;
      const sim = same / K;
      if (sim >= 0.5) nearDup.push({ a: sigs[i].p.url, b: sigs[j].p.url, similarity: Math.round(sim * 100), typeA: sigs[i].p.type, typeB: sigs[j].p.type });
    }
  }
  nearDup.sort((x, y) => y.similarity - x.similarity);
  const nearCount = new Map();
  nearDup.forEach((d) => { if (d.similarity >= 70) { nearCount.set(d.a, (nearCount.get(d.a) || 0) + 1); nearCount.set(d.b, (nearCount.get(d.b) || 0) + 1); } });
  for (const p of ok) {
    const n = nearCount.get(p.url);
    if (n) p.issues.push({ severity: 'High', area: 'Duplicate', msg: `≥70% similar to ${n} other page(s)`, fix: 'See the Duplicates sheet; rewrite or consolidate (301) near-identical pages.' });
    p.nearDupCount = n || 0;
  }

  // Keyword cannibalisation: several pages whose title targets the same priority keyword
  const cannibal = [];
  for (const c of config.priorityCourses) {
    const core = tokens(c.keyword).filter((t) => !['in', 'course', 'courses', 'training', 'dubai'].includes(t));
    // Same intent = title contains the course tokens, none of the "different course" tokens,
    // and (for articles) is itself about a course/training rather than a comparison or news item.
    const hits = ok.filter((p) => {
      if (p.type === 'Arabic course') return false;
      const t = (p.title || '').toLowerCase();
      const h1 = ((p.h1s || [])[0] || '').toLowerCase();
      if (!core.every((k) => new RegExp(`(^|[^a-z0-9])${k}`).test(t))) return false;
      const slug = p.path.split('/').pop();
      if (p.path !== `/courses/${c.slug}` && c.avoid.some((a) => new RegExp(`\\b${a.replace(/-/g, '[- ]')}`).test(t) || slug.split('-').includes(a))) return false;
      if (p.type === 'Course' || p.path === `/courses/${c.slug}`) return true;
      if (/\bvs\.?\b|versus|compar|what'?s new|introducing|\d{4}:/.test(t)) return false;
      // The brand suffix ("| Orbit Training Center Dubai") is not a topic signal.
      const topic = `${t} ${h1}`.replace(/orbit training (center|centre|institute)( dubai)?/g, ' ');
      return /\b(course|courses|training|classes|institute|certification)\b/.test(topic) && /dubai|uae/.test(topic);
    });
    if (hits.length > 1) {
      const target = `/courses/${c.slug}`;
      cannibal.push({ keyword: c.keyword, target, competing: hits.filter((p) => p.path !== target).map((p) => `${p.path} [${p.type}]`), count: hits.length });
    }
  }

  // Link graph: inlinks from other pages (all links, incl. menus) and in-content inlinks
  const inAll = new Map();
  const inContent = new Map();
  const anchorsTo = new Map();
  for (const p of ok) {
    for (const t of p.allInternal || []) if (t !== p.path) inAll.set(t, (inAll.get(t) || 0) + 1);
    for (const a of p.internalAnchors || []) {
      if (a.to === p.path) continue;
      inContent.set(a.to, (inContent.get(a.to) || 0) + 1);
      if (!anchorsTo.has(a.to)) anchorsTo.set(a.to, new Set());
      if (a.anchor) anchorsTo.get(a.to).add(a.anchor.slice(0, 60));
    }
  }
  for (const p of ok) {
    p.inlinks = inAll.get(p.path) || 0;
    p.contentInlinks = inContent.get(p.path) || 0;
    p.anchorsIn = [...(anchorsTo.get(p.path) || [])].slice(0, 8);
    if (p.path !== '/' && p.inlinks === 0) p.issues.push({ severity: 'High', area: 'Links', msg: 'Orphan page — no internal links point to it', fix: 'Link it from its hub (category/course list) and 2–3 related pages.' });
    else if (['Course', 'Arabic course'].includes(p.type) && p.contentInlinks === 0) p.issues.push({ severity: 'Medium', area: 'Links', msg: 'No contextual (in-content) internal links point here — only menus/grids', fix: 'Add in-body links from relevant blogs and related courses with keyword anchors.' });
  }

  return { dupTitles, dupMetas, dupH1s, repeatedHeadings, nearDup, cannibal, boilerThreshold };
}

module.exports = { analyseDuplicates };
