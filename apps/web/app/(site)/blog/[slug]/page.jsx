import { makeBlogPostPage } from '../../../../lib/blogPostPage';

// Shared with the WordPress news-section routes (/software, /news, ...) — see lib/blogPostPage.
const page = makeBlogPostPage(null);

export const revalidate = 3600;
export const generateStaticParams = page.generateStaticParams;
export const generateMetadata = page.generateMetadata;
export default page.BlogPostPage;
