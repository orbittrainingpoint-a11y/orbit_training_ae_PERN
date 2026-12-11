import { Space_Grotesk, JetBrains_Mono } from 'next/font/google';
import Script from 'next/script';
import './globals.css';
import Header from '../components/Header';
import Footer from '../components/Footer';
import JsonLd from '../components/JsonLd';
import WebMcpTools from '../components/WebMcpTools';
import { buildJsonLd, educationalOrganizationSchema, websiteSchema } from '../lib/seo';
import { getBusinessInfo } from '../lib/business';

// CAD-blueprint design system: Space Grotesk for headings/body (a geometric, slightly
// technical-feeling sans), JetBrains Mono for section labels, spec readouts and data tables —
// both self-hosted at build time by next/font/google (no runtime request to Google's CDN).
const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-heading',
  display: 'swap',
});
const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
  display: 'swap',
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3010';

// viewport-fit=cover exposes env(safe-area-inset-*) so the mobile sticky bar can pad
// itself clear of the phone's gesture bar / home indicator instead of sitting under it.
export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export const metadata = {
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

export default async function RootLayout({ children }) {
  const biz = await getBusinessInfo();
  const fbPixelId = process.env.NEXT_PUBLIC_FB_PIXEL_ID;
  const ga4Id = process.env.NEXT_PUBLIC_GA4_ID;
  const clarityId = process.env.NEXT_PUBLIC_CLARITY_ID;
  const gtmId = process.env.NEXT_PUBLIC_GTM_ID;

  return (
    <html lang="en" className={`${spaceGrotesk.variable} ${jetbrainsMono.variable}`}>
      {/* Next hoists <link>/<meta> rendered anywhere in the tree into <head>. Preconnecting
          cuts the DNS+TLS handshake off the critical path for the first course/blog card
          image (served from the API's own origin) and for the analytics scripts below,
          which otherwise only start connecting once their <script> tag itself loads. */}
      {/* api.* and google-analytics.com preconnects removed: Lighthouse reported both unused
          (images go through same-origin /_next/image; GA beacons go to analytics.google.com). */}
      {gtmId && <link rel="preconnect" href="https://www.googletagmanager.com" />}
      {/* Agentic Resource Discovery manifest for AI agents (see lib/ardManifest.js). */}
      <link rel="ard" type="application/json" href="/.well-known/ard.json" />
      <body className="font-sans">
        {/* Google Tag Manager noscript fallback — must be the first thing in <body>. */}
        {gtmId && (
          <noscript>
            <iframe
              src={`https://www.googletagmanager.com/ns.html?id=${gtmId}`}
              height="0"
              width="0"
              style={{ display: 'none', visibility: 'hidden' }}
              title="gtm"
            />
          </noscript>
        )}

        <JsonLd data={buildJsonLd([educationalOrganizationSchema(undefined, biz), websiteSchema()])} />
        <WebMcpTools />

        <Header />
        {children}
        <Footer />

        {/* Google Tag Manager — runs alongside the direct GA4 tag below (GTM carries other
            marketing tags; GA4 itself is not inside this container). */}
        {gtmId && (
          // lazyOnload: GTM/GA4 were ~600 ms of main-thread work during load, delaying the LCP
          // hero render. They now load after the page's own content (still on every page view).
          <Script id="gtm" strategy="lazyOnload">
            {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});
              var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';
              j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;
              f.parentNode.insertBefore(j,f);
            })(window,document,'script','dataLayer','${gtmId}');`}
          </Script>
        )}

        {/* Single GA4 load — the old site's duplicate gtag.js tags were a documented LCP cause.
            (The GTM container does not include this GA4 ID; verified 2026-12-11.) */}
        {ga4Id && (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${ga4Id}`} strategy="lazyOnload" />
            <Script id="ga4-init" strategy="lazyOnload">
              {`window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '${ga4Id}');`}
            </Script>
          </>
        )}

        {/* Facebook Pixel, lazy-loaded (not render-blocking) per the LCP audit finding. */}
        {fbPixelId && (
          <Script id="fb-pixel" strategy="lazyOnload">
            {`!function(f,b,e,v,n,t,s)
              {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
              n.callMethod.apply(n,arguments):n.queue.push(arguments)};
              if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
              n.queue=[];t=b.createElement(e);t.async=!0;
              t.src=v;s=b.getElementsByTagName(e)[0];
              s.parentNode.insertBefore(t,s)}(window, document,'script',
              'https://connect.facebook.net/en_US/fbevents.js');
              fbq('init', '${fbPixelId}');
              fbq('track', 'PageView');`}
          </Script>
        )}

        {/* Microsoft Clarity: heatmaps, click/scroll maps, and session recordings —
            lazy-loaded since it's purely diagnostic, not needed for first paint. */}
        {clarityId && (
          <Script id="ms-clarity" strategy="lazyOnload">
            {`(function(c,l,a,r,i,t,y){
                c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
                t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
                y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
              })(window, document, "clarity", "script", "${clarityId}");`}
          </Script>
        )}
      </body>
    </html>
  );
}
