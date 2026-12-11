import { useEffect, useState } from 'react';
import { api } from '../lib/api';

export default function MediaLibrary() {
  const [items, setItems] = useState(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    api.get('/api/media').then(setItems);
  }, []);

  async function handleUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const created = await api.upload('/api/media', formData);
      setItems((prev) => [created, ...prev]);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  async function remove(id) {
    if (!confirm('Delete this media item? This does not check if it is still in use elsewhere.')) return;
    await api.del(`/api/media/${id}`);
    setItems((prev) => prev.filter((i) => i.id !== id));
  }

  return (
    <div>
      <div className="page-header">
        <h2>Media Library</h2>
        <label className="btn" style={{ cursor: 'pointer' }}>
          {uploading ? 'Uploading…' : 'Upload image'}
          <input type="file" accept="image/*" onChange={handleUpload} style={{ display: 'none' }} disabled={uploading} />
        </label>
      </div>
      {!items ? (
        <p>Loading…</p>
      ) : (
        <div className="media-grid">
          {items.map((m) => (
            <figure key={m.id}>
              <img src={m.url} alt={m.altText || ''} />
              <figcaption>
                {m.width}×{m.height}
                <br />
                <a onClick={() => remove(m.id)} style={{ color: 'var(--danger)', cursor: 'pointer' }}>Delete</a>
              </figcaption>
            </figure>
          ))}
        </div>
      )}
    </div>
  );
}
