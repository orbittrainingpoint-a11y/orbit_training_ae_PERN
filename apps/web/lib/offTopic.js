// General news sections (world news, consumer tech) syndicated by the old WordPress site.
// They have little to do with training, so they stay reachable but are kept out of search
// indexes and sitemaps: noindex, follow.
export const OFF_TOPIC_SECTIONS = ['news', 'technology'];
export const isOffTopicSection = (section) => OFF_TOPIC_SECTIONS.includes(section);
export const NOINDEX = { index: false, follow: true };
