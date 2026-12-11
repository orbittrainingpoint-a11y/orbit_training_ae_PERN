import { useEffect, useState } from 'react';
import { api } from '../lib/api';

const TYPE_LABELS = {
  whatsapp: 'WhatsApp Clicks',
  call: 'Call Clicks',
  cta_click: 'Enroll / Demo Clicks',
  job_apply: 'Job Apply Clicks',
};

const RANGES = [7, 30, 90];

export default function Analytics() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get(`/api/events/summary?days=${days}`).then(setData);
  }, [days]);

  return (
    <div>
      <div className="page-header">
        <h2>Analytics</h2>
        <div style={{ display: 'flex', gap: 8 }}>
          {RANGES.map((d) => (
            <button
              key={d}
              type="button"
              className="btn"
              style={{ opacity: days === d ? 1 : 0.5 }}
              onClick={() => setDays(d)}
            >
              {d}d
            </button>
          ))}
        </div>
      </div>

      {!data ? (
        <p>Loading…</p>
      ) : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 20 }}>
            <StatCard label={`Total clicks (${days}d)`} value={data.total} />
            {Object.keys(TYPE_LABELS).map((type) => (
              <StatCard key={type} label={TYPE_LABELS[type]} value={data.byType[type] || 0} />
            ))}
          </div>

          <div className="card">
            <h4 style={{ marginTop: 0 }}>Top courses by click activity</h4>
            {data.topCourses.length === 0 ? (
              <p className="hint">No course-linked clicks yet.</p>
            ) : (
              <table>
                <thead><tr><th>Course</th><th>Clicks</th></tr></thead>
                <tbody>
                  {data.topCourses.map((c) => (
                    <tr key={c.slug}>
                      <td>{c.name}</td>
                      <td>{c.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div className="card">
            <h4 style={{ marginTop: 0 }}>Clicks per day</h4>
            <table>
              <thead><tr><th>Date</th><th>Clicks</th></tr></thead>
              <tbody>
                {Object.entries(data.byDay).sort((a, b) => b[0].localeCompare(a[0])).map(([day, count]) => (
                  <tr key={day}>
                    <td>{day}</td>
                    <td>{count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

function StatCard({ label, value }) {
  return (
    <div className="card">
      <div style={{ fontSize: 28, fontWeight: 700 }}>{value}</div>
      <div style={{ color: 'var(--muted)', fontSize: 13 }}>{label}</div>
    </div>
  );
}
