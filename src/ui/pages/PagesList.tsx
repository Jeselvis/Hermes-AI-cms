import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

interface Page {
  id: string;
  slug: string;
  title: string;
  typeName?: string;
  status: string;
  updatedAt: string;
}

interface PageType {
  id: string;
  name: string;
}

function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export default function PagesList() {
  const navigate = useNavigate();
  const [pages, setPages] = useState<Page[]>([]);
  const [pageTypes, setPageTypes] = useState<PageType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showNew, setShowNew] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSlug, setNewSlug] = useState('');
  const [newTypeId, setNewTypeId] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    Promise.all([
      fetch('/api/pages').then(r => r.ok ? r.json() : Promise.reject(r.statusText)),
      fetch('/api/pages/types').then(r => r.ok ? r.json() : Promise.reject(r.statusText)),
    ])
      .then(([pagesData, typesData]) => {
        setPages(pagesData.pages);
        setPageTypes(typesData.types);
        if (!newTypeId && typesData.types.length > 0) setNewTypeId(typesData.types[0].id);
      })
      .catch(e => setError(String(e)))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newSlug.trim() || !newTypeId) return;
    setCreating(true);
    setCreateError(null);
    try {
      const res = await fetch('/api/pages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: newTitle.trim(), slug: newSlug.trim(), typeId: newTypeId }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? res.statusText);
      }
      const { page } = await res.json();
      navigate(`/pages/${page.id}`);
    } catch (err) {
      setCreateError(String(err));
      setCreating(false);
    }
  };

  return (
    <div className="layout">
      <div className="topbar">
        <h1>AI CMS</h1>
      </div>
      <main className="main">
        <div className="page-heading">
          <h2>Pages</h2>
          <button className="btn-primary" onClick={() => setShowNew(v => !v)}>
            {showNew ? 'Cancel' : 'New page'}
          </button>
        </div>

        {showNew && (
          <div className="card" style={{ marginBottom: 24 }}>
            <div className="card-header">New page</div>
            <form onSubmit={handleCreate} style={{ padding: '16px 20px' }}>
              <div className="form-row">
                <label className="form-label">Title</label>
                <input
                  className="form-input"
                  type="text"
                  placeholder="e.g. Q4 Revenue Dashboard"
                  value={newTitle}
                  onChange={e => {
                    setNewTitle(e.target.value);
                    setNewSlug(slugify(e.target.value));
                  }}
                  autoFocus
                />
              </div>
              <div className="form-row">
                <label className="form-label">Slug</label>
                <input
                  className="form-input"
                  type="text"
                  value={newSlug}
                  onChange={e => setNewSlug(e.target.value)}
                />
              </div>
              <div className="form-row">
                <label className="form-label">Type</label>
                <select
                  className="form-input"
                  value={newTypeId}
                  onChange={e => setNewTypeId(e.target.value)}
                >
                  {pageTypes.map(t => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              </div>
              {createError && <div className="error-msg" style={{ marginBottom: 8 }}>{createError}</div>}
              <button
                className="btn-primary"
                type="submit"
                disabled={creating || !newTitle.trim() || !newSlug.trim() || !newTypeId}
              >
                {creating ? 'Creating…' : 'Create page'}
              </button>
            </form>
          </div>
        )}

        <div className="card">
          {loading && <div className="empty">Loading…</div>}
          {error && <div className="error-msg">Could not load pages: {error}</div>}
          {!loading && !error && pages.length === 0 && (
            <div className="empty">No pages yet.</div>
          )}
          {!loading && !error && pages.length > 0 && (
            <table>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Slug</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Updated</th>
                </tr>
              </thead>
              <tbody>
                {pages.map(p => (
                  <tr key={p.id} className="clickable" onClick={() => navigate(`/pages/${p.id}`)}>
                    <td>
                      <Link
                        to={`/pages/${p.id}`}
                        className="row-link"
                        onClick={e => e.stopPropagation()}
                      >
                        {p.title}
                      </Link>
                    </td>
                    <td><code>{p.slug}</code></td>
                    <td>{p.typeName ?? '—'}</td>
                    <td><span className={`badge badge-${p.status}`}>{p.status}</span></td>
                    <td>{new Date(p.updatedAt + 'Z').toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>
    </div>
  );
}
