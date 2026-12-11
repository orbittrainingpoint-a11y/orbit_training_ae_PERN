'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4010';

// Module-scope cache so re-opening the search (or mounting it on another
// page, since Footer lives in the root layout and never unmounts between
// route changes) doesn't refetch the full course list every time.
let cachedCourses = null;
let cachedPromise = null;

function fetchCourses() {
  if (cachedCourses) return Promise.resolve(cachedCourses);
  if (!cachedPromise) {
    cachedPromise = fetch(`${API_URL}/api/courses`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        cachedCourses = Array.isArray(data) ? data : [];
        return cachedCourses;
      })
      .catch(() => []);
  }
  return cachedPromise;
}

function SearchIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" strokeWidth="1.6" />
      <path d="M19.5 19.5l-4-4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function CloseIcon(props) {
  return (
    <svg viewBox="0 0 20 20" fill="none" {...props}>
      <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function matches(course, q) {
  return (
    course.name?.toLowerCase().includes(q)
    || course.category?.name?.toLowerCase().includes(q)
    || (course.searchKeywords || []).some((k) => k.toLowerCase().includes(q))
  );
}

export default function CourseSearch({ triggerClassName }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [courses, setCourses] = useState(cachedCourses);
  const [mounted, setMounted] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return undefined;
    fetchCourses().then(setCourses);
    const focusTimer = setTimeout(() => inputRef.current?.focus(), 50);
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      clearTimeout(focusTimer);
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  function close() {
    setOpen(false);
    setQuery('');
  }

  const q = query.trim().toLowerCase();
  const results = q.length > 0 && courses ? courses.filter((c) => matches(c, q)).slice(0, 8) : [];

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={triggerClassName}>
        <SearchIcon className="w-5 h-5" />
        <span>Search</span>
      </button>

      {mounted && open && createPortal(
        // Portaled onto <body>: the trigger lives inside the fixed bottom bar (z-40), whose
        // stacking context capped this overlay below the sticky header (z-50), so the
        // panel slid underneath it. Top-half sheet so the mobile keyboard never covers
        // the input; tapping the dimmed lower half closes it.
        <div role="dialog" aria-modal="true" aria-label="Search courses" className="fixed inset-0 z-[110] lg:hidden">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={close} aria-hidden="true" />
          <div className="absolute inset-x-0 top-0 h-[50dvh] min-h-[320px] flex flex-col bg-card border-b border-secondary/40 rounded-b-2xl shadow-[0_8px_32px_rgba(0,0,0,0.5)] overflow-hidden">
          <div className="bg-card border-b border-secondary/40 p-4 flex items-center gap-3 shrink-0">
            <SearchIcon className="w-5 h-5 text-neutral shrink-0" />
            <input
              ref={inputRef}
              type="search"
              inputMode="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search courses…"
              aria-label="Search courses"
              className="flex-1 bg-transparent outline-none text-base placeholder:text-neutral/60"
            />
            <button type="button" onClick={close} aria-label="Close search" className="text-neutral hover:text-accent shrink-0">
              <CloseIcon className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto bg-card">
            {q.length === 0 && (
              <p className="p-5 text-sm text-neutral">Start typing a course name to see suggestions.</p>
            )}
            {q.length > 0 && courses === null && (
              <p className="p-5 text-sm text-neutral">Loading courses…</p>
            )}
            {q.length > 0 && courses !== null && results.length === 0 && (
              <p className="p-5 text-sm text-neutral">No courses match &ldquo;{query}&rdquo;.</p>
            )}
            {results.map((c) => (
              <Link
                key={c.id}
                href={`/courses/${c.slug}`}
                onClick={close}
                className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-secondary/15 hover:bg-white/5"
              >
                <span className="text-sm">{c.name}</span>
                {c.category?.name && (
                  <span className="text-xs text-neutral shrink-0">{c.category.name}</span>
                )}
              </Link>
            ))}
          </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
