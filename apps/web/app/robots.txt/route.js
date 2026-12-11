const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3010';

// Converted from the robots.js metadata-file convention to a raw route handler
// because Next.js's typed MetadataRoute.Robots shape has no field for a custom
// directive like Content-Signal (Cloudflare's 2025 proposal for robots.txt to
// separately declare search indexing, live AI-answer use, and AI-training use) —
// everything else here preserves the previous rules verbatim.
export const revalidate = 3600;

export async function GET() {
  const body = `User-Agent: *
Content-Signal: search=yes, ai-input=yes, ai-train=no
Allow: /
Crawl-delay: 1

User-Agent: GPTBot
Allow: /

User-Agent: Google-Extended
Allow: /

User-Agent: ClaudeBot
Allow: /

User-Agent: PerplexityBot
Allow: /

User-Agent: anthropic-ai
Allow: /

User-Agent: CCBot
Allow: /

Sitemap: ${SITE_URL}/sitemap.xml
Sitemap: ${SITE_URL}/sitemap-courses.xml
Sitemap: ${SITE_URL}/sitemap-courses-ar.xml
Sitemap: ${SITE_URL}/sitemap-pages.xml
Sitemap: ${SITE_URL}/sitemap-posts.xml

# Agentic Resource Discovery manifest (ARD) for AI agents
Agentmap: ${SITE_URL}/.well-known/ard.json
`;

  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
