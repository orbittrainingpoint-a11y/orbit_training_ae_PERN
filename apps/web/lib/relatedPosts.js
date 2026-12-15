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
const BROAD = new Set('microsoft autodesk adobe bentley data web social game video structural essential accounting digital search quantity interior graphic python3 cisco oracle windows linux aws azure ai chat solar bim revit autocad advance advanced frontend professional'.split(' '));
// Hand-picked guides for courses whose tool no article title names. Courses with no genuinely
// related article (accounting software, for example) are left out rather than padded.
const GUIDE_PICKS = {
  'advance-excel-course-in-dubai': ['power-bi-vs-excel-which-to-learn-first', 'data-analyst-vs-data-scientist-career-path-dubai'],
  'adobe-xd-course-in-dubai': ['5-major-trends-in-web-design-for-2024', 'what-career-opportunities-does-adobe-training-offer-in-dubai'],
  'after-effects-course': ['why-3ds-max-for-motion-graphics-is-a-game-changer-in-2026', 'what-career-opportunities-does-adobe-training-offer-in-dubai'],
  'ai-llm-course-in-dubai': ['8-reasons-why-python-is-essential-for-ai-and-ml', 'how-to-write-better-ai-prompts-business-professionals'],
  'ai-marketing-course-in-dubai': ['how-to-write-better-ai-prompts-business-professionals', 'what-is-the-biggest-trend-now-in-digital-marketing'],
  'ai-prompt-engineering-course': ['how-to-write-better-ai-prompts-business-professionals', 'autodesk-assistant-revit-2027-prompts-dubai'],
  'ai-web-development-course-in-dubai': ['what-are-the-components-of-web-development', 'what-is-new-in-web-development-in-2024'],
  'allplan-course-in-dubai': ['bim-integrated-structural-analysis-dubai', 'what-is-bim-building-information-modeling-complete-guide'],
  'archicad-course': ['what-is-bim-building-information-modeling-complete-guide', 'twinmotion-for-beginners-first-walkthrough'],
  'autodesk-maya-course-in-dubai': ['maya-for-beginners-first-week-rigging', 'maya-vs-3ds-max-2026-dubai-students', '3d-animator-salary-dubai-maya-skills'],
  'autodesk-vault-plm-course-in-dubai': ['pdm-vs-plm-explained-vault', 'setting-up-vault-check-in-check-out-guide', 'autodesk-vault-vs-shared-folders-pdm'],
  'aws-server-course-in-dubai': ['vps-vs-shared-hosting-dedicated-servers-uae', 'server-administration-careers-uae-vps-skills'],
  'azure-server-course-in-dubai': ['windows-server-2025-new-features-upgrade', 'windows-server-2016-end-of-support-uae'],
  'bentley-microstation-course-in-dubai': ['microstation-vs-autocad-uae-drafters', 'uae-government-entities-bentley-software', 'bentley-civil-engineering-ecosystem-uae-2026'],
  'bim-360-construction-cloud-course-in-dubai': ['bim-360-certification-paths-explained', 'setting-up-construction-cloud-project-admin-guide', 'bim-360-vs-navisworks-coordination-tool'],
  'bim-standards-iso-19650-course-in-dubai': ['iso-19650-explained-practical-guide-bim-professionals-dubai', 'iso-19650-certification-options-compared', 'information-delivery-plans-template-uae'],
  'canva-course-in-dubai': ['what-are-the-5-common-mistakes-graphic-designers-make', 'graphic-design-portfolio-tips-what-dubai-employers-actually-look-for'],
  'ccnp-course-in-dubai': ['helpdesk-to-network-administrator-uae-career-timeline', 'comptia-vs-cisco-it-certification-dubai'],
  'ccnp-encor-350-401-preparation-course-dubai': ['helpdesk-to-network-administrator-uae-career-timeline', 'vendor-neutral-vs-specific-it-certifications-dubai'],
  'chat-gpt-course-in-dubai': ['how-to-write-better-ai-prompts-business-professionals', 'autocad-ai-assistant'],
  'coreldraw-course': ['indesign-vs-illustrator-which-adobe-tool-to-learn-in-dubai', 'graphic-design-portfolio-tips-what-dubai-employers-actually-look-for'],
  'e-commerce-marketing': ['how-to-get-started-with-digital-marketing-in-2024-a-comprehensive-guide', 'unveiling-the-key-components-of-seo'],
  'essential-networking-course': ['comptia-network-plus-explained-exam', 'comptia-vs-cisco-it-certification-dubai'],
  'figma-ui-ux-course-in-dubai': ['5-major-trends-in-web-design-for-2024', 'wordpress-ux-ui-case-studies-how-top-brands-create-engaging-user-experiences'],
  'fintech-development-course-in-dubai': ['swift-messaging-international-bank-transfers'],
  'fortinet-fortigate-firewall-course-in-dubai': ['vps-firewall-ssh-hardening-practical-checklist', 'comptia-security-plus-v8-sy0-801-changes'],
  'framer-development-course-in-dubai': ['5-major-trends-in-web-design-for-2024', 'what-qulifications-need-for-web-designing'],
  'grasshopper-course-in-dubai': ['rhino-vs-sketchup-vs-3ds-max-which-3d-modeling-software-should-you-learn-first', 'dynamo-for-revit-visual-programming-bim-workflows'],
  'html-web-development-course': ['what-are-the-components-of-web-development', 'how-does-javascript-improve-websites'],
  'infraworks-course-in-dubai': ['infraworks-for-beginners-first-3d-context-model', 'infraworks-vs-civil-3d-planning-design', 'using-gis-data-in-infraworks-uae-guide'],
  'interior-design-certified-diploma-course-dubai': ['interior-designer-salary-dubai', 'lighting-material-mistakes-renders-look-fake'],
  'interior-design-training-course-in-dubai': ['interior-designer-salary-dubai', 'lighting-material-mistakes-renders-look-fake'],
  'linux-server-course-in-dubai': ['linux-vs-windows-vps-uae-small-businesses', 'vps-firewall-ssh-hardening-practical-checklist'],
  'mern-stack-course-in-dubai': ['how-does-javascript-improve-websites', '2024-web-development-market'],
  'microsoft-office-advance-course': ['power-bi-vs-excel-which-to-learn-first'],
  'microsoft-project-course': ['primavera-p6-construction-scheduling-beginners-guide-dubai'],
  'node-js-course-in-dubai': ['what-problem-does-javascript-solve', 'what-are-the-components-of-web-development'],
  'photoshop-course-in-dubai': ['what-career-opportunities-does-adobe-training-offer-in-dubai', 'graphic-design-portfolio-tips-what-dubai-employers-actually-look-for'],
  'php-laravel-course-in-dubai': ['what-are-the-components-of-web-development', '2024-web-development-market'],
  'premiere-pro-course-in-dubai': ['what-career-opportunities-does-adobe-training-offer-in-dubai'],
  'qgis-course-in-dubai': ['whats-new-in-arcgis-2026-real-time-spatial-ai-and-beyond', 'using-gis-data-in-infraworks-uae-guide'],
  'quantity-estimation-course': ['costx-vs-planswift-estimation-guide-for-uae', 'quantity-surveying-in-uae-core-skills-guide'],
  'react-js-course-in-dubai': ['what-are-the-advantages-of-learning-javascript', '2024-web-development-market'],
  'revit-facade-design-training-course-in-dubai': ['revit-families-explained-beginners', 'sun-wind-analysis-architects-dubai-climate'],
  'revit-infrastructure-training-course-in-dubai': ['bim-civil-3d-skills-dubai-metro-blue-line-etihad-rail', 'corridor-modeling-mistakes-civil-engineers-rework'],
  'safe-structure-course-training-in-dubai': ['structural-design-checks-codes-standards-uae', 'which-is-better-staad-or-etabs'],
  'sketch-ui-ux-course': ['5-major-trends-in-web-design-for-2024', 'what-qulifications-need-for-web-designing'],
  'social-media-optimization-course': ['discover-top-platforms-to-effectively-master-social-media-marketing', 'what-is-the-biggest-trend-now-in-digital-marketing'],
  'vectorworks-course': ['bim-vs-cad-key-differences-every-engineer-should-know', 'real-time-rendering-explained-architects'],
  'vibe-coding-course': ['how-to-write-better-ai-prompts-business-professionals', '2024-web-development-market'],
  'vue-js-course-in-dubai': ['what-are-the-advantages-of-learning-javascript', 'how-does-javascript-improve-websites'],
  'webflow-development-course-in-dubai': ['5-major-trends-in-web-design-for-2024', 'what-qulifications-need-for-web-designing'],
  'website-development-course': ['what-are-the-components-of-web-development', 'navigating-the-world-of-web-development'],
};
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function guidesForCourse(course, all, limit = 4) {
  const matched = titleGuides(course, all, limit);
  if (matched.length) return matched;
  const picks = GUIDE_PICKS[course.slug] || [];
  return picks.map((slug) => (all || []).find((p) => p.slug === slug)).filter(Boolean).slice(0, limit);
}

function titleGuides(course, all, limit) {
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
