import Link from 'next/link';
import CategoryCoursesPage from '../../../components/CategoryCoursesPage';
import { pageOpenGraph } from '../../../lib/seo';

export const revalidate = 3600;

export const metadata = {
  title: { absolute: 'Engineering & BIM Courses in Dubai | Orbit Training Center' },
  description: 'Engineering & BIM courses in Dubai: AutoCAD, Revit, ETABS, STAAD Pro, Navisworks, Primavera and more. In person or online, with a free demo class.',
  alternates: { canonical: '/engineering-courses' },
  openGraph: pageOpenGraph({ url: '/engineering-courses' }),
};

export default function EngineeringCoursesPage() {
  return (
    <CategoryCoursesPage
      categorySlugs={["engineering-courses", "bim-programs", "architecture-and-engineering"]}
      path="/engineering-courses"
      breadcrumbName="Engineering Courses"
      heroEyebrow="Engineering & BIM"
      heroTitle="Engineering Courses in Dubai"
      heroSubtitle="Engineering courses at Orbit Training Center are hands-on AutoCAD, Revit, structural analysis and BIM coordination programmes, taught in person in Dubai or live online."
    >
      <h2>Which engineering course should you start with?</h2>
      <p>
        Engineering courses at Orbit Training Center teach the software used on real UAE projects, from 2D drafting to
        full BIM coordination. Most learners start with the <Link href="/courses/autocad-training-course-in-dubai-4">AutoCAD course</Link>,
        then move to Revit for 3D building models: architects take <Link href="/courses/revit-architecture-training-course-dubai">Revit Architecture</Link>,
        and building-services engineers take <Link href="/courses/revit-mep-training-course-in-dubai">Revit MEP</Link>.
      </p>
      <h2>Structural, civil and BIM coordination training</h2>
      <p>
        Structural engineers in Dubai typically learn analysis and design software such as <Link href="/courses/etabs-structure-course-training-in-dubai">ETABS</Link> and{' '}
        <Link href="/courses/staad-pro-course">STAAD Pro</Link>, while civil and infrastructure teams use{' '}
        <Link href="/courses/autocad-civil-3d-training-course-in-dubai">Civil 3D</Link>. For model coordination and clash detection,
        the <Link href="/courses/navisworks-course">Navisworks course</Link> and the <Link href="/courses/bim-manager-training-program">BIM Manager programme</Link>{' '}
        follow ISO 19650 workflows required on Dubai Municipality BIM projects.
      </p>
      <h2>Planning, quantity surveying and specialist tools</h2>
      <p>
        Project planners schedule work in <Link href="/courses/primavera-course-in-dubai-2">Primavera P6</Link>, quantity surveyors take the{' '}
        <Link href="/courses/quantity-surveying-course">quantity surveying course</Link>, and specialists add GIS with{' '}
        <Link href="/courses/esri-arcgis-course">ESRI ArcGIS</Link> or lighting design with <Link href="/courses/dialux-course-in-dubai">DIALux</Link>.
        Every course is instructor-led, project-based and available in person in Dubai or live online, with a free demo before you enrol.
      </p>
      <h2>Who are these engineering courses for?</h2>
      <ul>
        <li>Fresh civil, mechanical, electrical and architecture graduates who need job-ready software skills.</li>
        <li>Working engineers and draughtspersons moving from 2D drafting to 3D modelling and BIM.</li>
        <li>Site and project staff who read, check and coordinate models produced by consultants.</li>
      </ul>
      <p>
        No previous software experience is needed for the foundation courses; the advanced tracks assume you already use the
        basic tools at work. With 60+ engineering and BIM courses to choose from, our advisors help you pick the right order.
      </p>
      <h2>How long do the courses take, and what certificate do you get?</h2>
      <p>
        Most engineering courses run between 20 and 40 hours, in weekday, evening or weekend batches, so you can train
        without leaving your job. Classes are small, every session is built around drawings and models from real Dubai and
        GCC projects, and you keep your practice files after the course. Learners who complete the course and the final
        project receive a KHDA-approved certificate from Orbit Training Center, and selected Autodesk courses also prepare
        you for the vendor&apos;s own certification exams.
      </p>
      <h2>What jobs do these skills lead to in the UAE?</h2>
      <p>
        Employers in Dubai and Abu Dhabi regularly advertise for CAD draughtspersons, BIM modellers and coordinators,
        structural design engineers, MEP design engineers, planning engineers and quantity surveyors, and most job adverts
        list specific software by name. Matching your training to those adverts is the quickest route to interviews, so our
        advisors can review your CV and suggest the right sequence of courses before you enrol.
      </p>
    </CategoryCoursesPage>
  );
}
