import OrbitFacts, { hoursRange } from './OrbitFacts';
import JsonLd from './JsonLd';
import { getCourses } from '../lib/api';
import { getBusinessInfo } from '../lib/business';
import { buildJsonLd, faqSchema } from '../lib/seo';

// Answers built from live data only (course hours, address, opening hours, phone).
function quickAnswers(biz, courses) {
  const range = hoursRange(courses);
  return [
    range && {
      question: 'How long are the courses at Orbit Training Center?',
      answer: `Courses run from ${range[0]} to ${range[1]} hours of instructor-led training. Each course page lists its exact duration and modules.`,
    },
    {
      question: 'Can I study online or at weekends?',
      answer: 'Yes. Courses run in weekday, weekend and live-online batches, so you can train around work.',
    },
    {
      question: 'Where is Orbit Training Center?',
      answer: `At ${biz.street}, ${biz.locality}, Dubai${biz.opens && biz.closes ? `, open from ${biz.opens} to ${biz.closes}` : ''}.`,
    },
    {
      question: 'Do the courses include a certificate?',
      answer: 'Many courses include a KHDA-approved certificate. Each course page names the certificate issued on completion.',
    },
    {
      question: 'What are the course fees?',
      answer: `Fees depend on the course and the batch. Call or WhatsApp ${biz.phoneDisplay} for the current fee of the course you are interested in.`,
    },
    {
      question: 'How do I book a free demo class?',
      answer: `Call or WhatsApp ${biz.phoneDisplay}, or send the contact form, and the team will arrange a free demo session.`,
    },
  ].filter(Boolean);
}

/**
 * Self-loading publisher facts for pages that do not already fetch the course list and business
 * info. `faq` adds a short Q&A block with FAQPage markup — leave it off on pages that already
 * carry their own FAQPage, so a page never has two.
 */
export default async function OrbitFactsSection({ label, withTable = true, faq = true }) {
  const [biz, courses] = await Promise.all([getBusinessInfo(), getCourses().catch(() => [])]);
  const qa = faq ? quickAnswers(biz, courses || []) : [];
  return (
    <section className="container-boxed pb-12">
      {qa.length > 0 && <JsonLd data={buildJsonLd([faqSchema(qa)])} />}
      <OrbitFacts biz={biz} courses={courses || []} label={label} withTable={withTable} />
      {qa.length > 0 && (
        <div className="mt-6">
          {/* Not headings: the same questions appear on several pages. */}
          <p className="font-mono text-accent text-xs uppercase tracking-wide mb-3">Quick answers</p>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {qa.map((f) => (
              <details key={f.question} className="surface-card p-4">
                <summary className="cursor-pointer font-medium">{f.question}</summary>
                <p className="text-neutral text-sm mt-2">{f.answer}</p>
              </details>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
