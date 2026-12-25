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
import CookieConsent from './CookieConsent';
import ContactClickTracker from './ContactClickTracker';
import MarketingPixels from './MarketingPixels';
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
  const ga4Id = process.env.NEXT_PUBLIC_GA4_ID;
  const gtmId = process.env.NEXT_PUBLIC_GTM_ID;
  const googleAdsId = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID;
  const gtagLoaderId = ga4Id || googleAdsId;

  return (
    <html lang={lang} className={`${spaceGrotesk.variable} ${jetbrainsMono.variable}`}>
      {/* Next hoists <link>/<meta> rendered anywhere in the tree into <head>. Preconnecting
          cuts the DNS+TLS handshake off the critical path for the first course/blog card
          image (served from the API's own origin) and for the analytics scripts below,
          which otherwise only start connecting once their <script> tag itself loads. */}
      {/* api.* and google-analytics.com preconnects removed: Lighthouse reported both unused
          (images go through same-origin /_next/image; GA beacons go to analytics.google.com). */}
      {(gtmId || gtagLoaderId) && <link rel="preconnect" href="https://www.googletagmanager.com" />}
      {/* Agentic Resource Discovery manifest for AI agents (see lib/ardManifest.js). */}
      <link rel="ard" type="application/json" href="/.well-known/ard.json" />
      <body className="font-sans">
        {/* Consent Mode v2 defaults must run before GTM/GA4. Returning visitors who already
            chose "Accept all" start in the granted state so the first hit is not lost. */}
        <script
          id="consent-default"
          dangerouslySetInnerHTML={{
            __html: `window.dataLayer=window.dataLayer||[];
            window.gtag=window.gtag||function(){window.dataLayer.push(arguments);};
            (function(){
              var granted=false;
              try{
                var stored=localStorage.getItem('orbit_consent');
                granted=stored==='all';
                if(stored==='all'||stored==='essential') document.documentElement.setAttribute('data-consent', stored);
              }catch(e){}
              window.gtag('consent','default',{
                ad_storage:granted?'granted':'denied',
                ad_user_data:granted?'granted':'denied',
                ad_personalization:granted?'granted':'denied',
                analytics_storage:granted?'granted':'denied',
                functionality_storage:'granted',
                security_storage:'granted',
                wait_for_update:500
              });
            })();`,
          }}
        />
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

        <ContactClickTracker />
        <MarketingPixels />
        <CookieConsent lang={lang === 'ar' ? 'ar' : 'en'} />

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
            (The GTM container does not include this GA4 ID; verified 2026-12-11.)
            Google Ads (AW-...) is optional and shares this same gtag.js load when configured. */}
        {gtagLoaderId && (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${gtagLoaderId}`} strategy="lazyOnload" />
            <Script id="ga4-init" strategy="lazyOnload">
              {`window.dataLayer = window.dataLayer || [];
                window.gtag = window.gtag || function(){dataLayer.push(arguments);};
                gtag('js', new Date());
                ${ga4Id ? `gtag('config', '${ga4Id}');` : ''}
                ${googleAdsId ? `gtag('config', '${googleAdsId}');` : ''}`}
            </Script>
          </>
        )}

        {/* Meta Pixel, Clarity, and optional TikTok / LinkedIn / Snapchat tags load from
            MarketingPixels only after "Accept all", so they stay off the critical path and
            respect the consent choice. Pixel autoConfig stays off (INP audit, Dec 2026). */}
      </body>
    </html>
  );
}
