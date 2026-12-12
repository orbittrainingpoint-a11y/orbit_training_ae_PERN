import { makeBlogPostPage } from '../../../../lib/blogPostPage';

// Old WordPress "computer_and_ai" news section, kept at its original /computer_and_ai/<slug> URLs.
const page = makeBlogPostPage('computer_and_ai');

export const revalidate = 3600;
export const generateStaticParams = page.generateStaticParams;
export const generateMetadata = page.generateMetadata;
export default page.BlogPostPage;
