const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4010';

/**
 * Fire-and-forget click tracking (WhatsApp, call, enroll/demo-intent, job
 * apply). Never throws and never awaits the response — a slow or failing
 * tracker must not delay the actual click/navigation it's attached to.
 */
export function trackEvent(type, meta = {}) {
  if (typeof window === 'undefined') return;
  try {
    const params = new URLSearchParams(window.location.search);
    const payload = {
      type,
      label: meta.label,
      path: window.location.pathname,
      courseId: meta.courseId,
      utmSource: params.get('utm_source') || undefined,
      utmMedium: params.get('utm_medium') || undefined,
      utmCampaign: params.get('utm_campaign') || undefined,
      referrer: document.referrer || undefined,
    };
    fetch(`${API_URL}/api/events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Tracking must never break the click it's attached to.
  }
}
