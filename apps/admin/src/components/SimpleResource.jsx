import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import { TextField, TextareaField, CheckboxField, SelectField } from './fields';

/**
 * Builds List/Edit pages for a flat CRUD resource (no repeaters/relations) —
 * backs Jobs, Categories and Redirects so each doesn't hand-roll the same
 * fetch/save/delete wiring.
 */
export function makeSimpleResourcePages({ apiBase, title, listColumns, fields, emptyItem, basePath }) {
  function List() {
    const [items, setItems] = useState(null);

    useEffect(() => {
      api.get(apiBase).then(setItems);
    }, []);

    async function remove(id) {
      if (!confirm(`Delete this ${title.toLowerCase()}?`)) return;
      await api.del(`${apiBase}/${id}`);
      setItems((prev) => prev.filter((i) => i.id !== id));
    }

    return (
      <div>
        <div className="page-header">
          <h2>{title}</h2>
          <Link className="btn" to={`${basePath}/new`}>+ New</Link>
        </div>
        {!items ? (
          <p>Loading…</p>
        ) : (
          <table>
            <thead>
              <tr>
                {listColumns.map((c) => <th key={c.key}>{c.label}</th>)}
                <th></th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  {listColumns.map((c) => <td key={c.key}>{c.render ? c.render(item) : item[c.key]}</td>)}
                  <td>
                    <Link to={`${basePath}/${item.id}`}>Edit</Link>{' '}
                    <a onClick={() => remove(item.id)} style={{ color: 'var(--danger)', cursor: 'pointer' }}>Delete</a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    );
  }

  function Edit() {
    const { id } = useParams();
    const navigate = useNavigate();
    const isNew = id === 'new';
    const [item, setItem] = useState(isNew ? emptyItem() : null);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
      if (!isNew) api.get(`${apiBase}/${id}`).then(setItem);
    }, [id]);

    function setField(name, value) {
      setItem((prev) => ({ ...prev, [name]: value }));
    }

    async function handleSubmit(e) {
      e.preventDefault();
      setSaving(true);
      setError('');
      try {
        if (isNew) await api.post(apiBase, item);
        else await api.put(`${apiBase}/${id}`, item);
        navigate(basePath);
      } catch (err) {
        setError(err.message);
      } finally {
        setSaving(false);
      }
    }

    if (!item) return <p>Loading…</p>;

    return (
      <div>
        <div className="page-header"><h2>{isNew ? `New ${title}` : `Edit ${title}`}</h2></div>
        <form className="card" onSubmit={handleSubmit}>
          {fields.map((f) => {
            const value = item[f.name];
            if (f.type === 'textarea') {
              return <TextareaField key={f.name} label={f.label} value={value} onChange={(v) => setField(f.name, v)} />;
            }
            if (f.type === 'checkbox') {
              return <CheckboxField key={f.name} label={f.label} checked={value} onChange={(v) => setField(f.name, v)} />;
            }
            if (f.type === 'select') {
              return <SelectField key={f.name} label={f.label} value={value} onChange={(v) => setField(f.name, v)} options={f.options} />;
            }
            if (f.type === 'number') {
              return <TextField key={f.name} type="number" label={f.label} value={value} onChange={(v) => setField(f.name, v === '' ? null : Number(v))} />;
            }
            return <TextField key={f.name} label={f.label} value={value} onChange={(v) => setField(f.name, v)} />;
          })}
          {error && <div className="error-text">{error}</div>}
          <button className="btn" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
        </form>
      </div>
    );
  }

  return { List, Edit };
}
