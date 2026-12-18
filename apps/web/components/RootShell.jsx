// The <html>/<body> document shared by both root layouts (English site and Arabic pages),
// which differ only in the document language.
import { Space_Grotesk, JetBrains_Mono } from 'next/font/google';
import Script from 'next/script';
import Header from './Header';
import Footer from './Footer';
import ArabicHeader from './ArabicHeader';
import ArabicFooter from './ArabicFooter';
import JsonLd from './JsonLd';
import WebMcpTools from './WebMcpTools';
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

export default async function RootShell({ lang = 'en', children }) {
  const biz = await getBusinessInfo();
  const fbPixelId = process.env.NEXT_PUBLIC_FB_PIXEL_ID;
  const ga4Id = process.env.NEXT_PUBLIC_GA4_ID;
  const clarityId = process.env.NEXT_PUBLIC_CLARITY_ID;
  const gtmId = process.env.NEXT_PUBLIC_GTM_ID;

  return (
    <html lang={lang} className={`${spaceGrotesk.variable} ${jetbrainsMono.variable}`}>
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

                {/* Arabic pages get an Arabic, right-to-left header and footer. */}
        {lang === 'ar' ? <ArabicHeader /> : <Header />}
        {children}
        {lang === 'ar' ? <ArabicFooter /> : <Footer />}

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

        {/* Facebook Pixel, lazy-loaded (not render-blocking) per the LCP audit finding.
            autoConfig off: the Pixel's "automatic events" inspected every tapped button and
            spent 90-180 ms on each click on a mid-range phone, which put 151 URLs over the
            200 ms INP limit in Search Console (Dec 2026). PageView here and Lead in the forms
            are sent explicitly and are unaffected. */}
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
              fbq('set', 'autoConfig', false, '${fbPixelId}');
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
