import { useState } from 'react';
import { api, API_URL } from '../lib/api';

export function TextField({ label, value, onChange, hint, type = 'text' }) {
  return (
    <div className="field">
      <label>{label}</label>
      <input type={type} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />
      {hint && <div className="hint">{hint}</div>}
    </div>
  );
}

export function TextareaField({ label, value, onChange, hint, rows = 4 }) {
  return (
    <div className="field">
      <label>{label}</label>
      <textarea rows={rows} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />
      {hint && <div className="hint">{hint}</div>}
    </div>
  );
}

/** Raw-HTML body editor. Swap for TipTap/another WYSIWYG later without changing callers. */
export function RichTextField({ label, value, onChange, hint }) {
  return (
    <div className="field">
      <label>{label}</label>
      <textarea rows={10} value={value ?? ''} onChange={(e) => onChange(e.target.value)} style={{ fontFamily: 'monospace', fontSize: 13 }} />
      {hint && <div className="hint">{hint || 'HTML is stored as-is and rendered on the live site.'}</div>}
    </div>
  );
}

export function SelectField({ label, value, onChange, options, hint }) {
  return (
    <div className="field">
      <label>{label}</label>
      <select value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
        <option value="">—</option>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
      {hint && <div className="hint">{hint}</div>}
    </div>
  );
}

export function CheckboxField({ label, checked, onChange }) {
  return (
    <div className="field inline-checkbox">
      <input type="checkbox" checked={!!checked} onChange={(e) => onChange(e.target.checked)} />
      <label style={{ margin: 0 }}>{label}</label>
    </div>
  );
}

/**
 * Generic ordered repeater — the ACF-equivalent "repeater field". Pass the
 * shape of each row via `renderRow` and an empty-row factory via `emptyRow`.
 */
export function RepeaterField({ label, items, onChange, emptyRow, renderRow, itemLabel = 'Item' }) {
  function update(index, patch) {
    const next = items.map((it, i) => (i === index ? { ...it, ...patch } : it));
    onChange(next);
  }
  function remove(index) {
    onChange(items.filter((_, i) => i !== index));
  }
  function add() {
    onChange([...items, emptyRow()]);
  }
  function move(index, dir) {
    const target = index + dir;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }

  return (
    <div className="field">
      <label>{label}</label>
      {items.map((item, i) => (
        <div className="repeater-item" key={i}>
          <div className="repeater-item-header">
            <span>{itemLabel} #{i + 1}</span>
            <div>
              <button type="button" className="btn secondary" onClick={() => move(i, -1)} style={{ marginRight: 6 }}>↑</button>
              <button type="button" className="btn secondary" onClick={() => move(i, 1)} style={{ marginRight: 6 }}>↓</button>
              <button type="button" className="btn danger" onClick={() => remove(i)}>Remove</button>
            </div>
          </div>
          {renderRow(item, (patch) => update(i, patch))}
        </div>
      ))}
      <button type="button" className="btn secondary" onClick={add}>+ Add {itemLabel}</button>
    </div>
  );
}

/**
 * Generic relationship picker — search-and-add against any list of
 * { id, label } options, backing both the trainers and related-courses pickers.
 */
export function RelationshipField({ label, selectedIds, onChange, options, hint }) {
  const [query, setQuery] = useState('');
  const selected = options.filter((o) => selectedIds.includes(o.id));
  const matches = query
    ? options.filter((o) => o.label.toLowerCase().includes(query.toLowerCase()) && !selectedIds.includes(o.id)).slice(0, 8)
    : [];

  function add(id) {
    onChange([...selectedIds, id]);
    setQuery('');
  }
  function removeId(id) {
    onChange(selectedIds.filter((x) => x !== id));
  }

  return (
    <div className="field">
      <label>{label}</label>
      <input type="text" placeholder="Search to add…" value={query} onChange={(e) => setQuery(e.target.value)} />
      {matches.length > 0 && (
        <div className="card" style={{ marginTop: 6, padding: 8 }}>
          {matches.map((m) => (
            <div key={m.id} style={{ padding: '4px 6px', cursor: 'pointer' }} onClick={() => add(m.id)}>
              {m.label}
            </div>
          ))}
        </div>
      )}
      <div className="relationship-list">
        {selected.map((s) => (
          <span className="relationship-chip" key={s.id}>
            {s.label}
            <button type="button" onClick={() => removeId(s.id)}>&times;</button>
          </span>
        ))}
      </div>
      {hint && <div className="hint">{hint}</div>}
    </div>
  );
}

/** Upload-or-pick media field, storing a Media id. */
export function MediaField({ label, mediaId, media, onChange }) {
  const [uploading, setUploading] = useState(false);
  const current = media && mediaId ? media.find((m) => m.id === mediaId) : null;

  async function handleFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const created = await api.upload('/api/media', formData);
      onChange(created.id, created);
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="field">
      <label>{label}</label>
      {current && (
        <div style={{ marginBottom: 8 }}>
          <img src={current.url} alt={current.altText || ''} style={{ maxWidth: 160, borderRadius: 6, display: 'block' }} />
        </div>
      )}
      <input type="file" accept="image/*" onChange={handleFile} disabled={uploading} />
      {uploading && <div className="hint">Uploading…</div>}
      {current && (
        <button type="button" className="btn secondary" style={{ marginTop: 8 }} onClick={() => onChange(null, null)}>
          Remove image
        </button>
      )}
    </div>
  );
}

export { API_URL };
