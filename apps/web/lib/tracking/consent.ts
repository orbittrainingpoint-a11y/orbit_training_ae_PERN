import type { ConsentChoice } from './types';

export type { ConsentChoice };

export const CONSENT_STORAGE_KEY = 'orbit_consent';
export const CONSENT_EVENT = 'orbit:consent';

const GRANTED = {
  ad_storage: 'granted',
  ad_user_data: 'granted',
  ad_personalization: 'granted',
  analytics_storage: 'granted',
} as const;

const DENIED = {
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
  analytics_storage: 'denied',
} as const;

function canUseDom() {
  return typeof window !== 'undefined';
}

export function readConsent(): ConsentChoice | null {
  if (!canUseDom()) return null;
  try {
    const value = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (value === 'all' || value === 'essential') return value;
  } catch {
    // Private mode / blocked storage: treat as undecided.
  }
  return null;
}

export function hasMarketingConsent() {
  return readConsent() === 'all';
}

export function hasAnalyticsConsent() {
  return readConsent() === 'all';
}

function gtagSafe(...args: unknown[]) {
  try {
    if (typeof window.gtag === 'function') {
      window.gtag(...args);
      return;
    }
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(args);
  } catch {
    // Consent updates must never break the page.
  }
}

export function applyConsentMode(choice: ConsentChoice | null) {
  if (!canUseDom()) return;
  const granted = choice === 'all';
  gtagSafe('consent', 'update', granted ? GRANTED : DENIED);
  try {
    if (typeof window.fbq === 'function') {
      window.fbq('consent', granted ? 'grant' : 'revoke');
    }
  } catch {
    // Pixel may be blocked.
  }
}

export function persistConsent(choice: ConsentChoice) {
  if (!canUseDom()) return;
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, choice);
  } catch {
    // Ignore storage failures; in-memory update still applies for this page.
  }
  try {
    const maxAge = 60 * 60 * 24 * 180;
    document.cookie = `${CONSENT_STORAGE_KEY}=${choice};path=/;max-age=${maxAge};SameSite=Lax`;
  } catch {
    // Cookie write is best-effort.
  }
  applyConsentMode(choice);
  try {
    window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: choice }));
  } catch {
    // Ignore.
  }
}

export function subscribeConsent(listener: (choice: ConsentChoice | null) => void) {
  if (!canUseDom()) return () => {};
  const handler = (event: Event) => {
    const detail = (event as CustomEvent<ConsentChoice>).detail;
    listener(detail === 'all' || detail === 'essential' ? detail : readConsent());
  };
  window.addEventListener(CONSENT_EVENT, handler);
  return () => window.removeEventListener(CONSENT_EVENT, handler);
}
