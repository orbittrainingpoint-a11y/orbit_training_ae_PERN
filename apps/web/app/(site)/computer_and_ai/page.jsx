import PostSectionIndex, { sectionMetadata } from '../../../components/PostSectionIndex';

export const revalidate = 3600;
export const metadata = sectionMetadata('computer_and_ai');

export default function SectionIndexPage() {
  return <PostSectionIndex section="computer_and_ai" />;
}
