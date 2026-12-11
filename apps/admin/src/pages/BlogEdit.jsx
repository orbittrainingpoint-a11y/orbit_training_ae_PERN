import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import { TextField, TextareaField, RichTextField, CheckboxField, MediaField, SelectField } from '../components/fields';

// Old WordPress news sections keep their original /<section>/<slug> URLs and stay out of /blog.
const SECTIONS = [
  { value: 'software', label: 'Software news — /software/<slug>' },
  { value: 'computer_and_ai', label: 'Computer & AI — /computer_and_ai/<slug>' },
  { value: 'news', label: 'News — /news/<slug>' },
  { value: 'technology', label: 'Technology — /technology/<slug>' },
];

const EMPTY = {
  slug: '', title: '', excerpt: '', bodyHtml: '', author: '',
  metaTitle: '', metaDescription: '', metaKeywords: '',
  featuredImageId: null, ogImageId: null, isPublished: true, publishedAt: null,
};

export default function BlogEdit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isNew = id === 'new';
  const [item, setItem] = useState(isNew ? EMPTY : null);
  const [media, setMedia] = useState([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/api/media').then(setMedia);
    if (!isNew) api.get(`/api/blog-posts/id/${id}`).then(setItem);
  }, [id]);

  function setField(name, value) {
    setItem((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = { ...item, publishedAt: item.publishedAt || (item.isPublished ? new Date().toISOString() : null) };
      delete payload.featuredImage;
      delete payload.ogImage;
      if (isNew) await api.post('/api/blog-posts', payload);
      else await api.put(`/api/blog-posts/${id}`, payload);
      navigate('/blog');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (!item) return <p>Loading…</p>;

  return (
    <div>
      <div className="page-header"><h2>{isNew ? 'New Blog Post' : 'Edit Blog Post'}</h2></div>
      <form className="card" onSubmit={handleSubmit}>
        <TextField label="Title" value={item.title} onChange={(v) => setField('title', v)} />
        <TextField label="Slug" value={item.slug} onChange={(v) => setField('slug', v)} />
        <SelectField
          label="Section"
          value={item.section}
          onChange={(v) => setField('section', v || null)}
          options={SECTIONS}
          hint="Leave empty (—) for a normal blog post at /blog/<slug>."
        />
        <TextField label="Author" value={item.author} onChange={(v) => setField('author', v)} />
        <TextareaField label="Excerpt" value={item.excerpt} onChange={(v) => setField('excerpt', v)} rows={3} />
        <RichTextField label="Body" value={item.bodyHtml} onChange={(v) => setField('bodyHtml', v)} />
        <MediaField
          label="Featured image"
          mediaId={item.featuredImageId}
          media={media}
          onChange={(id, created) => {
            setField('featuredImageId', id);
            if (created) setMedia((prev) => [created, ...prev]);
          }}
        />
        <CheckboxField label="Published" checked={item.isPublished} onChange={(v) => setField('isPublished', v)} />
        <hr />
        <h4>SEO</h4>
        <TextField label="Meta title" value={item.metaTitle} onChange={(v) => setField('metaTitle', v)} />
        <TextareaField label="Meta description" value={item.metaDescription} onChange={(v) => setField('metaDescription', v)} rows={2} />
        <TextField label="Meta keywords" value={item.metaKeywords} onChange={(v) => setField('metaKeywords', v)} />
        <MediaField
          label="Social share image (og:image)"
          mediaId={item.ogImageId}
          media={media}
          onChange={(id, created) => {
            setField('ogImageId', id);
            if (created) setMedia((prev) => [created, ...prev]);
          }}
        />
        {error && <div className="error-text">{error}</div>}
        <button className="btn" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
      </form>
    </div>
  );
}
