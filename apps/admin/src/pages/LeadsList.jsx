import { useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api';

const STATUSES = [
  { value: 'NEW', label: 'New', color: '#2563eb' },
  { value: 'CONTACTED', label: 'Contacted', color: '#d97706' },
  { value: 'DEMO_BOOKED', label: 'Demo booked', color: '#7c3aed' },
  { value: 'ENROLLED', label: 'Enrolled', color: '#16a34a' },
  { value: 'LOST', label: 'Lost', color: '#6b7280' },
];
const STATUS_LABEL = Object.fromEntries(STATUSES.map((s) => [s.value, s.label]));

function fmtDate(value) {
  return value ? new Date(value).toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' }) : '';
}

function fmtDateTime(value) {
  return value ? new Date(value).toLocaleString(undefined, { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
}

function waLink(phone) {
  const digits = (phone || '').replace(/\D/g, '');
  return digits ? `https://wa.me/${digits}` : null;
}

export default function LeadsList() {
  const [items, setItems] = useState(null);
  const [filter, setFilter] = useState('ALL');
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [editingNotes, setEditingNotes] = useState({});

  useEffect(() => {
    api.get('/api/leads').then(setItems).catch((err) => setError(err.message));
  }, []);

  const counts = useMemo(() => {
    const c = { ALL: items?.length || 0 };
    for (const s of STATUSES) c[s.value] = 0;
    for (const l of items || []) c[l.status || 'NEW'] = (c[l.status || 'NEW'] || 0) + 1;
    return c;
  }, [items]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (items || []).filter((l) => {
      if (filter !== 'ALL' && (l.status || 'NEW') !== filter) return false;
      if (!q) return true;
      return [l.name, l.email, l.phone, l.course?.name, l.source, l.message, l.notes]
        .some((v) => v && v.toLowerCase().includes(q));
    });
  }, [items, filter, query]);

  async function update(id, patch) {
    const prev = items;
    setItems((list) => list.map((l) => (l.id === id ? { ...l, ...patch } : l)));
    setError('');
    try {
      await api.patch(`/api/leads/${id}`, patch);
    } catch (err) {
      setItems(prev);
      setError(`Could not save: ${err.message}`);
    }
  }

  function saveNotes(id) {
    const notes = editingNotes[id];
    setEditingNotes(({ [id]: _, ...rest }) => rest);
    update(id, { notes });
  }

  function exportCsv() {
    const header = ['Name', 'Email', 'Phone', 'Course', 'Preferred Demo Date', 'Status', 'Notes', 'Message', 'Source', 'Page URL', 'Referrer Type', 'UTM Source', 'UTM Medium', 'UTM Campaign', 'Submitted At'];
    const rows = visible.map((l) => [
      l.name, l.email, l.phone, l.course?.name || '',
      fmtDate(l.preferredDate), STATUS_LABEL[l.status || 'NEW'], l.notes, l.message,
      l.source, l.pageUrl, l.referrerType, l.utmSource, l.utmMedium, l.utmCampaign, l.createdAt,
    ]);
    const csv = [header, ...rows].map((r) => r.map((v) => `"${(v ?? '').toString().replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([`﻿${csv}`], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `leads-${filter.toLowerCase()}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const tabs = [{ value: 'ALL', label: 'All' }, ...STATUSES];

  return (
    <div>
      <div className="page-header">
        <h2>Leads</h2>
        {items && <button className="btn" onClick={exportCsv}>Export CSV ({visible.length})</button>}
      </div>

      {error && <div className="error-text" style={{ marginBottom: 12 }}>{error}</div>}

      {!items ? (
        <p>Loading…</p>
      ) : (
        <>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
            {tabs.map((t) => (
              <button
                key={t.value}
                type="button"
                className="btn"
                onClick={() => setFilter(t.value)}
                style={{ opacity: filter === t.value ? 1 : 0.55 }}
              >
                {t.label} ({counts[t.value] || 0})
              </button>
            ))}
            <input
              type="search"
              placeholder="Search name, phone, course, notes…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              style={{ flex: '1 1 220px', minWidth: 200 }}
            />
          </div>

          <table>
            <thead>
              <tr>
                <th>Submitted</th><th>Name / contact</th><th>Course</th><th>Demo date</th>
                <th>Status</th><th>Notes</th><th>Source</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((l) => {
                const status = l.status || 'NEW';
                const color = STATUSES.find((s) => s.value === status)?.color;
                const wa = waLink(l.phone);
                const notesDraft = editingNotes[l.id];
                return (
                  <tr key={l.id}>
                    <td style={{ whiteSpace: 'nowrap' }}>{fmtDateTime(l.createdAt)}</td>
                    <td>
                      <strong>{l.name}</strong>
                      {l.phone && (
                        <div>
                          <a href={`tel:${l.phone}`}>{l.phone}</a>
                          {wa && <> · <a href={wa} target="_blank" rel="noopener noreferrer">WhatsApp</a></>}
                        </div>
                      )}
                      {l.email && <div><a href={`mailto:${l.email}`}>{l.email}</a></div>}
                      {l.message && <div className="hint" style={{ maxWidth: 260 }}>“{l.message}”</div>}
                    </td>
                    <td>{l.course?.name || '—'}</td>
                    <td style={{ whiteSpace: 'nowrap', fontWeight: l.preferredDate ? 600 : 400 }}>
                      {l.preferredDate ? fmtDate(l.preferredDate) : '—'}
                    </td>
                    <td>
                      <select
                        value={status}
                        onChange={(e) => update(l.id, { status: e.target.value })}
                        style={{ borderLeft: `4px solid ${color}` }}
                      >
                        {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                      </select>
                    </td>
                    <td style={{ minWidth: 180 }}>
                      {notesDraft !== undefined ? (
                        <>
                          <textarea
                            rows={2}
                            value={notesDraft}
                            onChange={(e) => setEditingNotes((n) => ({ ...n, [l.id]: e.target.value }))}
                            style={{ width: '100%' }}
                          />
                          <button type="button" className="btn" onClick={() => saveNotes(l.id)}>Save</button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setEditingNotes((n) => ({ ...n, [l.id]: l.notes || '' }))}
                          style={{ background: 'none', border: 0, padding: 0, textAlign: 'left', cursor: 'pointer', color: 'inherit' }}
                          title="Click to edit notes"
                        >
                          {l.notes || <span className="hint">+ Add note</span>}
                        </button>
                      )}
                    </td>
                    <td>
                      {l.source || '—'}
                      {l.pageUrl && (
                        <div style={{ maxWidth: 260, wordBreak: 'break-all' }}>
                          <a href={l.pageUrl} target="_blank" rel="noopener noreferrer" title={l.pageUrl}>
                            {(() => { try { const u = new URL(l.pageUrl); return u.pathname + u.search; } catch { return l.pageUrl; } })()}
                          </a>
                        </div>
                      )}
                      {l.referrerType && <div className="hint">via {l.referrerType}</div>}
                      {l.utmSource && <div className="hint">utm: {[l.utmSource, l.utmMedium, l.utmCampaign].filter(Boolean).join(' / ')}</div>}
                    </td>
                  </tr>
                );
              })}
              {visible.length === 0 && (
                <tr><td colSpan={7} className="hint">No leads match this filter.</td></tr>
              )}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}
