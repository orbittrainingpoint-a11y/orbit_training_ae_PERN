'use client';

import { useState } from 'react';

export default function ReadMoreSection({ label, html }) {
  // Folded by default for the visible UI — but this is purely a visual CSS clamp
  // (line-clamp + overflow-hidden), never display:none or conditional rendering, so the
  // full text below is always present in the server-rendered HTML a crawler reads,
  // whether a visitor has clicked "Read More" or not. Collapsing it costs nothing in SEO.
  const [open, setOpen] = useState(false);
  if (!html) return null;

  return (
    <section className="grid lg:grid-cols-[380px_1fr] gap-8">
      <div>
        <div className="lbl">FIG.05 — IN DEPTH</div>
        <span className="eyebrow">In depth</span>
        <h2 className="mt-5 text-xl lg:text-2xl font-semibold leading-snug">
          <span className="text-accent">{label}</span> Detailed Description
        </h2>
      </div>
      <div className="surface-card p-6 lg:p-8">
        <div
          className={`prose prose-invert max-w-none ${open ? '' : 'line-clamp-[8] overflow-hidden'}`}
          dangerouslySetInnerHTML={{ __html: html }}
        />
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="text-accent text-sm font-medium mt-5 hover:underline"
        >
          {open ? 'Read Less' : 'Read More'}
        </button>
      </div>
    </section>
  );
}
