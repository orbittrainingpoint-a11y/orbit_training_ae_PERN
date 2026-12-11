import CategoryCoursesPage from '../../components/CategoryCoursesPage';
import { pageOpenGraph } from '../../lib/seo';

export const revalidate = 3600;

export const metadata = {
  title: 'Engineering Courses in Dubai | AutoCAD, Revit, BIM & More',
  description: 'Browse all Engineering & BIM training courses at Orbit Training Center, Dubai — AutoCAD, Revit, STAAD Pro, ETABS, Navisworks, and more. In-person and online.',
  alternates: { canonical: '/engineering-courses' },
  openGraph: pageOpenGraph({ url: '/engineering-courses' }),
};

export default function EngineeringCoursesPage() {
  return (
    <CategoryCoursesPage
      categorySlug="engineering-courses"
      path="/engineering-courses"
      breadcrumbName="Engineering Courses"
      heroEyebrow="Engineering & BIM"
      heroTitle="Engineering Courses in Dubai"
      heroSubtitle="Hands-on AutoCAD, Revit, structural analysis, and BIM coordination training — in-person and online, with free demo sessions."
    />
  );
}
