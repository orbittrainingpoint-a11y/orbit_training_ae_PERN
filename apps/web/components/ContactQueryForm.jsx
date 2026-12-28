'use client';

import { useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { submitLead } from '../lib/api';
import { trackLead } from '../lib/tracking/analytics';

function detectReferrerType() {
  if (typeof document === 'undefined') return undefined;
  const ref = document.referrer || '';
  if (/chat\.openai\.com|chatgpt\.com/.test(ref)) return 'chatgpt';
  if (/perplexity\.ai/.test(ref)) return 'perplexity';
  if (/gemini\.google\.com/.test(ref)) return 'gemini';
  if (/bing\.com\/chat|copilot\.microsoft\.com/.test(ref)) return 'copilot';
  return undefined;
}

const FIELD_CLASS = 'w-full bg-white/[0.03] border border-secondary/40 rounded-button px-4 py-2.5 outline-none focus:border-accent transition-colors';

/**
 * The real, distinct "general query" form from the Contact Us page (Name / Mobile
 * No / Email / Query) — separate from the Book Free Demo form's Name / Phone /
 * Course Name / Date fields, matching the real WordPress page's own form, which
 * uses a message/textarea field instead of a course name or demo date.
 */
export default function ContactQueryForm() {
  const router = useRouter();
  const pathname = usePathname();
  const [form, setForm] = useState({ name: '', phone: '', email: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const params = new URLSearchParams(window.location.search);
      await submitLead({
        ...form,
        source: 'contact-query',
        utmSource: params.get('utm_source') || undefined,
        utmMedium: params.get('utm_medium') || undefined,
        utmCampaign: params.get('utm_campaign') || undefined,
        referrerType: detectReferrerType(),
      });

      trackLead({ formName: 'contact_query', source: 'contact-query' });
      router.push(`/thank-you?from=${encodeURIComponent(pathname || '/')}`);
    } catch (err) {
      console.error('Query submission failed:', err);
      setError('Something went wrong — please try again or WhatsApp us directly.');
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <input
        required
        name="name"
        autoComplete="name"
        aria-label="Full name"
        placeholder="Name"
        value={form.name}
        onChange={(e) => setForm({ ...form, name: e.target.value })}
        className={FIELD_CLASS}
      />
      <input
        type="tel"
        name="phone"
        autoComplete="tel"
        aria-label="Mobile number"
        inputMode="tel"
        required
        placeholder="+971-"
        value={form.phone}
        onChange={(e) => setForm({ ...form, phone: e.target.value })}
        className={FIELD_CLASS}
      />
      <input
        type="email"
        name="email"
        autoComplete="email"
        aria-label="Email address"
        required
        placeholder="Email Address"
        value={form.email}
        onChange={(e) => setForm({ ...form, email: e.target.value })}
        className={FIELD_CLASS}
      />
      <textarea
        required
        name="message"
        aria-label="Your query"
        placeholder="Your Query / Message"
        rows={4}
        value={form.message}
        onChange={(e) => setForm({ ...form, message: e.target.value })}
        className={`${FIELD_CLASS} resize-none`}
      />
      {error && <p className="text-sm text-red-400">{error}</p>}
      <button type="submit" disabled={submitting} className="btn-solid w-full">
        {submitting ? 'Sending…' : 'Send Query'}
      </button>
    </form>
  );
}
