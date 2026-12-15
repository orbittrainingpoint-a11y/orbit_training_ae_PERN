import { decodeEntities, toPlainText } from './safeHtml';
import type {
  BlogPosting,
  BreadcrumbList,
  Course,
  EducationalOrganization,
  FAQPage,
  ItemList,
  LocalBusiness,
  OfferCatalog,
  Person,
  SearchAction,
  WebSite,
} from 'schema-dts';
import { DEFAULT_BUSINESS, socialLinks, type BusinessInfo } from './business';

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3010';
const ORG_NAME = 'Orbit Training Center';

interface OgImage {
  url: string;
  width?: number;
  height?: number;
  alt?: string;
}

const DEFAULT_OG_IMAGE: OgImage = {
  url: '/home/hero.webp',
  width: 886,
  height: 796,
  alt: 'Orbit Training Center — Professional Training Courses in Dubai',
};

/**
 * Per-page Open Graph object. A page's own `openGraph` metadata key fully
 * replaces the root layout's (Next.js does not deep-merge nested metadata
 * objects across segments) — so every page has to re-include the shared
 * fields itself rather than relying on inheriting them from the root.
 */
export function pageOpenGraph({ url, images, locale = 'en_US' }: { url: string; images?: OgImage[]; locale?: string }) {
  return {
    type: 'website' as const,
    siteName: ORG_NAME,
    locale,
    url,
    images: images && images.length > 0 ? images : [DEFAULT_OG_IMAGE],
  };
}

export interface BreadcrumbItem {
  name: string;
  path: string;
}

export interface CourseTrainerLike {
  name: string;
  credentials?: string | null;
  title?: string | null;
}

export interface CourseLike {
  name: string;
  slug: string;
  webDescription?: string | null;
  heroDescription?: string | null;
  courseDurationHours?: number | null;
  courseMode?: 'IN_PERSON' | 'ONLINE' | 'BOTH' | null;
  coursePrice?: string | null;
  trainers?: CourseTrainerLike[] | null;
  courseTrainers?: unknown[] | null;
}

export interface FaqLike {
  question: string;
  answer: string;
}

export interface TrainerLike {
  name: string;
  slug: string;
  title?: string | null;
  bio?: string | null;
  photo?: { url: string } | null;
}

/**
 * Single source of truth for every JSON-LD block on the site. Centralizing
 * this (rather than letting each page build its own) is deliberate: the old
 * site had two independent code paths emit FAQPage schema on one page
 * (duplicate blocks) and silently dropped the Course node on pages with an
 * empty optional field. Building the full @graph here, once, makes both
 * mistakes structurally impossible to repeat — and typing every return value
 * against schema-dts means a wrong property name or bad nesting is a build
 * error, not a silently-broken rich result discovered months later.
 */
function postalAddress(biz: BusinessInfo) {
  return {
    '@type': 'PostalAddress' as const,
    streetAddress: biz.street,
    addressLocality: biz.locality,
    addressRegion: biz.region,
    ...(biz.postalCode ? { postalCode: biz.postalCode } : {}),
    addressCountry: biz.country,
  };
}

function geoAndHours(biz: BusinessInfo) {
  return {
    ...(biz.latitude !== null && biz.longitude !== null
      ? { geo: { '@type': 'GeoCoordinates' as const, latitude: biz.latitude, longitude: biz.longitude } }
      : {}),
    ...(biz.opens && biz.closes
      ? {
        openingHoursSpecification: [{
          '@type': 'OpeningHoursSpecification' as const,
          dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const,
          opens: biz.opens,
          closes: biz.closes,
        }],
      }
      : {}),
  };
}

export function educationalOrganizationSchema(catalog?: OfferCatalog, biz: BusinessInfo = DEFAULT_BUSINESS): EducationalOrganization {
  return {
    '@type': 'EducationalOrganization',
    ...(catalog ? { hasOfferCatalog: catalog } : {}),
    '@id': `${SITE_URL}/#organization`,
    name: ORG_NAME,
    description: 'Leading professional training institute in Dubai offering Engineering, IT, BIM, Digital Marketing, Project Management, and 130+ certification courses.',
    url: SITE_URL,
    logo: `${SITE_URL}/logo.png`,
    image: `${SITE_URL}/logo.png`,
    telephone: biz.phone,
    email: biz.email,
    address: postalAddress(biz),
    ...geoAndHours(biz),
    sameAs: socialLinks(biz).map((l) => l.url),
    // priceRange belongs to LocalBusiness (see localBusinessSchema below), not
    // Organization/EducationalOrganization — schema-dts caught this as invalid
    // the moment this file became TypeScript; it had been silently wrong before.
    areaServed: 'Dubai',
    contactPoint: { '@type': 'ContactPoint', telephone: biz.phone, email: biz.email, contactType: 'customer service' },
    // `hasCredential` is a Person-only property in schema.org, not valid on an
    // Organization — `award` (plain Text) is the correct, schema-dts-accepted way
    // to surface an org-level accreditation like this in structured data.
    award: ['KHDA Approved Training Institute', 'Autodesk Certified Training Partner (via Certiport)'],
  };
}

// Google's Sitelinks Search Box markup extends schema.org's SearchAction with
// `query-input` (and reuses `target` as a plain URL template) — neither is part of
// the official schema.org vocabulary schema-dts generates from, so this local type
// documents the intentional, Google-specific extension rather than fighting it.
type GoogleSearchAction = SearchAction & { 'query-input': string };

export function websiteSchema(): WebSite {
  const searchAction: GoogleSearchAction = {
    '@type': 'SearchAction',
    target: `${SITE_URL}/search?q={search_term_string}`,
    'query-input': 'required name=search_term_string',
  };
  return {
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    url: SITE_URL,
    name: ORG_NAME,
    potentialAction: searchAction,
  };
}

export function breadcrumbSchema(items: BreadcrumbItem[]): BreadcrumbList {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: `${SITE_URL}${item.path}`,
    })),
  };
}

interface BlogPostLike {
  slug: string;
  title: string;
  excerpt?: string | null;
  metaDescription?: string | null;
  author?: string | null;
  metaKeywords?: string | null;
  publishedAt?: string | Date | null;
  updatedAt?: string | Date | null;
  featuredImage?: { url: string } | null;
  ogImage?: { url: string } | null;
}

// BlogPosting rich-result markup — the old site had no Article schema on blog posts at
// all, which is both a missed Google rich-result eligibility signal and a weaker
// AI-citation/E-E-A-T signal (no machine-readable author/date) than the course pages get.
// `authorProfile`: the author's trainer page, when the byline names one of our trainers.
export function articleSchema(
  post: BlogPostLike,
  path: string = `/blog/${post.slug}`,
  authorProfile?: { slug: string; title?: string | null } | null,
  // What the page knows beyond the post row: body word count and the course it is about.
  extra: { wordCount?: number; aboutCourse?: { name: string; slug: string } | null } = {},
): BlogPosting {
  const image = post.featuredImage?.url || post.ogImage?.url;
  const keywords = (post.metaKeywords || '').split(/[,;]/).map((k) => k.trim()).filter(Boolean);
  return {
    '@type': 'BlogPosting',
    headline: decodeEntities(post.title),
    inLanguage: 'en',
    ...(extra.wordCount ? { wordCount: extra.wordCount } : {}),
    ...(keywords.length ? { keywords } : {}),
    ...(extra.aboutCourse
      ? {
        about: {
          '@type': 'Course',
          name: extra.aboutCourse.name,
          url: `${SITE_URL}/courses/${extra.aboutCourse.slug}`,
          provider: { '@type': 'EducationalOrganization', '@id': `${SITE_URL}/#organization`, name: ORG_NAME },
        },
      }
      : {}),
    description: toPlainText(post.metaDescription || post.excerpt) || undefined,
    url: `${SITE_URL}${path}`,
    mainEntityOfPage: { '@type': 'WebPage', '@id': `${SITE_URL}${path}` },
    ...(image ? { image: image.startsWith('http') ? image : `${SITE_URL}${image}` } : {}),
    ...(post.publishedAt ? { datePublished: new Date(post.publishedAt).toISOString() } : {}),
    dateModified: new Date(post.updatedAt || post.publishedAt || Date.now()).toISOString(),
    author: {
      '@type': 'Person',
      name: post.author || ORG_NAME,
      ...(authorProfile ? { url: `${SITE_URL}/trainers/${authorProfile.slug}` } : {}),
      ...(authorProfile?.title ? { jobTitle: authorProfile.title } : {}),
    },
    publisher: {
      '@type': 'Organization',
      name: ORG_NAME,
      logo: { '@type': 'ImageObject', url: `${SITE_URL}/logo.png` },
    },
  };
}

// `path`/`inLanguage` let the Arabic mirror (/ar/courses/<slug>) describe itself.
export function courseSchema(
  course: CourseLike,
  { path = `/courses/${course.slug}`, inLanguage = 'en' }: { path?: string; inLanguage?: string } = {},
): Course {
  return {
    '@type': 'Course',
    name: course.name,
    description: toPlainText(course.webDescription || course.heroDescription) || undefined,
    provider: { '@type': 'Organization', name: ORG_NAME, sameAs: SITE_URL },
    url: `${SITE_URL}${path}`,
    ...(inLanguage !== 'en' ? { inLanguage } : {}),
    ...(course.courseDurationHours
      ? { timeRequired: `PT${course.courseDurationHours}H` }
      : {}),
    ...(course.trainers?.length
      ? {
        instructor: course.trainers.map((t) => ({
          '@type': 'Person' as const,
          name: t.name,
          description: t.credentials || t.title || undefined,
        })),
      }
      : {}),
    // Was hardcoded to ['onsite', 'online'] regardless of the course's actual
    // courseMode — harmless today since every published course happens to be
    // BOTH, but would misdeclare an online-only or in-person-only course.
    hasCourseInstance: {
      '@type': 'CourseInstance',
      courseMode: course.courseMode === 'ONLINE'
        ? ['online']
        : course.courseMode === 'IN_PERSON'
          ? ['onsite']
          : ['onsite', 'online'],
      // schema.org's CourseInstance.location expects a Place (or VirtualLocation), not
      // plain text — a bare string here is loosely tolerated but not what's documented.
      location: { '@type': 'Place', name: 'Dubai, UAE' },
      inLanguage,
      // `offers` belongs on CourseInstance (it extends Event, which has `offers`),
      // not on Course itself — only set when a real price exists in the CMS so we
      // never fabricate one for the courses without a listed price.
      ...(course.coursePrice
        ? {
          offers: {
            '@type': 'Offer' as const,
            price: course.coursePrice,
            priceCurrency: 'AED',
            availability: 'https://schema.org/InStock',
            url: `${SITE_URL}${path}`,
          },
        }
        : {}),
    },
  };
}

export interface CourseListItemLike {
  name: string;
  slug: string;
}

/**
 * Google's only live rich result for Course markup is the "Course list" carousel
 * (per Search Central's current Course docs), which requires ItemList+Carousel
 * markup with 3+ courses on a listing page — a lone `Course` node per detail page
 * (courseSchema above) is not eligible for it on its own. This is meant to run on
 * the /courses listing page, alongside breadcrumbSchema.
 */
export function courseListSchema(courses: CourseListItemLike[], pathPrefix = '/courses'): ItemList {
  return {
    '@type': 'ItemList',
    itemListElement: courses.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      url: `${SITE_URL}${pathPrefix}/${c.slug}`,
      name: c.name,
    })),
  };
}

export interface OfferCatalogCourseLike {
  name: string;
  slug: string;
  coursePrice?: string | null;
}

/**
 * Lists the course catalog as an Organization-level `hasOfferCatalog` — the
 * schema.org-documented way for a business to describe its services/products
 * from its own Organization node, independent of each course's own `Course`
 * page schema. Also the only place a course's price (when the CMS has one)
 * surfaces as machine-readable `Offer` data outside that course's own page.
 */
export function courseOfferCatalog(courses: OfferCatalogCourseLike[]): OfferCatalog {
  return {
    '@type': 'OfferCatalog',
    name: 'Orbit Training Center Course Catalog',
    itemListElement: courses.map((c) => ({
      '@type': 'Offer',
      url: `${SITE_URL}/courses/${c.slug}`,
      itemOffered: { '@type': 'Course', name: c.name, url: `${SITE_URL}/courses/${c.slug}` },
      ...(c.coursePrice ? { price: c.coursePrice, priceCurrency: 'AED' } : {}),
    })),
  };
}

export function faqSchema(faqs: FaqLike[] | null | undefined): FAQPage | null {
  if (!faqs?.length) return null;
  return {
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: { '@type': 'Answer', text: toPlainText(f.answer) },
    })),
  };
}

export function personSchema(trainer: TrainerLike): Person {
  return {
    '@type': 'Person',
    name: trainer.name,
    jobTitle: trainer.title || undefined,
    description: trainer.bio || undefined,
    image: trainer.photo?.url || undefined,
    url: `${SITE_URL}/trainers/${trainer.slug}`,
    worksFor: { '@type': 'EducationalOrganization', name: ORG_NAME, url: SITE_URL },
  };
}

export function localBusinessSchema(biz: BusinessInfo = DEFAULT_BUSINESS): LocalBusiness {
  return {
    '@type': 'LocalBusiness',
    '@id': `${SITE_URL}/#localbusiness`,
    name: ORG_NAME,
    url: SITE_URL,
    image: `${SITE_URL}/logo.png`,
    telephone: biz.phone,
    email: biz.email,
    priceRange: '$$',
    address: postalAddress(biz),
    // Google's Local Business features (map pack, local rich results) key off
    // this type, so opening hours belong here too, not only on the org node.
    ...geoAndHours(biz),
    sameAs: socialLinks(biz).map((l) => l.url),
  };
}

type JsonLdNode = EducationalOrganization | WebSite | BreadcrumbList | Course | FAQPage | Person | LocalBusiness | ItemList;

interface JsonLdGraph {
  '@context': 'https://schema.org';
  '@graph': JsonLdNode[];
}

/** Builds the single <script type="application/ld+json"> graph for a page. */
export function buildJsonLd(nodes: Array<JsonLdNode | null | undefined | false>): JsonLdGraph {
  return {
    '@context': 'https://schema.org',
    '@graph': nodes.filter((n): n is JsonLdNode => Boolean(n)),
  };
}
