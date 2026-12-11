import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';

export default function TrainersList() {
  const [items, setItems] = useState(null);

  useEffect(() => {
    api.get('/api/trainers').then(setItems);
  }, []);

  async function remove(id) {
    if (!confirm('Delete this trainer?')) return;
    await api.del(`/api/trainers/${id}`);
    setItems((prev) => prev.filter((i) => i.id !== id));
  }

  return (
    <div>
      <div className="page-header">
        <h2>Trainers</h2>
        <Link className="btn" to="/trainers/new">+ New</Link>
      </div>
      {!items ? (
        <p>Loading…</p>
      ) : items.length === 0 ? (
        <p className="hint">No trainers yet — add trainer profiles here (the old site never had structured trainer data).</p>
      ) : (
        <table>
          <thead><tr><th>Name</th><th>Title</th><th></th></tr></thead>
          <tbody>
            {items.map((t) => (
              <tr key={t.id}>
                <td>{t.name}</td>
                <td>{t.title}</td>
                <td>
                  <Link to={`/trainers/${t.id}`}>Edit</Link>{' '}
                  <a onClick={() => remove(t.id)} style={{ color: 'var(--danger)', cursor: 'pointer' }}>Delete</a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
