import Link from 'next/link';
import { IBM_Plex_Sans_Arabic } from 'next/font/google';
import { getCourses, getCourseTranslations } from '../../../lib/api';
import { buildJsonLd, breadcrumbSchema, courseListSchema, pageOpenGraph } from '../../../lib/seo';
import JsonLd from '../../../components/JsonLd';
import { CATEGORY_AR } from '../../../lib/arabic';
import { hoursRange, GOOGLE_REVIEWS_URL } from '../../../components/OrbitFacts';
import { getBusinessInfo, whatsappHref } from '../../../lib/business';
import TrackedLink from '../../../components/TrackedLink';

/**
 * Arabic course hub (/ar/courses): the one page that links every Arabic course page, grouped by
 * category. Before it existed, each Arabic page was reachable only from its English twin.
 */

const arabicFont = IBM_Plex_Sans_Arabic({ subsets: ['arabic'], weight: ['400', '500', '600'], display: 'swap' });

export const revalidate = 3600;

export const metadata = {
  title: { absolute: 'دورات تدريبية في دبي باللغة العربية | مركز أوربت للتدريب' },
  description: 'دورات تدريبية باللغة العربية في مركز أوربت للتدريب في دبي: أوتوكاد، ريفيت، BIM، بريمافيرا، باور بي آي، بايثون والمزيد، حضورياً أو أونلاين.',
  alternates: {
    canonical: '/ar/courses',
    languages: { en: '/courses', ar: '/ar/courses', 'x-default': '/courses' },
  },
  openGraph: pageOpenGraph({ url: '/ar/courses', locale: 'ar_AE' }),
};


export default async function ArabicCoursesHub() {
  const [rows, courses, biz] = await Promise.all([
    getCourseTranslations('ar').catch(() => []),
    getCourses().catch(() => []),
    getBusinessInfo(),
  ]);
  const range = hoursRange(courses);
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
    // Same Course-list ItemList as the English hub, pointing at the Arabic pages.
    (rows || []).length >= 3 && courseListSchema(rows.map((r) => ({ name: r.name, slug: r.slug })), '/ar/courses'),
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
          <section key={key} id={key} className="scroll-mt-24">
            <h2 className="text-2xl font-semibold mb-6">
              {key === 'other' ? 'دورات أخرى' : CATEGORY_AR[key]}
            </h2>
            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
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
        <section className="max-w-3xl">
          <h2 className="text-2xl font-semibold mb-5">كيف تتواصل مع مركز أوربت وتقرأ آراء المتدربين؟</h2>
          <p className="text-neutral leading-loose">
            للاستفسار عن الرسوم ومواعيد الدفعات وفرص العمل بعد الدورة، اتصل بنا أو راسلنا عبر واتساب على{' '}
            <TrackedLink type="whatsapp" label="courses_list_ar" href={whatsappHref(biz)} className="text-accent hover:underline" dir="ltr">{biz.phoneDisplay}</TrackedLink>، واقرأ تقييمات
            المتدربين السابقين على{' '}
            <a href={GOOGLE_REVIEWS_URL} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">مراجعات Google</a>.
          </p>
          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-sm text-right border border-secondary/30">
              <caption className="sr-only">مركز أوربت للتدريب في سطور</caption>
              <tbody className="text-neutral">
                <tr className="border-t border-secondary/30 first:border-t-0"><th scope="row" className="p-3 text-foreground font-medium w-40">العنوان</th><td className="p-3" dir="ltr">{biz.street}, {biz.locality}, Dubai</td></tr>
                {range && <tr className="border-t border-secondary/30"><th scope="row" className="p-3 text-foreground font-medium">مدة الدورات</th><td className="p-3">من {range[0]} إلى {range[1]} ساعة تدريب</td></tr>}
                <tr className="border-t border-secondary/30"><th scope="row" className="p-3 text-foreground font-medium">الدفعات</th><td className="p-3">صباحية ومسائية وفي عطلة نهاية الأسبوع، حضورياً أو أونلاين</td></tr>
                <tr className="border-t border-secondary/30"><th scope="row" className="p-3 text-foreground font-medium">ساعات العمل</th><td className="p-3" dir="ltr">{biz.opens} – {biz.closes}</td></tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}
