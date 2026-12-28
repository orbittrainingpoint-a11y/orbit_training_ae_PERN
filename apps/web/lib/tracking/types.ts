export type ConsentChoice = 'all' | 'essential';

export type DataLayerEvent = Record<string, unknown> & { event: string };

export type CourseTrackingContext = {
  name: string;
  slug: string;
  category?: string;
};

export type LeadTrackingInput = {
  formName: string;
  courseName?: string;
  courseId?: string | number;
  source?: string;
};

export type ContactClickInput = {
  channel: 'whatsapp' | 'phone';
  pagePath: string;
  courseName?: string;
  label?: string;
};

export type ViewContentInput = {
  contentName: string;
  contentCategory?: string;
  contentIds: string;
};

type FbqFn = ((...args: unknown[]) => void) & {
  queue?: unknown[];
  loaded?: boolean;
  version?: string;
  callMethod?: (...args: unknown[]) => void;
};

type TtqFn = {
  load: (id: string) => void;
  page: () => void;
  track: (event: string, payload?: Record<string, unknown>) => void;
};

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    fbq?: FbqFn;
    _fbq?: FbqFn;
    ttq?: TtqFn;
    TiktokAnalyticsObject?: string;
    lintrk?: ((action: string, payload?: Record<string, unknown>) => void) & { q?: unknown[] };
    _linkedin_partner_id?: string;
    _linkedin_data_partner_ids?: string[];
    snaptr?: ((...args: unknown[]) => void) & { queue?: unknown[]; handleRequest?: (...args: unknown[]) => void };
    clarity?: (...args: unknown[]) => void;
  }
}

export {};
