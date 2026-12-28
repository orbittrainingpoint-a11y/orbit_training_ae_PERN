'use client';

import { useEffect } from 'react';
import { isPhoneHref, isWhatsAppHref, trackPhoneClick, trackWhatsAppClick } from '../lib/tracking/analytics';
import { getCurrentCourse } from '../lib/tracking/courseContext';

export default function ContactClickTracker() {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const target = event.target as Element | null;
      const anchor = target?.closest?.('a');
      if (!anchor) return;
      const href = anchor.getAttribute('href') || '';
      if (!href) return;

      const pagePath = window.location.pathname;
      const label = anchor.getAttribute('data-track-label') || undefined;
      const courseName = anchor.getAttribute('data-course-name') || getCurrentCourse()?.name;

      if (isWhatsAppHref(href)) {
        trackWhatsAppClick({ pagePath, courseName, label });
      } else if (isPhoneHref(href)) {
        trackPhoneClick({ pagePath, courseName, label });
      }
    };

    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);

  return null;
}
