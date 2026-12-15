import { getBusinessInfo } from '../lib/business';

const ROWS = [
  { day: 'Monday', timing: '10:00 AM – 09:00 PM', type: 'Batches', hours: '2 Hours Session' },
  { day: 'Wednesday', timing: '12:00 PM – 09:00 PM', type: 'One to one', hours: '2 Hours Session' },
  { day: 'Thursday', timing: '10:00 AM – 09:00 PM', type: 'One to one', hours: '2 Hours Session' },
  { day: 'Friday', timing: '12:00 PM – 09:00 PM', type: 'Private', hours: '2 Hours Session' },
  { day: 'Saturday', timing: '10:00 AM – 09:00 PM', type: 'Batches', hours: '2 Hours Session' },
  { day: 'Sunday', timing: '10:00 AM – 09:00 PM', type: 'One to one', hours: '2 Hours Session' },
];

export default async function ClassSchedule({ title }) {
  const biz = await getBusinessInfo();
  return (
    <section className="text-center">
      <div className="lbl text-left">FIG.04 — CLASS SCHEDULE</div>
      <span className="eyebrow">Timings</span>
      <h2 className="mt-5 text-2xl lg:text-3xl font-semibold mb-8">
        {title || <>Our Class <span className="text-accent">Schedule</span></>}
      </h2>
      <div className="surface-card overflow-x-auto">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="border-b border-secondary/30 text-neutral bg-white/[0.03]">
              <th className="py-4 px-5 text-left font-medium">Day</th>
              <th className="py-4 px-5 text-left font-medium">Timing</th>
              <th className="py-4 px-5 text-left font-medium">Classes Type</th>
              <th className="py-4 px-5 text-left font-medium">Class Hours</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((r) => (
              <tr key={r.day} className="border-b border-secondary/15 last:border-0 hover:bg-white/[0.03] transition-colors">
                <td className="py-3.5 px-5 text-left font-medium">{r.day}</td>
                <td className="py-3.5 px-5 text-left text-neutral font-mono">{r.timing}</td>
                <td className="py-3.5 px-5 text-left text-neutral">{r.type}</td>
                <td className="py-3.5 px-5 text-left text-neutral">{r.hours}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {/* Class times start later than the doors open; say so, or the two read as a contradiction. */}
      {biz.opens && biz.closes && (
        <p className="mt-4 text-sm text-neutral">
          These are class times. The centre itself is open every day from {biz.opens} to {biz.closes}.
        </p>
      )}
    </section>
  );
}
