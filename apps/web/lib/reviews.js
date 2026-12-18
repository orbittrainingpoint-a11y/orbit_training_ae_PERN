// Verified student reviews shown on the homepage (components/Testimonials.jsx).
//
// Only add reviews that can be checked by anyone: copy them word for word from a public source
// (normally the Google Business Profile), with the reviewer's name exactly as shown there, the
// star rating they gave and the review's link. Do not edit wording, add stars, or include
// reviews you cannot link to.
//
// When there are at least MIN_TO_SHOW reviews here, the homepage shows them (with their star
// ratings and a link to the source) in place of the older testimonials, which have no source and
// are therefore shown without stars.
//
// No review/AggregateRating structured data is generated from this list on purpose: Google does
// not allow review markup for reviews copied from other sites, nor self-serving reviews of the
// business on its own site (they earn no stars in search results).
export const MIN_TO_SHOW = 3;

// Link to all reviews on the Google Business Profile (shown as "Read all reviews on Google").
export const REVIEWS_PROFILE_URL = '';

/** @type {{ name: string, rating: 1|2|3|4|5, text: string, course?: string, source: 'Google', url: string, date: string }[]} */
export const VERIFIED_REVIEWS = [
  // { name: 'Reviewer name as on Google', rating: 5, text: 'Exact review text', course: 'Revit MEP',
  //   source: 'Google', url: 'https://maps.app.goo.gl/…', date: '2026-12-20' },
];
