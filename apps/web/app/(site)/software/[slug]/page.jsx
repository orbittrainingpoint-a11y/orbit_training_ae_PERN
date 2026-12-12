import { makeBlogPostPage } from '../../../../lib/blogPostPage';

// Old WordPress "software" news section, kept at its original /software/<slug> URLs.
const page = makeBlogPostPage('software');

export const revalidate = 3600;
export const generateStaticParams = page.generateStaticParams;
export const generateMetadata = page.generateMetadata;
export default page.BlogPostPage;
