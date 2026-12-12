// Sitewide metadata shared by both root layouts: app/(site)/layout.jsx (English) and
// app/ar/layout.jsx (Arabic).
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3010';

// viewport-fit=cover exposes env(safe-area-inset-*) so the mobile sticky bar can pad
// itself clear of the phone's gesture bar / home indicator instead of sitting under it.
export const rootViewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export const rootMetadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Orbit Training Center | Professional Training Courses in Dubai',
    template: '%s | Orbit Training Center',
  },
  description: 'Hands-on, project-based professional training in Dubai, UAE — free demo sessions, job assistance, in-person and online.',
  alternates: { canonical: '/' },
  // Sitewide Open Graph / Twitter Card defaults. `title`/`description` are deliberately
  // left out here so Next.js auto-fills them per-page from that page's own `title`/
  // `description` metadata — only the shared, rarely-changing fields live here. A page
  // (course/blog detail) that has its own social image sets `openGraph.images` itself,
  // which overrides this default per Next.js's field-level metadata merge.
  openGraph: {
    type: 'website',
    siteName: 'Orbit Training Center',
    locale: 'en_US',
    url: SITE_URL,
    images: [{ url: '/home/hero.webp', width: 886, height: 796, alt: 'Orbit Training Center — Professional Training Courses in Dubai' }],
  },
  twitter: {
    card: 'summary_large_image',
    images: ['/home/hero.webp'],
  },
  icons: {
    icon: [
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  robots: { 'max-image-preview': 'large' },
  other: { 'msapplication-TileImage': '/icon-270.png' },
  // Site-ownership verification for Google Search Console / Bing Webmaster Tools.
  // Each renders only if its env var is set, so this is a no-op until real values exist.
  verification: {
    google: process.env.NEXT_PUBLIC_GSC_VERIFICATION || undefined,
    other: process.env.NEXT_PUBLIC_BING_VERIFICATION
      ? { 'msvalidate.01': process.env.NEXT_PUBLIC_BING_VERIFICATION }
      : undefined,
  },
};
