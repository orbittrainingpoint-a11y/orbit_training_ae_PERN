import { makeBlogPostPage } from '../../../../lib/blogPostPage';

// Old WordPress "technology" news section, kept at its original /technology/<slug> URLs.
const page = makeBlogPostPage('technology');

export const revalidate = 3600;
export const generateStaticParams = page.generateStaticParams;
export const generateMetadata = page.generateMetadata;
export default page.BlogPostPage;
