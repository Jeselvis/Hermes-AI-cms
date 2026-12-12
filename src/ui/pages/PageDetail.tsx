import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';

interface Page {
  id: string;
  slug: string;
  title: string;
  typeName?: string;
  status: string;
  currentVersionId: string | null;
  createdAt: string;
  updatedAt: string;
}

interface Version {
  id: string;
  versionNumber: number;
  contentHash: string;
  checkStatus: string;
  authorKind: string;
  label: string | null;
  createdAt: string;
}

const DISPLAY_URL = 'http://localhost:3001';

export default function PageDetail() {
  const { id } = useParams<{ id: string }>();
  const [page, setPage] = useState<Page | null>(null);
  const [versions, setVersions] = useState<Version[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [html, setHtml] = useState('');
  const [label, setLabel] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [showUpload, setShowUpload] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    Promise.all([
      fetch(`/api/pages/${id}`).then(r => r.ok ? r.json() : Promise.reject(r.statusText)),
      fetch(`/api/pages/${id}/versions`).then(r => r.ok ? r.json() : Promise.reject(r.statusText)),
    ])
      .then(([pageData, versionsData]) => {
        setPage(pageData.page);
        setVersions(versionsData.versions);
        setError(null);
      })
      .catch(e => setError(String(e)))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!html.trim()) return;
    setUploading(true);
    setUploadError(null);
    try {
      const res = await fetch(`/api/pages/${id}/versions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ html, label: label.trim() || undefined }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? res.statusText);
      }
      setHtml('');
      setLabel('');
      setShowUpload(false);
      load();
    } catch (err) {
      setUploadError(String(err));
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="layout">
        <div className="topbar"><h1>AI CMS</h1></div>
        <main className="main"><div className="empty">Loading…</div></main>
      </div>
    );
  }

  if (error || !page) {
    return (
      <div className="layout">
        <div className="topbar"><h1>AI CMS</h1></div>
        <main className="main">
          <Link to="/pages" className="back-link">← Pages</Link>
          <div className="error-msg">{error ?? 'Page not found'}</div>
        </main>
      </div>
    );
  }

  return (
    <div className="layout">
      <div className="topbar"><h1>AI CMS</h1></div>
      <main className="main">
        <div className="page-heading">
          <div>
            <Link to="/pages" className="back-link">← Pages</Link>
            <h2>{page.title}</h2>
            <div className="meta-row">
              <code>{page.slug}</code>
              <span className={`badge badge-${page.status}`}>{page.status}</span>
              {page.typeName && <span className="meta-label">{page.typeName}</span>}
            </div>
          </div>
          <button className="btn-primary" onClick={() => setShowUpload(v => !v)}>
            {showUpload ? 'Cancel' : 'New version'}
          </button>
        </div>

        {showUpload && (
          <div className="card" style={{ marginBottom: 24 }}>
            <div className="card-header">New version</div>
            <form onSubmit={handleUpload} style={{ padding: '16px 20px' }}>
              <div className="form-row">
                <label className="form-label">Label (optional)</label>
                <input
                  className="form-input"
                  type="text"
                  placeholder="e.g. initial draft"
                  value={label}
                  onChange={e => setLabel(e.target.value)}
                />
              </div>
              <div className="form-row">
                <label className="form-label">HTML</label>
                <textarea
                  className="form-textarea"
                  placeholder="Paste self-contained HTML here…"
                  value={html}
                  onChange={e => setHtml(e.target.value)}
                  rows={12}
                />
              </div>
              {uploadError && <div className="error-msg" style={{ marginBottom: 8 }}>{uploadError}</div>}
              <button className="btn-primary" type="submit" disabled={uploading || !html.trim()}>
                {uploading ? 'Saving…' : 'Save version'}
              </button>
            </form>
          </div>
        )}

        <div className="card">
          <div className="card-header">
            Versions
            <span className="count-badge">{versions.length}</span>
          </div>
          {versions.length === 0 ? (
            <div className="empty">No versions yet. Use "New version" to create one.</div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Label</th>
                  <th>Author</th>
                  <th>Check</th>
                  <th>Created</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {versions.map(v => (
                  <tr key={v.id}>
                    <td><code>v{v.versionNumber}</code></td>
                    <td>{v.label ?? <span style={{ color: '#9ca3af' }}>—</span>}</td>
                    <td style={{ color: '#6b7280' }}>{v.authorKind}</td>
                    <td>
                      <span className={`badge badge-check-${v.checkStatus}`}>{v.checkStatus}</span>
                    </td>
                    <td style={{ color: '#6b7280' }}>
                      {new Date(v.createdAt + 'Z').toLocaleString()}
                    </td>
                    <td>
                      <a
                        href={`${DISPLAY_URL}/bundle/${v.contentHash}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="view-link"
                      >
                        View ↗
                      </a>
                    </td>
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
