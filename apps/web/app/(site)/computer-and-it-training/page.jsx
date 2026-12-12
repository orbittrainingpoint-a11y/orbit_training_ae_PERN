import Link from 'next/link';
import CategoryCoursesPage from '../../../components/CategoryCoursesPage';
import { pageOpenGraph } from '../../../lib/seo';

export const revalidate = 3600;

export const metadata = {
  title: { absolute: 'Computer & IT Training Courses in Dubai | Orbit Training' },
  description: 'Computer & IT courses in Dubai: networking, cloud, programming, data analytics, design and office skills. In person or live online, with a free demo.',
  alternates: { canonical: '/computer-and-it-training' },
  openGraph: pageOpenGraph({ url: '/computer-and-it-training' }),
};

export default function ComputerAndItTrainingPage() {
  return (
    <CategoryCoursesPage
      categorySlugs={["computer-and-it", "designing-and-modelling", "professional-development"]}
      path="/computer-and-it-training"
      breadcrumbName="Computer & IT Training"
      heroEyebrow="Computer & IT"
      heroTitle="Computer & IT Training Courses in Dubai"
      heroSubtitle="Computer and IT courses at Orbit Training Center are practical, project-based programmes in networking, cloud, programming, data and design, in Dubai or live online."
    >
      <h2>Data, office and analytics skills</h2>
      <p>
        Computer and IT courses at Orbit Training Center cover the digital skills UAE employers ask for most. Office and finance
        professionals usually begin with <Link href="/courses/advance-excel-course-in-dubai">Advanced Excel</Link>, then build dashboards
        in <Link href="/courses/power-bi-course">Power BI</Link> or move into the full <Link href="/courses/data-analytics-training-course">data analytics course</Link>.
      </p>
      <h2>Programming and web development</h2>
      <p>
        New programmers start with the <Link href="/courses/python-course-in-dubai">Python course</Link> or the{' '}
        <Link href="/courses/website-development-course">web development course</Link>, and progress to frameworks such as{' '}
        <Link href="/courses/react-js-course-in-dubai">React JS</Link> and the <Link href="/courses/mern-stack-course-in-dubai">MERN stack</Link>.
      </p>
      <h2>Networking, security and cloud</h2>
      <p>
        IT support and network engineers prepare for Cisco certification with the <Link href="/courses/ccna-course-in-dubai">CCNA course</Link>,
        secure networks with <Link href="/courses/fortinet-fortigate-firewall-course-in-dubai">Fortinet FortiGate</Link>, and learn cloud servers on{' '}
        <Link href="/courses/aws-server-course-in-dubai">AWS</Link>.
      </p>
      <h2>Design and digital marketing</h2>
      <p>
        Creative and marketing teams take <Link href="/courses/graphic-design-training-in-dubai">graphic design</Link>,{' '}
        <Link href="/courses/figma-ui-ux-course-in-dubai">UI/UX design with Figma</Link>, the{' '}
        <Link href="/courses/digital-marketing-course">digital marketing course</Link> and{' '}
        <Link href="/courses/search-engine-optimization-training">SEO training</Link>. All courses run in person in Dubai or live online, with a free demo session first.
      </p>
      <h2>Who are these IT courses for?</h2>
      <ul>
        <li>Complete beginners who want a first job in IT, data or design.</li>
        <li>Professionals in finance, HR, sales and operations who need stronger digital skills in their current role.</li>
        <li>IT staff preparing for a vendor certification or a move into a more senior technical position.</li>
      </ul>
      <p>
        Each of our 55+ computer and IT course pages lists the entry level and any prerequisites, and our advisors can
        recommend a starting point after a short skills chat.
      </p>
      <h2>How are the classes run, and what certificate do you receive?</h2>
      <p>
        Classes are small and hands-on: you work on your own laptop or a lab machine, build real spreadsheets, dashboards,
        applications, network labs or design projects, and keep your work as a portfolio. Batches run on weekdays, evenings
        and weekends, in person at our Dubai centre or live online with the same trainer. On completion you receive a
        KHDA-approved certificate from Orbit Training Center, and certification-track courses such as CCNA and AWS include
        exam preparation and practice tests.
      </p>
      <h2>Which IT skills are most in demand in Dubai?</h2>
      <p>
        UAE job boards consistently list data analysis, cloud and network administration, cybersecurity, full-stack web
        development and digital marketing among the most requested skills. Pairing one technical course with a reporting or
        analytics course is a common way to stand out, for example networking with cloud, or Excel with a BI tool, because it
        shows employers you can both build systems and explain the results.
      </p>
    </CategoryCoursesPage>
  );
}
