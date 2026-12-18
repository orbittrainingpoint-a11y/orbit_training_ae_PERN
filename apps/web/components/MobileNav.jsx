'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import TrackedLink from './TrackedLink';
import { categoryHref } from '../lib/courseDisplay';

function MenuIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5">
      <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="w-5 h-5">
      <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

const LINKS = [
  { href: '/', label: 'Home' },
  { href: '/courses', label: 'Courses' },
  { href: '/for-corporate', label: 'For Corporate' },
  { href: '/about-us', label: 'About Us' },
  { href: '/trainers', label: 'Our Trainers' },
  { href: '/career', label: 'Career' },
  { href: '/contact-us', label: 'Contact Us' },
  { href: '/ar/courses', label: 'العربية', lang: 'ar' },
];

export default function MobileNav({ categories = [], whatsappUrl = 'https://wa.me/971582274991' }) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prevOverflow; };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open menu"
        className="lg:hidden flex items-center justify-center w-9 h-9 border border-secondary/40 rounded-button text-neutral shrink-0"
      >
        <MenuIcon />
      </button>

      {mounted && open && createPortal(
        // Rendered via a portal straight onto <body>, not as a descendant of <header>:
        // the header's `backdrop-blur` (backdrop-filter) makes it a containing block for
        // `position: fixed` children, which silently confined this drawer's `inset-0` to
        // the header's own ~70px-tall box instead of the full viewport — so it never
        // visibly opened as a full-screen menu.
        <div role="dialog" aria-modal="true" aria-label="Menu" className="fixed inset-0 z-[100] lg:hidden">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setOpen(false)} aria-hidden="true" />
          <div className="absolute inset-y-0 right-0 w-full max-w-xs bg-card border-l border-secondary/40 overflow-y-auto">
            <div className="flex items-center justify-between px-5 py-4 border-b border-secondary/25">
              <span className="font-mono text-xs text-accent uppercase tracking-wide">Menu</span>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="text-neutral hover:text-accent">
                <CloseIcon />
              </button>
            </div>

            <nav className="flex flex-col p-5 gap-1">
              {LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  lang={link.lang}
                  hrefLang={link.lang}
                  onClick={() => setOpen(false)}
                  className="py-3 text-base border-b border-secondary/15 hover:text-accent transition-colors"
                >
                  {link.label}
                </Link>
              ))}
            </nav>

            {categories.length > 0 && (
              <div className="px-5 pb-6">
                <div className="font-mono text-xs text-accent uppercase tracking-wide mb-3">Browse by Category</div>
                <div className="flex flex-col gap-2.5">
                  {categories.slice(0, 9).map((cat) => (
                    <Link
                      key={cat.id}
                      href={categoryHref(cat.slug)}
                      onClick={() => setOpen(false)}
                      className="text-sm text-neutral hover:text-accent transition-colors"
                    >
                      {cat.name}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <div className="px-5 pb-8">
              <TrackedLink type="whatsapp" label="mobile_nav" href={whatsappUrl} className="btn-solid w-full">WhatsApp Us</TrackedLink>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
