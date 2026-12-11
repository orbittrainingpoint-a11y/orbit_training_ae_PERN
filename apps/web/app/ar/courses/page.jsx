import Link from 'next/link';
import { IBM_Plex_Sans_Arabic } from 'next/font/google';
import { getCourses, getCourseTranslations } from '../../../lib/api';
import { buildJsonLd, breadcrumbSchema, pageOpenGraph } from '../../../lib/seo';
import JsonLd from '../../../components/JsonLd';

/**
 * Arabic course hub (/ar/courses): the one page that links every Arabic course page, grouped by
 * category. Before it existed, each Arabic page was reachable only from its English twin.
 */

const arabicFont = IBM_Plex_Sans_Arabic({ subsets: ['arabic'], weight: ['400', '500', '600'], display: 'swap' });

export const revalidate = 3600;

export const metadata = {
  title: { absolute: 'دورات تدريبية في دبي باللغة العربية | مركز أوربت للتدريب' },
  description: 'تصفّح جميع الدورات التدريبية باللغة العربية في مركز أوربت للتدريب في دبي: أوتوكاد، ريفيت، BIM، بريمافيرا، باور بي آي، بايثون، التسويق الرقمي والمزيد — حضورياً أو أونلاين بشهادة معتمدة.',
  alternates: {
    canonical: '/ar/courses',
    languages: { en: '/courses', ar: '/ar/courses', 'x-default': '/courses' },
  },
  openGraph: pageOpenGraph({ url: '/ar/courses', locale: 'ar_AE' }),
};

const CATEGORY_AR = {
  'engineering-courses': 'الدورات الهندسية',
  'architecture-and-engineering': 'العمارة والهندسة',
  'bim-programs': 'برامج نمذجة معلومات البناء (BIM)',
  'designing-and-modelling': 'التصميم والنمذجة ثلاثية الأبعاد',
  'computer-and-it': 'الحاسوب وتقنية المعلومات',
  'professional-development': 'التطوير المهني',
  technology: 'التكنولوجيا',
};

export default async function ArabicCoursesHub() {
  const [rows, courses] = await Promise.all([
    getCourseTranslations('ar').catch(() => []),
    getCourses().catch(() => []),
  ]);
  const categoryBySlug = Object.fromEntries((courses || []).map((c) => [c.slug, c.category]));

  // Group Arabic pages by their English course's category (stable order, "other" last).
  const groups = new Map();
  for (const r of rows || []) {
    const cat = categoryBySlug[r.slug];
    const key = cat?.slug && CATEGORY_AR[cat.slug] ? cat.slug : 'other';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(r);
  }
  const ordered = [...Object.keys(CATEGORY_AR), 'other'].filter((k) => groups.has(k));

  const jsonLd = buildJsonLd([
    breadcrumbSchema([
      { name: 'الرئيسية', path: '/' },
      { name: 'الدورات باللغة العربية', path: '/ar/courses' },
    ]),
  ]);

  return (
    <main lang="ar" dir="rtl" className={`pb-16 ${arabicFont.className}`}>
      <JsonLd data={jsonLd} />

      <section className="relative overflow-hidden border-b border-secondary/25">
        <div className="absolute inset-0 bg-grid-fade pointer-events-none" />
        <div className="container-boxed relative py-14 lg:py-16 max-w-3xl">
          <nav className="flex items-center gap-2 text-xs text-neutral mb-6">
            <Link href="/" className="hover:text-accent transition-colors">الرئيسية</Link>
            <span className="text-secondary">/</span>
            <span>الدورات باللغة العربية</span>
            <span className="text-secondary">/</span>
            <Link href="/courses" hrefLang="en" lang="en" className="hover:text-accent transition-colors">English</Link>
          </nav>
          <h1 className="text-3xl lg:text-4xl font-semibold leading-snug">دورات تدريبية في دبي باللغة العربية</h1>
          <p className="mt-5 text-neutral text-lg leading-loose">
            مركز أوربت للتدريب في دبي هو معهد تدريب معتمد من هيئة المعرفة والتنمية البشرية (KHDA) يقدّم {rows?.length || ''} دورة
            مهنية بصفحات عربية كاملة، تشمل برامج الهندسة ونمذجة معلومات البناء والتصميم وتقنية المعلومات وتحليل البيانات والتسويق الرقمي.
            جميع الدورات عملية بإشراف مدربين محترفين، وتُقدَّم حضورياً في دبي أو أونلاين بشكل مباشر، مع شهادة إتمام معتمدة.
          </p>
        </div>
      </section>

      <div className="container-boxed py-12 space-y-14">
        {ordered.map((key) => (
          <section key={key}>
            <h2 className="text-2xl font-semibold mb-6">
              {key === 'other' ? 'دورات أخرى' : CATEGORY_AR[key]}
            </h2>
            <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {groups.get(key).map((r) => (
                <li key={r.slug}>
                  <Link href={`/ar/courses/${r.slug}`} className="surface-card block px-5 py-4 hover:border-accent/40 transition-colors">
                    {r.name}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}

        <section className="max-w-3xl">
          <h2 className="text-2xl font-semibold mb-5">لماذا تتدرّب في مركز أوربت للتدريب؟</h2>
          <ul className="space-y-3 text-neutral leading-loose list-disc pe-5">
            <li>مركز تدريب معتمد من هيئة المعرفة والتنمية البشرية (KHDA) في دبي.</li>
            <li>تدريب عملي على مشاريع حقيقية بإشراف مدربين ذوي خبرة في السوق الإماراتي.</li>
            <li>مرونة في المواعيد: دروس صباحية ومسائية وفي عطلة نهاية الأسبوع، حضورياً أو أونلاين.</li>
            <li>جلسة تجريبية مجانية قبل التسجيل للتعرّف على المدرب والمنهج.</li>
          </ul>
        </section>

        <section className="max-w-3xl">
          <h2 className="text-2xl font-semibold mb-5">كيف تختار الدورة المناسبة لك؟</h2>
          <p className="text-neutral leading-loose">
            ابدأ بالمجال الذي تعمل فيه أو تريد الانتقال إليه: المهندسون والمعماريون عادةً يبدأون بدورة أوتوكاد ثم ريفيت ونمذجة معلومات البناء،
            ومديرو المشاريع يختارون بريمافيرا، ومحللو البيانات يبدأون بإكسل المتقدم ثم باور بي آي أو بايثون. إذا لم تكن متأكداً، احجز جلسة
            تجريبية مجانية وسيساعدك فريقنا على اختيار المسار الأنسب لأهدافك المهنية.
          </p>
        </section>

        <section className="max-w-3xl">
          <h2 className="text-2xl font-semibold mb-5">كيف تُقدَّم الدورات وما الشهادة التي تحصل عليها؟</h2>
          <p className="text-neutral leading-loose">
            تُقدَّم الدورات في مجموعات صغيرة يقودها مدربون يعملون في مجالاتهم، مع مواعيد صباحية ومسائية وفي عطلة نهاية الأسبوع. يمكنك الحضور
            في مركزنا في دبي أو الانضمام إلى الصف نفسه مباشرةً عبر الإنترنت. يعتمد التدريب على مشاريع عملية بدلاً من الشرح النظري فقط، ويحصل
            المتدرب عند إتمام الدورة على شهادة من مركز أوربت للتدريب معتمدة من هيئة المعرفة والتنمية البشرية، كما تُعِدّك بعض الدورات لاختبارات
            الشهادات العالمية مثل أوتوديسك وسيسكو وAWS.
          </p>
        </section>

        <section className="max-w-3xl">
          <h2 className="text-2xl font-semibold mb-5">هل يمكنني تجربة الدورة قبل التسجيل؟</h2>
          <p className="text-neutral leading-loose">
            نعم. تبدأ كل دورة بجلسة تجريبية مجانية تتعرّف فيها على المدرب والمنهج، وتسأل عن المواعيد والرسوم وفرص العمل بعد الدورة. وإذا كنت
            تفضّل الدراسة بالإنجليزية، يمكنك تصفّح <Link href="/courses" hrefLang="en" className="text-accent hover:underline">جميع الدورات باللغة الإنجليزية</Link>{' '}
            التي تضم أكثر من 130 دورة في الهندسة وتقنية المعلومات والتصميم والإدارة.
          </p>
        </section>
      </div>
    </main>
  );
}
