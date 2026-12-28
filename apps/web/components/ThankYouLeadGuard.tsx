'use client';

import { useEffect } from 'react';

/**
 * Lead conversions fire on successful form submit, before the redirect here.
 * This guard only records that the thank-you page was reached so a reload
 * cannot be mistaken for a second conversion by any future page-view tag.
 */
export default function ThankYouLeadGuard() {
  useEffect(() => {
    try {
      window.sessionStorage.setItem('orbit_thank_you_seen', '1');
    } catch {
      // Ignore.
    }
  }, []);
  return null;
}
