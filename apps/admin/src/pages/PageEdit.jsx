import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import { TextField } from '../components/fields';

export default function PageEdit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isNew = id === 'new';
  const [item, setItem] = useState(isNew ? { slug: '', title: '', metaTitle: '', metaDescription: '', sections: {} } : null);
  const [sectionsText, setSectionsText] = useState('{}');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isNew) {
      api.get(`/api/pages/${id}`).then((data) => {
        setItem(data);
        setSectionsText(JSON.stringify(data.sections ?? {}, null, 2));
      });
    }
  }, [id]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    let sections;
    try {
      sections = JSON.parse(sectionsText);
    } catch {
      setError('Sections must be valid JSON.');
      return;
    }
    setSaving(true);
    try {
      const payload = { ...item, sections };
      if (isNew) await api.post('/api/pages', payload);
      else await api.put(`/api/pages/${id}`, payload);
      navigate('/pages');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (!item) return <p>Loading…</p>;

  return (
    <div>
      <div className="page-header"><h2>{isNew ? 'New Page' : 'Edit Page'}</h2></div>
      <form className="card" onSubmit={handleSubmit}>
        <TextField label="Slug (e.g. about-us)" value={item.slug} onChange={(v) => setItem({ ...item, slug: v })} />
        <TextField label="Title" value={item.title} onChange={(v) => setItem({ ...item, title: v })} />
        <TextField label="Meta title" value={item.metaTitle} onChange={(v) => setItem({ ...item, metaTitle: v })} />
        <TextField label="Meta description" value={item.metaDescription} onChange={(v) => setItem({ ...item, metaDescription: v })} />
        <div className="field">
          <label>Sections (JSON)</label>
          <textarea rows={14} style={{ fontFamily: 'monospace', fontSize: 13 }} value={sectionsText} onChange={(e) => setSectionsText(e.target.value)} />
          <div className="hint">Structured content blocks for this page's template (hero text, CTA, etc.) — edited as JSON for now.</div>
        </div>
        {error && <div className="error-text">{error}</div>}
        <button className="btn" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
      </form>
    </div>
  );
}
