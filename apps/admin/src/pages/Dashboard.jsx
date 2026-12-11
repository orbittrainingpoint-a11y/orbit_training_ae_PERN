import { useEffect, useState } from 'react';
import { api } from '../lib/api';

export default function Dashboard() {
  const [counts, setCounts] = useState(null);

  useEffect(() => {
    Promise.all([
      api.get('/api/courses?all=1'),
      api.get('/api/blog-posts?all=1'),
      api.get('/api/jobs'),
      api.get('/api/leads'),
      api.get('/api/events/summary?days=7'),
    ]).then(([courses, posts, jobs, leads, events]) => {
      setCounts({
        courses: courses.length, posts: posts.length, jobs: jobs.length, leads: leads.length,
        whatsapp7d: events.byType.whatsapp || 0,
      });
    });
  }, []);

  return (
    <div>
      <div className="page-header"><h2>Dashboard</h2></div>
      {!counts ? (
        <p>Loading…</p>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 16 }}>
          <StatCard label="Courses" value={counts.courses} />
          <StatCard label="Blog Posts" value={counts.posts} />
          <StatCard label="Open Jobs" value={counts.jobs} />
          <StatCard label="Leads" value={counts.leads} />
          <StatCard label="WhatsApp Clicks (7d)" value={counts.whatsapp7d} />
        </div>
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
