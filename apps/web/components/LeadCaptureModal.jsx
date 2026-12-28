'use client';

import { useEffect, useState } from 'react';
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

function CloseIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="w-5 h-5">
      <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

const FIELD_CLASS = 'w-full bg-white/[0.03] border border-secondary/40 rounded-button px-4 py-2 outline-none focus:border-accent transition-colors';

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Elementor-style popup lead form: Name / Email / Mobile No / Course Name (+ an
 * optional Preferred Demo Date for the Book Free Demo variant), matching the real
 * WordPress "Download Broachers" / "Boook Demo" / "Enroll Now" / "Book Workshop"
 * popups — same WhatsApp-first thank-you, same backend, different label/source.
 *
 * The overlay itself scrolls (not a fixed-height inner panel), so a short viewport
 * never traps the form in its own little scrollbox — the whole page scrolls instead,
 * same as a normal page would.
 */
export default function LeadCaptureModal({
  trigger,
  triggerClassName = 'btn-solid',
  heading,
  subheading,
  courseId,
  courseName,
  source,
  submitLabel = 'Submit',
  showDemoDate = false,
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '', course: courseName || '', date: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const t = formText(pathname);

  useEffect(() => {
    if (!open) return undefined;
    setForm((f) => ({ ...f, course: courseName || f.course }));
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, courseName]);

  function close() {
    setOpen(false);
    setError('');
    setForm({ name: '', email: '', phone: '', course: courseName || '', date: '' });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const params = new URLSearchParams(window.location.search);
      await submitLead({
        name: form.name,
        email: form.email || undefined,
        phone: form.phone,
        courseId,
        preferredDate: form.date || undefined,
        source: source || (form.course ? `course:${form.course}` : 'popup'),
        utmSource: params.get('utm_source') || undefined,
        utmMedium: params.get('utm_medium') || undefined,
        utmCampaign: params.get('utm_campaign') || undefined,
        referrerType: detectReferrerType(),
      });

      trackLead({
        formName: 'lead_modal',
        courseName: form.course || courseName,
        courseId,
        source: source || (form.course ? `course:${form.course}` : 'popup'),
      });
      setOpen(false);
      router.push(`/thank-you?from=${encodeURIComponent(pathname || '/')}`);
    } catch (err) {
      console.error('Lead submission failed:', err);
      setError(t.error);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          trackEvent('cta_click', { label: source || heading || 'lead_modal', courseId });
          setOpen(true);
        }}
        className={triggerClassName}
      >
        {trigger}
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={heading}
          dir={t.dir}
          className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-sm"
          onClick={close}
        >
          <div className="min-h-full flex items-center justify-center p-4 py-10">
            <div
              className="corner surface-card relative w-full max-w-md p-5 lg:p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={close}
                aria-label={t.close}
                className="absolute top-4 end-4 text-neutral hover:text-accent transition-colors"
              >
                <CloseIcon />
              </button>

              <h3 className="text-lg font-semibold leading-snug pe-6">
                    {t.fillDetails} <span className="text-accent">{heading}</span>
                  </h3>
                  <p className="text-neutral text-xs mt-1.5 mb-4">{subheading || t.subheading}</p>

                  <form onSubmit={handleSubmit} className="space-y-2.5">
                    <input
                      required
                      name="name"
                      autoComplete="name"
                      aria-label={t.name}
                      placeholder={t.modalNamePh}
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className={FIELD_CLASS}
                    />
                    <input
                      type="email"
                      name="email"
                      autoComplete="email"
                      aria-label={t.email}
                      placeholder={t.modalEmailPh}
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className={FIELD_CLASS}
                    />
                    <input
                      type="tel"
                      name="phone"
                      autoComplete="tel"
                      aria-label={t.modalPhone}
                      inputMode="tel"
                      required
                      placeholder="+971-"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      className={FIELD_CLASS}
                    />
                    <input
                      required
                      name="course"
                      autoComplete="off"
                      aria-label={t.course}
                      placeholder={t.coursePh}
                      value={form.course}
                      onChange={(e) => setForm({ ...form, course: e.target.value })}
                      className={FIELD_CLASS}
                    />
                    {showDemoDate && (
                      <label className="block">
                        <span className="text-xs text-neutral mb-1 block">{t.date}</span>
                        <input
                          type="date"
                          name="date"
                          aria-label={t.dateAria}
                          min={todayISO()}
                          value={form.date}
                          onChange={(e) => setForm({ ...form, date: e.target.value })}
                          className={FIELD_CLASS}
                        />
                      </label>
                    )}
                    {error && <p className="text-sm text-red-400">{error}</p>}
                    <button type="submit" disabled={submitting} className="btn-solid w-full">
                      {submitting ? t.sending : submitLabel}
                    </button>
                  </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
