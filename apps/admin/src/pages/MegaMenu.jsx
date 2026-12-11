import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { TextField } from '../components/fields';

/**
 * Editor for the public site's "Courses" header mega-menu — columns of hand-picked
 * courses, stored as a Setting (`mega_menu_columns`) rather than a full generic menu
 * builder, since that's the only menu structure on the site that isn't already either
 * a flat static nav (Header/Footer) or DB-driven automatically (category links).
 */
export default function MegaMenu() {
  const [columns, setColumns] = useState(null);
  const [allCourses, setAllCourses] = useState([]);
  const [queries, setQueries] = useState({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    api.get('/api/courses?all=1').then(setAllCourses);
    api.get('/api/menu/mega-menu').then((data) => setColumns(data.columns || []));
  }, []);

  if (!columns) return <p>Loading…</p>;

  const bySlug = Object.fromEntries(allCourses.map((c) => [c.slug, c]));

  function updateColumn(index, patch) {
    setColumns((prev) => prev.map((c, i) => (i === index ? { ...c, ...patch } : c)));
  }

  function moveColumn(index, dir) {
    const target = index + dir;
    if (target < 0 || target >= columns.length) return;
    setColumns((prev) => {
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function removeColumn(index) {
    if (!confirm('Remove this column?')) return;
    setColumns((prev) => prev.filter((_, i) => i !== index));
  }

  function addColumn() {
    setColumns((prev) => [...prev, { label: 'New Column', slugs: [] }]);
  }

  function addCourseToColumn(colIndex, slug) {
    setColumns((prev) => prev.map((c, i) => (
      i === colIndex && !c.slugs.includes(slug) ? { ...c, slugs: [...c.slugs, slug] } : c
    )));
    setQueries((prev) => ({ ...prev, [colIndex]: '' }));
  }

  function removeCourseFromColumn(colIndex, slug) {
    setColumns((prev) => prev.map((c, i) => (
      i === colIndex ? { ...c, slugs: c.slugs.filter((s) => s !== slug) } : c
    )));
  }

  function moveCourseInColumn(colIndex, slugIndex, dir) {
    setColumns((prev) => prev.map((c, i) => {
      if (i !== colIndex) return c;
      const target = slugIndex + dir;
      if (target < 0 || target >= c.slugs.length) return c;
      const next = [...c.slugs];
      [next[slugIndex], next[target]] = [next[target], next[slugIndex]];
      return { ...c, slugs: next };
    }));
  }

  async function save() {
    setSaving(true);
    setMessage(null);
    try {
      await api.put('/api/menu/mega-menu', { columns });
      setMessage({ type: 'ok', text: 'Saved — live on the site now.' });
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h2>Courses Mega-Menu</h2>
        <button className="btn" type="button" onClick={addColumn}>+ Add column</button>
      </div>
      <p className="hint" style={{ marginBottom: 16 }}>
        Controls the columns and courses shown in the header&apos;s &quot;Courses&quot; dropdown on the
        live site. Columns with no matching published courses are hidden automatically.
      </p>

      {columns.map((col, colIndex) => {
        const query = queries[colIndex] || '';
        const matches = query
          ? allCourses
            .filter((c) => c.name.toLowerCase().includes(query.toLowerCase()) && !col.slugs.includes(c.slug))
            .slice(0, 8)
          : [];
        return (
          <div className="card" key={colIndex}>
            <div className="repeater-item-header" style={{ marginBottom: 10 }}>
              <span>Column #{colIndex + 1}</span>
              <div>
                <button type="button" className="btn secondary" onClick={() => moveColumn(colIndex, -1)} style={{ marginRight: 6 }}>↑</button>
                <button type="button" className="btn secondary" onClick={() => moveColumn(colIndex, 1)} style={{ marginRight: 6 }}>↓</button>
                <button type="button" className="btn danger" onClick={() => removeColumn(colIndex)}>Remove column</button>
              </div>
            </div>

            <TextField label="Column label" value={col.label} onChange={(v) => updateColumn(colIndex, { label: v })} />

            <div className="field">
              <label>Courses in this column</label>
              <div className="relationship-list" style={{ marginBottom: 8 }}>
                {col.slugs.map((slug, slugIndex) => {
                  const course = bySlug[slug];
                  return (
                    <span className="relationship-chip" key={slug}>
                      {course ? course.name : `⚠ missing: ${slug}`}
                      <button type="button" onClick={() => moveCourseInColumn(colIndex, slugIndex, -1)} title="Move up">↑</button>
                      <button type="button" onClick={() => moveCourseInColumn(colIndex, slugIndex, 1)} title="Move down">↓</button>
                      <button type="button" onClick={() => removeCourseFromColumn(colIndex, slug)} title="Remove">&times;</button>
                    </span>
                  );
                })}
              </div>
              <input
                type="text"
                placeholder="Search courses to add…"
                value={query}
                onChange={(e) => setQueries((prev) => ({ ...prev, [colIndex]: e.target.value }))}
              />
              {matches.length > 0 && (
                <div className="card" style={{ marginTop: 6, padding: 8 }}>
                  {matches.map((m) => (
                    <div key={m.id} style={{ padding: '4px 6px', cursor: 'pointer' }} onClick={() => addCourseToColumn(colIndex, m.slug)}>
                      {m.name}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      })}

      {message && <div className={message.type === 'error' ? 'error-text' : 'hint'}>{message.text}</div>}
      <button className="btn" type="button" onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save menu'}</button>
    </div>
  );
}
