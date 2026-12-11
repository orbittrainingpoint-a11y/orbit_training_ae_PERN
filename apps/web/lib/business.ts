const API_URL = process.env.API_URL || 'http://localhost:4010';

export interface BusinessInfo {
  phone: string;
  phoneDisplay: string;
  whatsapp: string;
  landline: string;
  landlineDisplay: string;
  email: string;
  street: string;
  locality: string;
  region: string;
  postalCode: string;
  country: string;
  latitude: number | null;
  longitude: number | null;
  opens: string;
  closes: string;
  social: { facebook: string; instagram: string; linkedin: string; youtube: string; tiktok: string; x: string };
}

type RawSettings = Record<string, string | undefined>;

// Mirrors BUSINESS_DEFAULTS in apps/api/src/routes/settings.js; used when the API is unreachable.
const RAW_DEFAULTS: RawSettings = {
  biz_phone: '+971582274991',
  biz_phone_display: '+971 58 227 4991',
  biz_whatsapp: '971582274991',
  biz_landline: '+97148857590',
  biz_landline_display: '+971 4 885 7590',
  biz_email: 'training@orbittraining.ae',
  biz_street: '211, Pinnacle Building, Sheikh Zayed Road',
  biz_locality: 'Al Barsha 1',
  biz_region: 'Dubai',
  biz_postal_code: '450011',
  biz_country: 'AE',
  biz_latitude: '25.0995',
  biz_longitude: '55.178',
  biz_opens: '09:30',
  biz_closes: '21:00',
  social_facebook: 'https://www.facebook.com/maxorbittraining',
  social_instagram: 'https://www.instagram.com/maxorbittraining',
  social_linkedin: 'https://ae.linkedin.com/company/orbit-training-institute',
  social_youtube: '',
  social_tiktok: '',
  social_x: '',
};

function toNumber(v?: string): number | null {
  const n = Number.parseFloat(v ?? '');
  return Number.isFinite(n) ? n : null;
}

function normalize(raw: RawSettings): BusinessInfo {
  const r = { ...RAW_DEFAULTS, ...raw };
  return {
    phone: r.biz_phone || '',
    phoneDisplay: r.biz_phone_display || r.biz_phone || '',
    whatsapp: (r.biz_whatsapp || '').replace(/\D/g, ''),
    landline: r.biz_landline || '',
    landlineDisplay: r.biz_landline_display || r.biz_landline || '',
    email: r.biz_email || '',
    street: r.biz_street || '',
    locality: r.biz_locality || '',
    region: r.biz_region || '',
    postalCode: r.biz_postal_code || '',
    country: r.biz_country || '',
    latitude: toNumber(r.biz_latitude),
    longitude: toNumber(r.biz_longitude),
    opens: r.biz_opens || '',
    closes: r.biz_closes || '',
    social: {
      facebook: r.social_facebook || '',
      instagram: r.social_instagram || '',
      linkedin: r.social_linkedin || '',
      youtube: r.social_youtube || '',
      tiktok: r.social_tiktok || '',
      x: r.social_x || '',
    },
  };
}

export const DEFAULT_BUSINESS: BusinessInfo = normalize({});

export async function getBusinessInfo(): Promise<BusinessInfo> {
  try {
    const res = await fetch(`${API_URL}/api/settings/public`, { next: { tags: ['settings'], revalidate: 3600 } });
    if (!res.ok) return DEFAULT_BUSINESS;
    return normalize(await res.json());
  } catch {
    return DEFAULT_BUSINESS;
  }
}

export const whatsappHref = (biz: BusinessInfo) => `https://wa.me/${biz.whatsapp}`;

export function socialLinks(biz: BusinessInfo): Array<{ label: string; url: string }> {
  const s = biz.social;
  return [
    { label: 'Facebook', url: s.facebook },
    { label: 'Instagram', url: s.instagram },
    { label: 'LinkedIn', url: s.linkedin },
    { label: 'YouTube', url: s.youtube },
    { label: 'TikTok', url: s.tiktok },
    { label: 'X', url: s.x },
  ].filter((l) => l.url);
}

export function fullAddress(biz: BusinessInfo): string {
  return [biz.street, biz.locality, biz.region, biz.country === 'AE' ? 'UAE' : biz.country].filter(Boolean).join(', ');
}
