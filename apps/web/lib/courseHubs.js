import hubs from './courseHubs.json';

// Topic hubs sit between the two parent hubs and the course pages:
// /engineering-courses/<hub> and /computer-and-it-training/<hub>.
export const PARENTS = {
  'engineering-courses': 'Engineering Courses',
  'computer-and-it-training': 'Computer and IT Courses',
};
export const HUBS = hubs.map((h) => ({ ...h, path: `/${h.parent}/${h.slug}` }));
export const hubsOf = (parent) => HUBS.filter((h) => h.parent === parent);
export const getHub = (parent, slug) => HUBS.find((h) => h.parent === parent && h.slug === slug);
export const hubOfCourse = (slug) => HUBS.find((h) => h.courses.includes(slug));
