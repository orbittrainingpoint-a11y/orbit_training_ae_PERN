import Link from 'next/link';

export const GOOGLE_REVIEWS_URL = 'https://www.google.com/maps/search/?api=1&query=Orbit+Training+Center+Al+Barsha+Dubai';

// Shortest and longest course, from the live course list ("30 Hours Training" → 30).
export function hoursRange(courses) {
  // Only values that are hours ("7 Specialisations" is not), and the top of a range ("120–200 Hours" → 200).
  const hs = (courses || []).filter((c) => /hour/i.test(c.hours || '')).flatMap((c) => (c.hours.match(/\d+/g) || []).map(Number)).filter((n) => n > 0);
  return hs.length ? [Math.min(...hs), Math.max(...hs)] : null;
}

/**
 * Who stands behind the page: a short publisher statement built only from facts the site
 * already publishes (KHDA approval, the address, trainer experience from the trainer
 * profiles, batch types, the live course count and hours) — no invented figures.
 * Rendered as a labelled paragraph, not a heading, so it adds no repeated heading site-wide.
 */
export default function OrbitFacts({ biz, courses, label = 'About Orbit Training Center', className = '', withTable = false }) {
  const count = Math.floor((courses || []).length / 10) * 10;
  const range = hoursRange(courses);
  const rows = [
    ['Location', `${biz.street}, ${biz.locality}, Dubai`],
    count ? ['Courses', `${count}+ instructor-led courses`] : null,
    range ? ['Course length', `${range[0]} to ${range[1]} hours`] : null,
    ['Batches', 'Weekday, weekend and live online'],
    biz.opens && biz.closes ? ['Opening hours', `${biz.opens} to ${biz.closes}`] : null,
    ['Phone / WhatsApp', biz.phoneDisplay],
  ].filter(Boolean);
  return (
    <div className={`surface-card p-6 ${className}`}>
      <p className="font-mono text-accent text-xs uppercase tracking-wide mb-3">{label}</p>
      <p className="text-sm text-neutral leading-relaxed">
        Orbit Training Center is a KHDA-approved training institute at {biz.street}, {biz.locality}, Dubai.
        {count ? ` It runs ${count}+ instructor-led courses` : ' It runs instructor-led courses'}
        {range ? `, from ${range[0]} to ${range[1]} hours long,` : ''} in weekday, weekend and live-online batches,
        taught by trainers with up to 15 years of industry and training experience
        (see <Link href="/trainers" className="text-accent hover:underline">our trainers</Link>).
        Each course page lists the certificate, the curriculum and the job roles the skill leads to in the UAE.
        For course fees and the next batch dates, call or WhatsApp {biz.phoneDisplay}, or read what past students
        say in our <a href={GOOGLE_REVIEWS_URL} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">Google reviews</a>.
      </p>
      {withTable && (
        <div className="mt-5 overflow-x-auto">
          <table className="w-full text-sm text-left border border-secondary/30">
            <caption className="sr-only">Orbit Training Center at a glance</caption>
            <tbody className="text-neutral">
              {rows.map(([k, v]) => (
                <tr key={k} className="border-t border-secondary/30 first:border-t-0">
                  <th scope="row" className="p-3 text-foreground font-medium w-40">{k}</th>
                  <td className="p-3">{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
