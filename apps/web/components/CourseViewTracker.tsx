'use client';

import { useEffect } from 'react';
import { trackViewContent } from '../lib/tracking/analytics';
import { subscribeConsent } from '../lib/tracking/consent';
import { setCurrentCourse } from '../lib/tracking/courseContext';

const fired = new Map<string, number>();
const DEDUPE_MS = 2500;

export default function CourseViewTracker({
  contentName,
  contentCategory,
  contentIds,
}: {
  contentName: string;
  contentCategory?: string;
  contentIds: string;
}) {
  useEffect(() => {
    setCurrentCourse({ name: contentName, slug: contentIds, category: contentCategory });

    const fire = (pixelsOnly = false) => {
      const key = `${window.location.pathname}::${contentIds}`;
      if (!pixelsOnly) {
        const previous = fired.get(key) || 0;
        if (Date.now() - previous < DEDUPE_MS) return;
        fired.set(key, Date.now());
      }
      trackViewContent({ contentName, contentCategory, contentIds }, { pixelsOnly });
    };

    fire();
    const unsubscribe = subscribeConsent((choice) => {
      if (choice === 'all') fire(true);
    });

    return () => {
      unsubscribe();
      setCurrentCourse(null);
    };
  }, [contentName, contentCategory, contentIds]);

  return null;
}
