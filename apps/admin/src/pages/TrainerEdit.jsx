import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import {
  TextField, TextareaField, MediaField, RepeaterField,
} from '../components/fields';

const EMPTY = {
  name: '',
  slug: '',
  title: '',
  badge: '',
  bio: '',
  credentials: '',
  certifications: '',
  photoId: null,
  stats: [],
  careerJourney: [],
  skillGroups: [],
  publications: [],
  certificationCards: [],
};

function slugify(value) {
  return (value || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

export default function TrainerEdit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isNew = id === 'new';
  const [item, setItem] = useState(isNew ? EMPTY : null);
  const [media, setMedia] = useState([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/api/media').then(setMedia);
    if (!isNew) {
      api.get(`/api/trainers/${id}`).then((data) => setItem({
        ...EMPTY,
        ...data,
        stats: data.stats || [],
        careerJourney: data.careerJourney || [],
        skillGroups: data.skillGroups || [],
        publications: data.publications || [],
        certificationCards: data.certificationCards || [],
      }));
    }
  }, [id]);

  function setField(name, value) {
    setItem((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (isNew) await api.post('/api/trainers', item);
      else await api.put(`/api/trainers/${id}`, item);
      navigate('/trainers');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (!item) return <p>Loading…</p>;

  return (
    <div>
      <div className="page-header"><h2>{isNew ? 'New Trainer' : 'Edit Trainer'}</h2></div>
      <form className="card" onSubmit={handleSubmit}>
        <TextField label="Name" value={item.name} onChange={(v) => setField('name', v)} />
        <TextField
          label="Slug"
          value={item.slug}
          onChange={(v) => setField('slug', v)}
          hint={`Public profile URL: /trainers/${item.slug || 'your-slug-here'} — required for "Explore Full Profile" to work.`}
        />
        <button
          type="button"
          className="btn secondary"
          style={{ marginBottom: 16 }}
          onClick={() => setField('slug', slugify(item.name))}
        >
          Generate slug from name
        </button>
        <TextField label="Title (e.g. Senior AutoCAD Instructor)" value={item.title} onChange={(v) => setField('title', v)} />
        <TextField label="Badge (e.g. Senior Expert Trainer)" value={item.badge} onChange={(v) => setField('badge', v)} />
        <TextareaField label="Bio" value={item.bio} onChange={(v) => setField('bio', v)} rows={6} />
        <TextField label="Credentials" value={item.credentials} onChange={(v) => setField('credentials', v)} />
        <TextField label="Certifications" value={item.certifications} onChange={(v) => setField('certifications', v)} />
        <MediaField
          label="Photo"
          mediaId={item.photoId}
          media={media}
          onChange={(mediaId, created) => {
            setField('photoId', mediaId);
            if (created) setMedia((prev) => [created, ...prev]);
          }}
        />

        <hr style={{ margin: '24px 0', border: 'none', borderTop: '1px solid var(--border, #333)' }} />
        <p className="hint" style={{ marginBottom: 16 }}>
          The sections below power the rich trainer profile page (stats strip, career timeline, skills,
          publications, certification cards) — all optional; a section only renders on the public page
          when it has at least one row.
        </p>

        <RepeaterField
          label="Stats (shown as a 4-tile strip under the hero)"
          itemLabel="Stat"
          items={item.stats}
          onChange={(v) => setField('stats', v)}
          emptyRow={() => ({ value: '', label: '' })}
          renderRow={(row, update) => (
            <>
              <TextField label="Value (e.g. 13+)" value={row.value} onChange={(v) => update({ value: v })} />
              <TextField label="Label (e.g. Years Experience)" value={row.label} onChange={(v) => update({ label: v })} />
            </>
          )}
        />

        <RepeaterField
          label="Career Journey"
          itemLabel="Role"
          items={item.careerJourney}
          onChange={(v) => setField('careerJourney', v)}
          emptyRow={() => ({
            company: '', role: '', location: '', dateRange: '', description: '',
          })}
          renderRow={(row, update) => (
            <>
              <TextField label="Company" value={row.company} onChange={(v) => update({ company: v })} />
              <TextField label="Role" value={row.role} onChange={(v) => update({ role: v })} />
              <TextField label="Location" value={row.location} onChange={(v) => update({ location: v })} />
              <TextField label="Date range (e.g. 2021 – Present)" value={row.dateRange} onChange={(v) => update({ dateRange: v })} />
              <TextareaField label="Description" value={row.description} onChange={(v) => update({ description: v })} rows={3} />
            </>
          )}
        />

        <RepeaterField
          label="Technical Arsenal (skill groups)"
          itemLabel="Skill group"
          items={item.skillGroups}
          onChange={(v) => setField('skillGroups', v)}
          emptyRow={() => ({ category: '', items: [] })}
          renderRow={(row, update) => (
            <>
              <TextField label="Category (e.g. 3D Visualization)" value={row.category} onChange={(v) => update({ category: v })} />
              <TextField
                label="Skills (comma-separated)"
                value={(row.items || []).join(', ')}
                onChange={(v) => update({ items: v.split(',').map((s) => s.trim()).filter(Boolean) })}
              />
            </>
          )}
        />

        <RepeaterField
          label="Published &amp; Produced"
          itemLabel="Item"
          items={item.publications}
          onChange={(v) => setField('publications', v)}
          emptyRow={() => ({ title: '', description: '' })}
          renderRow={(row, update) => (
            <>
              <TextField label="Title" value={row.title} onChange={(v) => update({ title: v })} />
              <TextField label="Description" value={row.description} onChange={(v) => update({ description: v })} />
            </>
          )}
        />

        <RepeaterField
          label="Credentials &amp; Certifications (cards)"
          itemLabel="Certification"
          items={item.certificationCards}
          onChange={(v) => setField('certificationCards', v)}
          emptyRow={() => ({ title: '', issuer: '' })}
          renderRow={(row, update) => (
            <>
              <TextField label="Title (e.g. AutoCAD Professional)" value={row.title} onChange={(v) => update({ title: v })} />
              <TextField label="Issuer (e.g. Autodesk Certified)" value={row.issuer} onChange={(v) => update({ issuer: v })} />
            </>
          )}
        />

        {error && <div className="error-text">{error}</div>}
        <button className="btn" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
      </form>
    </div>
  );
}
