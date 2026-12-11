import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';

export default function PagesList() {
  const [items, setItems] = useState(null);

  useEffect(() => {
    api.get('/api/pages').then(setItems);
  }, []);

  return (
    <div>
      <div className="page-header">
        <h2>Static Pages</h2>
        <Link className="btn" to="/pages/new">+ New</Link>
      </div>
      {!items ? (
        <p>Loading…</p>
      ) : (
        <table>
          <thead><tr><th>Title</th><th>Slug</th><th></th></tr></thead>
          <tbody>
            {items.map((p) => (
              <tr key={p.id}>
                <td>{p.title}</td>
                <td>{p.slug}</td>
                <td><Link to={`/pages/${p.id}`}>Edit</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
