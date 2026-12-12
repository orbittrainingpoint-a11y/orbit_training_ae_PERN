import PostSectionIndex, { sectionMetadata } from '../../../components/PostSectionIndex';

export const revalidate = 3600;
export const metadata = sectionMetadata('news');

export default function SectionIndexPage() {
  return <PostSectionIndex section="news" />;
}
