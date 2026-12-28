'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { persistConsent, readConsent, type ConsentChoice } from '../lib/tracking/consent';
import { loadMarketingPixels } from '../lib/tracking/loadPixels';

const COPY = {
  en: {
    title: 'Cookies',
    body: 'We use cookies for analytics and ads measurement. Essential cookies keep the site working.',
    accept: 'Accept all',
    essential: 'Essential only',
    privacy: 'Privacy Policy',
  },
  ar: {
    title: 'ملفات تعريف الارتباط',
    body: 'نستخدم ملفات تعريف الارتباط للتحليلات وقياس الإعلانات. الملفات الأساسية لازمة لعمل الموقع.',
    accept: 'قبول الكل',
    essential: 'الأساسية فقط',
    privacy: 'سياسة الخصوصية',
  },
} as const;

export default function CookieConsent({ lang = 'en' }: { lang?: 'en' | 'ar' }) {
  const [visible, setVisible] = useState(true);
  const t = COPY[lang] || COPY.en;

  useEffect(() => {
    const stored = readConsent();
    if (stored === 'all') loadMarketingPixels();
    if (stored) setVisible(false);
  }, []);

  function choose(choice: ConsentChoice) {
    persistConsent(choice);
    if (choice === 'all') loadMarketingPixels();
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label={t.title}
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      className="cookie-consent fixed inset-x-0 z-[45] px-3 pb-3 lg:px-6 lg:pb-6 bottom-[calc(74px+env(safe-area-inset-bottom))] lg:bottom-0 pointer-events-none"
    >
      <div className="pointer-events-auto mx-auto max-w-3xl surface-card shadow-card border border-secondary/40 px-4 py-3 sm:px-5 sm:py-4">
        <p className="text-sm text-neutral leading-relaxed">
          <span className="text-foreground font-medium me-2">{t.title}.</span>
          {t.body}{' '}
          <Link href="/privacy-policy" className="text-accent underline hover:no-underline">
            {t.privacy}
          </Link>
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => choose('all')} className="btn-solid text-sm px-4 py-2">
            {t.accept}
          </button>
          <button type="button" onClick={() => choose('essential')} className="btn-accent text-sm px-4 py-2">
            {t.essential}
          </button>
        </div>
      </div>
    </div>
  );
}
