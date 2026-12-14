'use client';

import { useState } from 'react';
import { decodeEntities, hasHtml, safeInlineHtml } from '../lib/safeHtml';

function PlusMinusIcon({ open }) {
  return (
    <span className="icon-tile w-8 h-8 shrink-0">
      <svg viewBox="0 0 24 24" fill="none" className="w-3.5 h-3.5">
        <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round"
          style={{ transform: open ? 'rotate(45deg)' : 'none', transformOrigin: 'center', transition: 'transform .2s ease' }} />
      </svg>
    </span>
  );
}

export default function FaqAccordion({ faqs }) {
  const [openIndex, setOpenIndex] = useState(0);

  if (!faqs?.length) return null;

  return (
    <div className="space-y-3">
      {faqs.map((faq, i) => {
        const isOpen = openIndex === i;
        return (
          <div key={faq.id || i} className={`surface-card px-5 ${isOpen ? 'border-accent/40' : ''}`}>
            <button
              type="button"
              className="w-full flex justify-between items-center gap-4 text-left font-medium py-4"
              onClick={() => setOpenIndex(isOpen ? -1 : i)}
              aria-expanded={isOpen}
            >
              <span>{decodeEntities(faq.question)}</span>
              <PlusMinusIcon open={isOpen} />
            </button>
            {/* Rendered into the DOM regardless of open state so it stays fully crawlable. */}
            {hasHtml(faq.answer) ? (
              <div
                className={isOpen ? 'faq-rich pb-5 text-neutral text-sm leading-relaxed' : 'hidden'}
                // Answers stored as HTML: allowlist-sanitised (p, lists, emphasis, links only).
                // eslint-disable-next-line react/no-danger
                dangerouslySetInnerHTML={{ __html: safeInlineHtml(faq.answer) }}
              />
            ) : (
              <div className={isOpen ? 'pb-5 text-neutral text-sm leading-relaxed whitespace-pre-line' : 'hidden'}>{decodeEntities(faq.answer)}</div>
            )}
          </div>
        );
      })}
    </div>
  );
}
