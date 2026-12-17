import CourseHubPage, { hubMetadata, hubParams } from '../../../../components/CourseHubPage';

const PARENT = 'computer-and-it-training';

export const revalidate = 3600;
export const dynamicParams = false;
export const generateStaticParams = () => hubParams(PARENT);
export const generateMetadata = async ({ params }) => hubMetadata(PARENT, (await params).hub);

export default async function HubPage({ params }) {
  return <CourseHubPage parent={PARENT} slug={(await params).hub} />;
}
