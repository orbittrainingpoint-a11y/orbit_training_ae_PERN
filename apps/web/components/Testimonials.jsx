'use client';

import { useState } from 'react';
import { MIN_TO_SHOW, REVIEWS_PROFILE_URL, VERIFIED_REVIEWS } from '../lib/reviews';

// Older testimonials carried over from the WordPress site. They have no public source, so they
// are shown without star ratings, and only until verified reviews are added in lib/reviews.js.
// (A fourth one, "Ketherine", repeated Alisha's text word for word and was removed.)
const LEGACY = [
  {
    content: 'The course of STAAD Pro. from Orbit the best institute in Dubai was a great asset for me verging on a career boost I was dreaming of. Very Professional and Knowledgeable Instructor in Dubai.',
    name: 'Ashif Khan',
    title: 'Structure Engineer',
  },
  {
    content: 'Revit BIM Course from the Orbit Top Institute in Dubai has been a pivotal factor in my career development. The knowledge obtained and the excellently designed course, covered all relevant topics.',
    name: 'Alisha',
    title: 'Architecture',
  },
  {
    content: "The applied lessons as well as the strict instructors in the 'Python Programming Course' at the Best Institute in Dubai made studying not only useful and instructive, but also pleasant.",
    name: 'Muhammad',
    title: 'Marketing Head',
  },
];

const VERIFIED = VERIFIED_REVIEWS.length >= MIN_TO_SHOW;
const ITEMS = VERIFIED
  ? VERIFIED_REVIEWS.map((r) => ({ content: r.text, name: r.name, title: r.course ? `${r.course} student` : '', rating: r.rating, url: r.url, source: r.source, date: r.date }))
  : LEGACY;

const monthYear = (d) => (d ? new Date(d).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }) : '');

function QuoteIcon() {
  return (
    <svg viewBox="0 0 32 24" fill="currentColor" className="w-8 h-6 text-accent/40">
      <path d="M9.5 0C4.3 2.6 0 7.7 0 13.9 0 19 3.3 22.5 7.9 22.5c4 0 7.1-3 7.1-7 0-3.7-2.7-6.4-6.1-6.4-.6 0-1.2.1-1.5.2C8.1 6.1 10.8 2.9 14.4 1L9.5 0zm17.6 0c-5.2 2.6-9.5 7.7-9.5 13.9 0 5.1 3.3 8.6 7.9 8.6 4 0 7.1-3 7.1-7 0-3.7-2.7-6.4-6.1-6.4-.6 0-1.2.1-1.5.2C25.7 6.1 28.4 2.9 32 1L27.1 0z" />
    </svg>
  );
}

function StarIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5">
      <path d="M10 1.5l2.6 5.6 6.1.6-4.6 4.2 1.3 6-5.4-3.1-5.4 3.1 1.3-6-4.6-4.2 6.1-.6z" />
    </svg>
  );
}

function ChevronIcon({ flip }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={`w-4 h-4 ${flip ? 'rotate-180' : ''}`}>
      <path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function Testimonials() {
  const [start, setStart] = useState(0);
  const visible = 3;

  const n = ITEMS.length;
  function prev() {
    setStart((s) => (s - 1 + n) % n);
  }
  function next() {
    setStart((s) => (s + 1) % n);
  }

  const shown = Array.from({ length: Math.min(visible, n) }, (_, i) => ITEMS[(start + i) % n]);

  return (
    <section className="container-boxed py-16 lg:py-20">
      <div className="lbl">FIG.08 — TESTIMONIALS</div>
      <div className="text-center max-w-2xl mx-auto mb-12">
        <span className="eyebrow">{VERIFIED ? 'Google reviews' : 'Testimonials'}</span>
        <h2 className="mt-5 text-3xl lg:text-4xl font-semibold">
          {VERIFIED ? <>What Our Students <span className="text-accent">Say on Google</span></> : <>Our Satisfied <span className="text-accent">Students</span></>}
        </h2>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        {shown.map((t, i) => (
          <figure key={t.name + i} className="surface-card p-6 flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <div className="w-11 h-11 rounded-full bg-accent/15 text-accent flex items-center justify-center font-semibold">
                {t.name[0]}
              </div>
              <QuoteIcon />
            </div>
            {/* Stars only for verified reviews, showing the rating the reviewer actually gave. */}
            {t.rating && (
              <div className="flex text-accent gap-0.5 mb-3" role="img" aria-label={`${t.rating} out of 5 stars`}>
                {Array.from({ length: t.rating }).map((_, s) => <StarIcon key={s} />)}
              </div>
            )}
            <blockquote className="text-sm text-neutral flex-1">&ldquo;{t.content}&rdquo;</blockquote>
            <figcaption className="mt-5 pt-4 border-t border-secondary/20">
              <div className="font-medium text-sm">{t.name}</div>
              {t.title && <div className="text-accent text-xs mt-0.5">{t.title}</div>}
              {t.url && (
                <a href={t.url} target="_blank" rel="noopener" className="text-xs text-neutral/70 hover:text-accent mt-1 inline-block">
                  {t.source} review{t.date ? `, ${monthYear(t.date)}` : ''}
                </a>
              )}
            </figcaption>
          </figure>
        ))}
      </div>
      {VERIFIED && REVIEWS_PROFILE_URL && (
        <p className="text-center mt-8">
          <a href={REVIEWS_PROFILE_URL} target="_blank" rel="noopener" className="text-sm text-accent hover:underline">Read all reviews on Google</a>
        </p>
      )}
      {n > visible && (
      <div className="flex justify-center gap-4 mt-10">
        <button type="button" onClick={prev} aria-label="Previous testimonials" className="w-10 h-10 rounded-full border border-secondary/40 flex items-center justify-center hover:border-accent hover:text-accent transition-colors">
          <ChevronIcon />
        </button>
        <button type="button" onClick={next} aria-label="Next testimonials" className="w-10 h-10 rounded-full border border-secondary/40 flex items-center justify-center hover:border-accent hover:text-accent transition-colors">
          <ChevronIcon flip />
        </button>
      </div>
      )}
    </section>
  );
}
