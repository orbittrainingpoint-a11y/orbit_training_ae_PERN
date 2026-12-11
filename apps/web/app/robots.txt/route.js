const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3010';

// Raw route handler (not the robots.js metadata convention) because Next's typed
// MetadataRoute.Robots has no field for custom lines like Content-Signal or Agentmap.
export const revalidate = 3600;

/**
 * Policy: every public page is open to every search engine, AI assistant and social/link-
 * preview platform. Only private utility endpoints and crawl-waste URLs are excluded.
 *
 * A crawler obeys ONLY the most specific group naming it and ignores `*` (RFC 9309), so
 * the same rules are written into every group. Bots are named explicitly so each platform
 * (and AEO/GEO audits) sees an unambiguous allow; everything unnamed falls under `*`.
 *
 * Deliberately absent:
 *  - Crawl-delay: Google ignores it (and flags it in Search Console); Bing obeys it, which
 *    only throttled indexing of our ~650 pages.
 *  - Blocking /_next/: Google must fetch JS/CSS/images to render pages.
 *  - Blocking /thank-you or other noindex pages: they carry <meta name="robots" noindex>,
 *    which crawlers can only see if they're allowed to fetch the page.
 */
const GROUPS = [
  {
    label: 'Search engines',
    agents: [
      'Googlebot', 'Googlebot-Image', 'Googlebot-News', 'Googlebot-Video', 'Storebot-Google',
      'Google-InspectionTool', 'GoogleOther', 'GoogleOther-Image', 'GoogleOther-Video',
      'AdsBot-Google', 'AdsBot-Google-Mobile', 'Mediapartners-Google',
      'Bingbot', 'BingPreview', 'MicrosoftPreview', 'msnbot', 'AdIdxBot',
      'Slurp', 'DuckDuckBot', 'Applebot', 'YandexBot', 'YandexImages', 'Baiduspider',
      'PetalBot', 'SeznamBot', 'Qwantbot', 'Yeti',
    ],
  },
  {
    label: 'AI assistants, answer engines and AI search (GEO/AEO)',
    agents: [
      'Google-Extended', 'Google-CloudVertexBot', 'Google-NotebookLM',
      'GPTBot', 'OAI-SearchBot', 'ChatGPT-User',
      'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'anthropic-ai',
      'PerplexityBot', 'Perplexity-User',
      'Applebot-Extended', 'Amazonbot', 'DuckAssistBot',
      'Meta-ExternalAgent', 'Meta-ExternalFetcher', 'FacebookBot',
      'MistralAI-User', 'cohere-ai', 'cohere-training-data-crawler', 'YouBot',
      'CCBot', 'Bytespider', 'Diffbot',
    ],
  },
  {
    label: 'Social platforms and link previews (SMO)',
    agents: [
      'facebookexternalhit', 'Facebot', 'Twitterbot', 'LinkedInBot', 'Pinterestbot',
      'WhatsApp', 'TelegramBot', 'Slackbot', 'Slackbot-LinkExpanding', 'Discordbot',
      'redditbot', 'Snapchat', 'SkypeUriPreview', 'Embedly', 'Iframely',
    ],
  },
  { label: 'Everyone else (SEO tools, other crawlers)', agents: ['*'] },
];

const RULES = [
  // Search: indexing yes; ai-input: may be used to answer/ground AI responses; ai-train: may
  // be used for model training. All yes = maximum AI visibility (Cloudflare Content Signals).
  'Content-Signal: search=yes, ai-input=yes, ai-train=yes',
  'Allow: /',
  // Private utility endpoint (cache revalidation webhook). /api/mcp stays open for agents.
  'Disallow: /api/revalidate',
  // Internal site-search results: infinite URL space, already noindex.
  'Disallow: /search?',
  // Next.js React Server Component payloads (?_rsc=…): not pages, pure crawl waste.
  'Disallow: /*?_rsc=',
  'Disallow: /*&_rsc=',
];

const SITEMAPS = [
  'sitemap.xml',
  'sitemap-courses.xml',
  'sitemap-courses-ar.xml',
  'sitemap-pages.xml',
  'sitemap-posts.xml',
];

export async function GET() {
  const groups = GROUPS.map(({ label, agents }) => [
    `# ${label}`,
    ...agents.map((a) => `User-agent: ${a}`),
    ...RULES,
  ].join('\n')).join('\n\n');

  const body = `# robots.txt for ${SITE_URL}
# Orbit Training Center: KHDA-approved training institute in Dubai, UAE.
# All public pages are open to search engines, AI assistants and social platforms.
# AI-readable summaries: ${SITE_URL}/llms.txt and ${SITE_URL}/llms-full.txt

${groups}

${SITEMAPS.map((s) => `Sitemap: ${SITE_URL}/${s}`).join('\n')}

# Agentic Resource Discovery manifest (ARD) for AI agents
Agentmap: ${SITE_URL}/.well-known/ard.json
`;

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
