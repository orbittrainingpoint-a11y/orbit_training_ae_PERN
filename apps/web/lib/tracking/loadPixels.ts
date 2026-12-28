import { hasAnalyticsConsent, hasMarketingConsent } from './consent';

function injectInline(id: string, code: string) {
  if (document.getElementById(id)) return;
  const script = document.createElement('script');
  script.id = id;
  script.text = code;
  document.head.appendChild(script);
}

function safeId(value: string | undefined) {
  return value && /^[A-Za-z0-9_-]+$/.test(value) ? value : '';
}

export function loadMarketingPixels() {
  if (typeof window === 'undefined') return;

  const fbPixelId = safeId(process.env.NEXT_PUBLIC_FB_PIXEL_ID);
  if (fbPixelId && hasMarketingConsent() && typeof window.fbq !== 'function') {
    injectInline('fb-pixel', `!function(f,b,e,v,n,t,s)
      {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
      n.callMethod.apply(n,arguments):n.queue.push(arguments)};
      if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
      n.queue=[];t=b.createElement(e);t.async=!0;
      t.src=v;s=b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t,s)}(window, document,'script',
      'https://connect.facebook.net/en_US/fbevents.js');
      fbq('consent', 'grant');
      fbq('set', 'autoConfig', false, '${fbPixelId}');
      fbq('init', '${fbPixelId}');
      fbq('track', 'PageView');`);
  } else if (fbPixelId && hasMarketingConsent() && typeof window.fbq === 'function') {
    try { window.fbq('consent', 'grant'); } catch { /* blocked */ }
  }

  const clarityId = safeId(process.env.NEXT_PUBLIC_CLARITY_ID);
  if (clarityId && hasAnalyticsConsent() && typeof window.clarity !== 'function') {
    injectInline('ms-clarity', `(function(c,l,a,r,i,t,y){
      c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
      t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
      y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
    })(window, document, "clarity", "script", "${clarityId}");`);
  }

  const tiktokId = safeId(process.env.NEXT_PUBLIC_TIKTOK_PIXEL_ID);
  if (tiktokId && hasMarketingConsent() && !window.ttq) {
    injectInline('tiktok-pixel', `!function (w, d, t) {
      w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];
      ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie"];
      ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};
      for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);
      ttq.instance=function(t){for(var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e};
      ttq.load=function(e,n){var i="https://analytics.tiktok.com/i18n/pixel/events.js";
      ttq._i=ttq._i||{};ttq._i[e]=[];ttq._i[e]._u=i;ttq._t=ttq._t||{};ttq._t[e]=+new Date;
      ttq._o=ttq._o||{};ttq._o[e]=n||{};var o=d.createElement("script");
      o.type="text/javascript";o.async=!0;o.src=i+"?sdkid="+e+"&lib="+t;
      var a=d.getElementsByTagName("script")[0];a.parentNode.insertBefore(o,a)};
      ttq.load('${tiktokId}');ttq.page();
    }(window, document, 'ttq');`);
  }

  const linkedinId = safeId(process.env.NEXT_PUBLIC_LINKEDIN_PARTNER_ID);
  if (linkedinId && hasMarketingConsent() && typeof window.lintrk !== 'function') {
    injectInline('linkedin-insight', `_linkedin_partner_id = "${linkedinId}";
      window._linkedin_data_partner_ids = window._linkedin_data_partner_ids || [];
      window._linkedin_data_partner_ids.push(_linkedin_partner_id);
      (function(l) {
        if (!l){window.lintrk = function(a,b){window.lintrk.q.push([a,b])}; window.lintrk.q=[]}
        var s = document.getElementsByTagName("script")[0];
        var b = document.createElement("script");
        b.type = "text/javascript"; b.async = true;
        b.src = "https://snap.licdn.com/li.lms-analytics/insight.min.js";
        s.parentNode.insertBefore(b, s);
      })(window.lintrk);`);
  }

  const snapId = safeId(process.env.NEXT_PUBLIC_SNAPCHAT_PIXEL_ID);
  if (snapId && hasMarketingConsent() && typeof window.snaptr !== 'function') {
    injectInline('snapchat-pixel', `(function(e,t,n){if(e.snaptr)return;var a=e.snaptr=function(){
      a.handleRequest?a.handleRequest.apply(a,arguments):a.queue.push(arguments)};
      a.queue=[];var s='script';var r=t.createElement(s);r.async=!0;
      r.src=n;var u=t.getElementsByTagName(s)[0];
      u.parentNode.insertBefore(r,u);})(window,document,'https://sc-static.net/scevent.min.js');
      snaptr('init', '${snapId}');
      snaptr('track', 'PAGE_VIEW');`);
  }

}
