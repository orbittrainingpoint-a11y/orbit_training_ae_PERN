'use client';

import { useEffect } from 'react';
import { readConsent, subscribeConsent } from '../lib/tracking/consent';
import { loadMarketingPixels } from '../lib/tracking/loadPixels';

export default function MarketingPixels() {
  useEffect(() => {
    if (readConsent() === 'all') loadMarketingPixels();
    return subscribeConsent((choice) => {
      if (choice === 'all') loadMarketingPixels();
    });
  }, []);

  return null;
}
