import pages from './coursePages.json';
import { courseDisplayName } from './courseDisplay';

// Per-course page copy: short name, H1, the line under it, who the course suits, the learning path and the
// official sources. Every course published later falls back to its CMS name.
export const coursePage = (slug) => pages[slug] || {};

// "AutoCAD" — for phrases that add their own noun ("Our AutoCAD course in Dubai").
export const courseShortName = (course) => coursePage(course.slug).name
  || (course.name || '').trim().replace(/\s+(training\s+)?(courses?|training|program)(\s+in\s+dubai)?$/i, '');

export const courseHeading = (course) => coursePage(course.slug).h1
  || (/preparation|exam|tuition|diploma/i.test(course.name || '') ? courseDisplayName(course.name) : `${courseShortName(course)} Training Course`);

export const courseTagline = (course) => coursePage(course.slug).tagline || '';

// Only when the hero field really is an hours / modules figure ("40 Hours Training",
// "120–200 Hours"): hubs use these fields for other things ("7 Specialisations",
// "3-Month & 6-Month Tracks"), which must not turn into "a 7-hour programme".
const hoursOf = (s) => (s || '').match(/^\s*(\d+(?:\s*[–-]\s*\d+)?\+?)\s*(?:training\s+)?(?:hours?|hrs?)\b(?!\s+per)/i)?.[1]
  .replace(/\s*[–-]\s*/, '–');
const modulesOf = (s) => (s || '').match(/^\s*(\d+)\s*(?:training\s+|hands-on\s+)?modules?\b/i)?.[1];
const andList = (a) => (a.length < 2 ? a[0] || '' : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);

// The answer-first paragraph: what, where, how long, who teaches, which certificate. It is
// what Google AI Overviews and assistants quote, so it states only the course's own facts.
export function courseIntro(course) {
  const name = courseShortName(course);
  const hours = hoursOf(course.hours);
  const modules = modulesOf(course.modules);
  const trainers = andList((course.trainers || []).map((t) => t.name).filter(Boolean));
  const { suits } = coursePage(course.slug);
  const article = /^(8|11$|18$)/.test(hours || '') ? 'an' : 'a';
  return [
    `Our ${name} course in Dubai is ${hours ? `${article} ${hours}${/\+$/.test(hours) ? " " : "-"}hour, trainer-led` : 'a trainer-led'} programme${
      modules ? ` with ${modules} hands-on modules` : ''}${trainers ? `, taught by ${trainers}` : ''}.`,
    `You can take this ${name} training in person at our Al Barsha 1 centre near Insurance Market Metro, or join live online from anywhere in the UAE, in weekday, evening or weekend batches.`,
    // GED and IGCSE preparation carry Orbit's own certificate, not a KHDA-approved one.
    `Learners who complete it receive a ${/^orbit certificate/i.test(course.certificateType || '') ? '' : 'KHDA-approved '}certificate of completion from Orbit Training Center.`,
    suits ? `It suits ${suits}.` : '',
  ].filter(Boolean).join(' ');
}

// Learning path: `titles` is a { slug: name } map of the published courses, so a link
// never points at a page that has been taken down.
export function coursePath(slug, titles) {
  const { next = [], before = [] } = coursePage(slug);
  const pick = (a) => a.filter((s) => titles[s]).map((s) => ({ slug: s, name: titles[s] }));
  return { next: pick(next), before: pick(before) };
}
