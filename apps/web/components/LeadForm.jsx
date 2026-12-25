'use client';

import { useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { submitLead } from '../lib/api';
import { trackEvent } from '../lib/trackEvent';
import { trackLead } from '../lib/tracking/analytics';
import { formText } from '../lib/formText';

function detectReferrerType() {
  if (typeof document === 'undefined') return undefined;
  const ref = document.referrer || '';
  if (/chat\.openai\.com|chatgpt\.com/.test(ref)) return 'chatgpt';
  if (/perplexity\.ai/.test(ref)) return 'perplexity';
  if (/gemini\.google\.com/.test(ref)) return 'gemini';
  if (/bing\.com\/chat|copilot\.microsoft\.com/.test(ref)) return 'copilot';
  return undefined;
}

export default function LeadForm({
  courseId, courseName, submitLabel = 'Book Free Demo', showDemoDate = false, trackType = 'cta_click',
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [form, setForm] = useState({
    name: '', email: '', phone: '', course: courseName || '', date: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const t = formText(pathname);

  async function handleSubmit(e) {
    e.preventDefault();
    trackEvent(trackType, { label: courseName || submitLabel, courseId });
    setSubmitting(true);
    setError('');
    try {
      const params = new URLSearchParams(window.location.search);
      const { course, date, ...rest } = form;
      await submitLead({
        ...rest,
        courseId,
        preferredDate: date || undefined,
        source: course ? `course:${course}` : (courseName ? `course:${courseName}` : 'contact-page'),
        utmSource: params.get('utm_source') || undefined,
        utmMedium: params.get('utm_medium') || undefined,
        utmCampaign: params.get('utm_campaign') || undefined,
        referrerType: detectReferrerType(),
      });

      trackLead({
        formName: 'lead_form',
        courseName: form.course || courseName,
        courseId,
        source: course ? `course:${course}` : (courseName ? `course:${courseName}` : 'contact-page'),
      });

      router.push(`/thank-you?from=${encodeURIComponent(pathname || '/')}`);
    } catch (err) {
      console.error('Lead submission failed:', err);
      setError(t.error);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3 max-w-md" dir={t.dir}>
      <input
        required
        name="name"
        autoComplete="name"
        aria-label={t.name}
        placeholder={t.namePh}
        value={form.name}
        onChange={(e) => setForm({ ...form, name: e.target.value })}
        className="w-full bg-white/[0.03] border border-secondary/40 rounded-button px-4 py-2.5 outline-none focus:border-accent transition-colors"
      />
      <input
        type="email"
        name="email"
        autoComplete="email"
        aria-label={t.email}
        placeholder={t.emailPh}
        value={form.email}
        onChange={(e) => setForm({ ...form, email: e.target.value })}
        className="w-full bg-white/[0.03] border border-secondary/40 rounded-button px-4 py-2.5 outline-none focus:border-accent transition-colors"
      />
      <input
        type="tel"
        name="phone"
        autoComplete="tel"
        aria-label={t.phone}
        inputMode="tel"
        required
        placeholder="+971 5X XXX XXXX"
        value={form.phone}
        onChange={(e) => setForm({ ...form, phone: e.target.value })}
        className="w-full bg-white/[0.03] border border-secondary/40 rounded-button px-4 py-2.5 outline-none focus:border-accent transition-colors"
      />
      <input
        required
        name="course"
        autoComplete="off"
        aria-label={t.course}
        placeholder={t.coursePh}
        value={form.course}
        onChange={(e) => setForm({ ...form, course: e.target.value })}
        className="w-full bg-white/[0.03] border border-secondary/40 rounded-button px-4 py-2.5 outline-none focus:border-accent transition-colors"
      />
      {showDemoDate && (
        <label className="block">
          <span className="text-xs text-neutral mb-1 block">{t.date}</span>
          <input
            type="date"
            name="date"
            aria-label={t.dateAria}
            min={new Date().toISOString().slice(0, 10)}
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
            className="w-full bg-white/[0.03] border border-secondary/40 rounded-button px-4 py-2.5 outline-none focus:border-accent transition-colors"
          />
        </label>
      )}
      {error && <p className="text-sm text-red-400">{error}</p>}
      <button type="submit" disabled={submitting} className="btn-solid w-full">
        {submitting ? t.sending : submitLabel}
      </button>
    </form>
  );
}
