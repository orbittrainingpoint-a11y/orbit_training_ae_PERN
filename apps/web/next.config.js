/** @type {import('next').NextConfig} */
const nextConfig = {
  // Build folder: the server deploy alternates between `.next` and `.next-b`, building into the
  // one the running server is not using and then restarting onto it. Building into the live
  // folder raced with the running server's page cache (ENOTEMPTY build errors, and old-build
  // pages left in the new build's cache). Unset (local dev, first deploy) = the default `.next`.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  // Inline the (small, ~9 KB) CSS into the HTML instead of a render-blocking <link> request —
  // removes the HTML -> CSS critical chain that delayed FCP/LCP on mobile.
  experimental: { inlineCss: true, globalNotFound: true },
  // Always render <title>/meta in <head> (blocking metadata) for every user agent. With the default
  // streaming metadata, crawlers outside Next's built-in bot list (AI crawlers, SEO tools) receive
  // the <title> inside <body> on uncached renders and report the page as having no title.
  htmlLimitedBots: /.*/,
  images: {
    // AVIF first: typically 30-50% smaller than WebP at equivalent visual quality, which
    // directly reduces LCP for image-led pages (course/blog cards, hero images) — Next
    // tries each format in order and falls back per the browser's own Accept header.
    formats: ['image/avif', 'image/webp'],
    // Next.js 16 added SSRF protection that blocks optimizing any image whose host resolves to
    // a private IP (localhost -> 127.0.0.1 counts) regardless of remotePatterns — this was the
    // actual cause of every uploaded image silently failing as a 0x0 broken image. Safe here
    // since the "remote" host is our own API on the same private network, per Next's own
    // guidance for this flag.
    dangerouslyAllowLocalIP: true,
    remotePatterns: [
      // Without `port`, this pattern only matches a default-port URL — every uploaded image
      // actually lives at http://localhost:4010/uploads/..., so every one of them was being
      // rejected by the image optimizer ("url parameter is not allowed") and silently rendering
      // as a 0x0 broken image indistinguishable from a dark photo against the dark theme.
      { protocol: 'http', hostname: 'localhost', port: '4010', pathname: '/uploads/**' },
      { protocol: 'https', hostname: '**' },
    ],
  },
  // Advertise the ARD manifest in an HTTP Link header too (checked by Lighthouse alongside
  // <link rel="ard"> and the robots.txt Agentmap line).
  // No "X-Powered-By: Next.js" header (security audit: don't advertise the stack).
  poweredByHeader: false,
  async headers() {
    return [
      // Security headers on every page. The CSP is deliberately narrow: it blocks <base> hijacking,
      // plugins and framing by other sites, but does not restrict scripts. A script allowlist would
      // need per-request nonces (which turns off the static page cache) and would have to track
      // every GTM/Facebook/Clarity domain, so a mistake there would silently break tracking.
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()' },
          { key: 'Content-Security-Policy', value: "base-uri 'self'; object-src 'none'; frame-ancestors 'self'" },
        ],
      },
      {
        source: '/',
        headers: [{ key: 'Link', value: '</.well-known/ard.json>; rel="ard"; type="application/json"' }],
      },
    ];
  },
  async redirects() {
    // WordPress served the "computerandai" post type at /computer_and_ai/<slug> and 301'd the
    // post-type slug there; keep doing so.
    const staticRules = [
      { source: '/computerandai/:slug', destination: '/computer_and_ai/:slug', permanent: true },
    ];
    try {
      const res = await fetch(`${process.env.API_URL}/api/redirects`);
      if (!res.ok) return staticRules;
      const redirects = await res.json();
      return [...staticRules, ...redirects.map((r) => ({
        source: r.fromPath,
        destination: r.toPath,
        permanent: r.statusCode === 301,
      }))];
    } catch {
      // The API isn't reachable at build time in some environments — fail open with no redirects
      // rather than failing the whole build.
      return staticRules;
    }
  },
};

module.exports = nextConfig;
