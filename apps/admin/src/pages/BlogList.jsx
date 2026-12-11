import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';

export default function BlogList() {
  const [items, setItems] = useState(null);

  useEffect(() => {
    api.get('/api/blog-posts?all=1&section=all').then(setItems);
  }, []);

  async function remove(id) {
    if (!confirm('Delete this post?')) return;
    await api.del(`/api/blog-posts/${id}`);
    setItems((prev) => prev.filter((i) => i.id !== id));
  }

  return (
    <div>
      <div className="page-header">
        <h2>Blog Posts</h2>
        <Link className="btn" to="/blog/new">+ New</Link>
      </div>
      {!items ? (
        <p>Loading…</p>
      ) : (
        <table>
          <thead><tr><th>Title</th><th>Slug</th><th>Published</th><th></th></tr></thead>
          <tbody>
            {items.map((p) => (
              <tr key={p.id}>
                <td>{p.title}</td>
                <td>{p.slug}</td>
                <td>{p.isPublished ? 'Yes' : 'No'}</td>
                <td>
                  <Link to={`/blog/${p.id}`}>Edit</Link>{' '}
                  <a onClick={() => remove(p.id)} style={{ color: 'var(--danger)', cursor: 'pointer' }}>Delete</a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
