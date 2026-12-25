import { hasMarketingConsent } from './consent';
import { getCurrentCourse } from './courseContext';
import type {
  ContactClickInput,
  DataLayerEvent,
  LeadTrackingInput,
  ViewContentInput,
} from './types';

const LEAD_GUARD_KEY = 'orbit_lead_tracked_at';
const LEAD_GUARD_MS = 20_000;

function isBrowser() {
  return typeof window !== 'undefined';
}

function safe(fn: () => void) {
  try {
    fn();
  } catch {
    // Ad blockers and missing tags must never throw into UI handlers.
  }
}

export function pushDataLayer(payload: DataLayerEvent) {
  if (!isBrowser()) return;
  safe(() => {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(payload);
  });
}

export function gtagEvent(name: string, params: Record<string, unknown> = {}) {
  if (!isBrowser()) return;
  safe(() => {
    if (typeof window.gtag === 'function') {
      window.gtag('event', name, params);
      return;
    }
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(['event', name, params]);
  });
}

function sendFbq(event: string, params?: Record<string, unknown>) {
  if (typeof window.fbq !== 'function') return false;
  if (params) window.fbq('track', event, params);
  else window.fbq('track', event);
  return true;
}

export function fbqTrack(event: string, params?: Record<string, unknown>) {
  if (!isBrowser() || !hasMarketingConsent()) return;
  safe(() => {
    if (sendFbq(event, params)) return;
    let attempts = 0;
    const timer = window.setInterval(() => {
      attempts += 1;
      safe(() => {
        if (sendFbq(event, params) || attempts > 25) window.clearInterval(timer);
      });
    }, 200);
  });
}

function optionalPixelEvent(kind: 'contact' | 'view' | 'lead', payload: Record<string, unknown>) {
  if (!isBrowser() || !hasMarketingConsent()) return;
  safe(() => {
    if (window.ttq?.track) {
      const tiktokEvent = kind === 'lead' ? 'SubmitForm' : kind === 'view' ? 'ViewContent' : 'Contact';
      window.ttq.track(tiktokEvent, payload);
    }
  });
  safe(() => {
    if (typeof window.snaptr === 'function') {
      const snapEvent = kind === 'lead' ? 'SIGN_UP' : kind === 'view' ? 'VIEW_CONTENT' : 'START_CHECKOUT';
      window.snaptr('track', snapEvent, payload);
    }
  });
  safe(() => {
    const conversionId = kind === 'lead'
      ? process.env.NEXT_PUBLIC_LINKEDIN_LEAD_CONVERSION_ID
      : kind === 'contact'
        ? process.env.NEXT_PUBLIC_LINKEDIN_CONTACT_CONVERSION_ID
        : undefined;
    if (conversionId && typeof window.lintrk === 'function') {
      window.lintrk('track', { conversion_id: Number(conversionId) || conversionId });
    }
  });
}

function googleAdsConversion() {
  const adsId = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID;
  const label = process.env.NEXT_PUBLIC_GOOGLE_ADS_CONVERSION_LABEL;
  if (!adsId || !label || !hasMarketingConsent()) return;
  gtagEvent('conversion', { send_to: `${adsId}/${label}` });
}

function pagePath() {
  if (!isBrowser()) return '';
  return window.location.pathname || '';
}

function courseNameFromContext(explicit?: string) {
  return explicit || getCurrentCourse()?.name || undefined;
}

export function trackWhatsAppClick(input: Omit<ContactClickInput, 'channel'> & { channel?: 'whatsapp' }) {
  const payload = {
    channel: 'whatsapp',
    page_path: input.pagePath || pagePath(),
    course_name: courseNameFromContext(input.courseName),
    link_label: input.label,
  };
  pushDataLayer({ event: 'whatsapp_click', ...payload });
  gtagEvent('whatsapp_click', payload);
  fbqTrack('Contact', {
    content_name: payload.course_name || 'WhatsApp',
    content_category: 'whatsapp',
  });
  optionalPixelEvent('contact', payload);
}

export function trackPhoneClick(input: Omit<ContactClickInput, 'channel'> & { channel?: 'phone' }) {
  const payload = {
    channel: 'phone',
    page_path: input.pagePath || pagePath(),
    course_name: courseNameFromContext(input.courseName),
    link_label: input.label,
  };
  pushDataLayer({ event: 'phone_click', ...payload });
  gtagEvent('phone_click', payload);
  fbqTrack('Contact', {
    content_name: payload.course_name || 'Phone',
    content_category: 'phone',
  });
  optionalPixelEvent('contact', payload);
}

export function trackViewContent(input: ViewContentInput, options: { pixelsOnly?: boolean } = {}) {
  const payload = {
    content_name: input.contentName,
    content_category: input.contentCategory,
    content_ids: [input.contentIds],
    content_type: 'product',
  };
  if (!options.pixelsOnly) {
    pushDataLayer({
      event: 'view_item',
      content_name: input.contentName,
      content_category: input.contentCategory,
      content_ids: input.contentIds,
    });
    gtagEvent('view_item', {
      currency: 'AED',
      items: [{
        item_id: input.contentIds,
        item_name: input.contentName,
        item_category: input.contentCategory,
      }],
    });
  }
  fbqTrack('ViewContent', payload);
  optionalPixelEvent('view', payload);
}

function leadAlreadyTracked() {
  try {
    const previous = Number(window.sessionStorage.getItem(LEAD_GUARD_KEY) || 0);
    return previous > 0 && Date.now() - previous < LEAD_GUARD_MS;
  } catch {
    return false;
  }
}

function markLeadTracked() {
  try {
    window.sessionStorage.setItem(LEAD_GUARD_KEY, String(Date.now()));
  } catch {
    // Ignore.
  }
}

export function trackLead(input: LeadTrackingInput) {
  if (!isBrowser()) return;
  if (leadAlreadyTracked()) return;
  markLeadTracked();

  const payload = {
    form_name: input.formName,
    course_name: input.courseName || getCurrentCourse()?.name,
    course_id: input.courseId != null ? String(input.courseId) : undefined,
    lead_source: input.source,
    page_path: pagePath(),
  };

  pushDataLayer({ event: 'generate_lead', ...payload });
  fbqTrack('Lead', {
    content_name: payload.course_name,
    content_category: input.formName,
  });
  gtagEvent('generate_lead', payload);
  googleAdsConversion();
  optionalPixelEvent('lead', payload);
}

export function isWhatsAppHref(href: string) {
  return /(?:wa\.me\/|api\.whatsapp\.com\/|whatsapp\.com\/send|whatsapp:\/\/)/i.test(href);
}

export function isPhoneHref(href: string) {
  return href.trim().toLowerCase().startsWith('tel:');
}
