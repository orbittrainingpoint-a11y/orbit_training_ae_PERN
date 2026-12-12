import { makeBlogPostPage } from '../../../../lib/blogPostPage';

// Old WordPress "news" news section, kept at its original /news/<slug> URLs.
const page = makeBlogPostPage('news');

export const revalidate = 3600;
export const generateStaticParams = page.generateStaticParams;
export const generateMetadata = page.generateMetadata;
export default page.BlogPostPage;
