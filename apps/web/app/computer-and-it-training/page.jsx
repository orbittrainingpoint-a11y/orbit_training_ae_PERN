import CategoryCoursesPage from '../../components/CategoryCoursesPage';
import { pageOpenGraph } from '../../lib/seo';

export const revalidate = 3600;

export const metadata = {
  title: 'Computer & IT Training Courses in Dubai',
  description: 'Browse all Computer & IT training courses at Orbit Training Center, Dubai — networking, cloud, programming, and office productivity. In-person and online.',
  alternates: { canonical: '/computer-and-it-training' },
  openGraph: pageOpenGraph({ url: '/computer-and-it-training' }),
};

export default function ComputerAndItTrainingPage() {
  return (
    <CategoryCoursesPage
      categorySlug="computer-and-it"
      path="/computer-and-it-training"
      breadcrumbName="Computer & IT Training"
      heroEyebrow="Computer & IT"
      heroTitle="Computer & IT Training Courses in Dubai"
      heroSubtitle="Practical, project-based networking, cloud, programming, and productivity training — in-person and online, with free demo sessions."
    />
  );
}
