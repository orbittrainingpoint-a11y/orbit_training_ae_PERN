import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';

export default function CoursesList() {
  const [items, setItems] = useState(null);

  useEffect(() => {
    api.get('/api/courses?all=1').then(setItems);
  }, []);

  async function remove(id) {
    if (!confirm('Delete this course?')) return;
    await api.del(`/api/courses/${id}`);
    setItems((prev) => prev.filter((i) => i.id !== id));
  }

  return (
    <div>
      <div className="page-header">
        <h2>Courses</h2>
        <Link className="btn" to="/courses/new">+ New</Link>
      </div>
      {!items ? (
        <p>Loading…</p>
      ) : (
        <table>
          <thead><tr><th>Name</th><th>Slug</th><th>Category</th><th>Published</th><th></th></tr></thead>
          <tbody>
            {items.map((c) => (
              <tr key={c.id}>
                <td>{c.name}</td>
                <td>{c.slug}</td>
                <td>{c.category?.name || '—'}</td>
                <td>{c.isPublished ? 'Yes' : 'No'}</td>
                <td>
                  <Link to={`/courses/${c.id}`}>Edit</Link>{' '}
                  <a onClick={() => remove(c.id)} style={{ color: 'var(--danger)', cursor: 'pointer' }}>Delete</a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
