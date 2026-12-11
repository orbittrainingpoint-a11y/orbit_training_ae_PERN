'use client';

import { useEffect } from 'react';
import { API_URL as SERVER_API_URL, submitLead } from '../lib/api';

// Client component: needs the browser-inlined NEXT_PUBLIC_ var, same pattern
// as submitLead in lib/api.js — plain API_URL is server-only and would
// silently fall back to localhost:4010 in production otherwise.
const API_URL = process.env.NEXT_PUBLIC_API_URL || SERVER_API_URL;

/**
 * Registers tools via the WebMCP proposal (`navigator.modelContext.registerTool`)
 * so an in-browser agent (one that already has this page open) can search
 * courses, read a course's full details, or submit a demo-booking lead without
 * scraping the rendered DOM. Experimental: no shipping browser implements
 * `navigator.modelContext` yet, so this is pure no-op progressive enhancement
 * everywhere except an agentic browser that defines it.
 */
export default function WebMcpTools() {
  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.modelContext?.registerTool) return undefined;

    const registrations = [
      navigator.modelContext.registerTool({
        name: 'search_courses',
        description: "Search Orbit Training Center's course catalog in Dubai by keyword (course name or category, e.g. \"Revit\", \"Python\", \"digital marketing\").",
        inputSchema: {
          type: 'object',
          properties: {
            query: { type: 'string', description: 'Keyword to match against course name or category' },
          },
          required: ['query'],
        },
        async execute({ query }) {
          const res = await fetch(`${API_URL}/api/courses`);
          const courses = res.ok ? await res.json() : [];
          const q = (query || '').toLowerCase();
          const matches = courses.filter(
            (c) => c.name.toLowerCase().includes(q)
              || c.category?.name?.toLowerCase().includes(q)
              || (c.searchKeywords || []).some((k) => k.toLowerCase().includes(q)),
          );
          return matches.slice(0, 15).map((c) => ({
            name: c.name,
            slug: c.slug,
            category: c.category?.name,
            hours: c.hours,
            certificateType: c.certificateType,
            url: `${window.location.origin}/courses/${c.slug}`,
          }));
        },
      }),
      navigator.modelContext.registerTool({
        name: 'get_course_details',
        description: 'Get full details for one Orbit Training Center course by its slug — overview, curriculum, trainers, FAQs, and pricing when listed.',
        inputSchema: {
          type: 'object',
          properties: {
            slug: { type: 'string', description: 'Course slug, e.g. "python-django-web-development"' },
          },
          required: ['slug'],
        },
        async execute({ slug }) {
          const res = await fetch(`${API_URL}/api/courses/${slug}`);
          if (!res.ok) throw new Error('Course not found');
          return res.json();
        },
      }),
      navigator.modelContext.registerTool({
        name: 'book_demo',
        description: 'Submit a free-demo / brochure request lead to Orbit Training Center on behalf of the current user.',
        inputSchema: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            email: { type: 'string' },
            phone: { type: 'string' },
            courseSlug: { type: 'string', description: 'Optional course slug the lead is interested in' },
          },
          required: ['name', 'email', 'phone'],
        },
        async execute({
          name, email, phone, courseSlug,
        }) {
          let courseId;
          if (courseSlug) {
            const res = await fetch(`${API_URL}/api/courses/${courseSlug}`);
            if (res.ok) courseId = (await res.json()).id;
          }
          await submitLead({
            name, email, phone, courseId, source: 'webmcp:book_demo', referrerType: 'ai_agent',
          });
          return { success: true };
        },
      }),
    ];

    return () => {
      // Draft WebMCP implementations differ on what registerTool() returns (a
      // disposer function vs. a handle with .unregister()) — handle either.
      registrations.forEach((handle) => {
        if (typeof handle === 'function') handle();
        else if (typeof handle?.unregister === 'function') handle.unregister();
      });
    };
  }, []);

  return null;
}
