'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

/**
 * Every lead form lands here first (for the confirmation + WhatsApp fallback,
 * and so FB CAPI/analytics has one consistent conversion page to attribute to),
 * then bounces the visitor back to whichever page they submitted from — `to` is
 * already sanitized server-side to a same-site relative path before this renders.
 */
export default function ThankYouAutoRedirect({ to, seconds = 6 }) {
  const router = useRouter();
  const [remaining, setRemaining] = useState(seconds);

  useEffect(() => {
    if (!to) return undefined;
    const tick = setInterval(() => setRemaining((r) => Math.max(0, r - 1)), 1000);
    const redirect = setTimeout(() => router.push(to), seconds * 1000);
    return () => {
      clearInterval(tick);
      clearTimeout(redirect);
    };
  }, [to, seconds, router]);

  if (!to) return null;

  return (
    <p className="text-neutral text-xs mt-6">
      Taking you back to the page you were on in {remaining}s —{' '}
      <button type="button" onClick={() => router.push(to)} className="text-accent underline">
        go now
      </button>
    </p>
  );
}
