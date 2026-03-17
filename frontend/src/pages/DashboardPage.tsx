import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { urlsApi, analyticsApi } from '../lib/api';
import { URLItem, DashboardSummary } from '../types';
import { Copy, Check, BarChart2, Trash2, ToggleLeft, ToggleRight, ExternalLink, Plus, Link2 } from 'lucide-react';

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="stat-card">
      <div className="text-2xl font-display font-bold text-ink-100">{value}</div>
      <div className="text-xs font-mono text-ink-500">{label}</div>
    </div>
  );
}

function URLRow({ url, onDelete, onToggle }: {
  url: URLItem;
  onDelete: (id: string) => void;
  onToggle: (id: string, active: boolean) => void;
}) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    await navigator.clipboard.writeText(url.short_url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className={`card p-4 transition-opacity ${!url.is_active ? 'opacity-50' : ''}`}>
      <div className="flex items-start gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            {url.title && (
              <span className="text-sm font-display font-semibold text-ink-100 truncate max-w-xs">
                {url.title}
              </span>
            )}
            <span className="tag shrink-0">{url.total_clicks} clicks</span>
            {!url.is_active && <span className="tag border-signal/30 text-signal">disabled</span>}
          </div>

          <a href={url.short_url} target="_blank" rel="noopener noreferrer"
             className="text-acid font-mono text-sm hover:text-acid-dark flex items-center gap-1 mb-1 w-fit">
            {url.short_url} <ExternalLink size={11} />
          </a>

          <div className="text-xs font-mono text-ink-600 truncate max-w-sm">
            {url.original_url}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button onClick={copy} title="Copy"
            className="p-2 text-ink-500 hover:text-acid transition-colors">
            {copied ? <Check size={14} /> : <Copy size={14} />}
          </button>

          <Link to={`/analytics/${url.id}`} title="Analytics"
            className="p-2 text-ink-500 hover:text-acid transition-colors">
            <BarChart2 size={14} />
          </Link>

          <button onClick={() => onToggle(url.id, !url.is_active)} title="Toggle"
            className="p-2 text-ink-500 hover:text-acid transition-colors">
            {url.is_active ? <ToggleRight size={14} /> : <ToggleLeft size={14} />}
          </button>

          <button onClick={() => onDelete(url.id)} title="Delete"
            className="p-2 text-ink-500 hover:text-signal transition-colors">
            <Trash2 size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [urls, setUrls] = useState<URLItem[]>([]);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);

  // Inline shorten
  const [newUrl, setNewUrl] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newCode, setNewCode] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');

  const fetchData = async () => {
    try {
      const [urlsRes, summaryRes] = await Promise.all([
        urlsApi.getMyUrls(),
        analyticsApi.getDashboard(),
      ]);
      setUrls(urlsRes.data);
      setSummary(summaryRes.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setCreateError('');
    try {
      const payload: any = { original_url: newUrl };
      if (newTitle.trim()) payload.title = newTitle.trim();
      if (newCode.trim()) payload.custom_code = newCode.trim();
      const res = await urlsApi.shorten(payload);
      setUrls(prev => [res.data, ...prev]);
      setNewUrl('');
      setNewTitle('');
      setNewCode('');
      fetchData(); // refresh summary
    } catch (err: any) {
      setCreateError(err.response?.data?.detail || 'Failed to create');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this URL?')) return;
    await urlsApi.deleteUrl(id);
    setUrls(prev => prev.filter(u => u.id !== id));
  };

  const handleToggle = async (id: string, active: boolean) => {
    await urlsApi.updateUrl(id, { is_active: active });
    setUrls(prev => prev.map(u => u.id === id ? { ...u, is_active: active } : u));
  };

  if (loading) return (
    <div className="flex items-center justify-center py-32">
      <div className="flex gap-1.5">
        {[0,1,2].map(i => (
          <div key={i} className="w-2 h-2 rounded-full bg-acid animate-pulse-dot"
               style={{ animationDelay: `${i * 0.2}s` }} />
        ))}
      </div>
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
      <h1 className="font-display text-3xl font-bold text-ink-100 mb-8">Dashboard</h1>

      {/* Stats */}
      {summary && (
        <div className="grid grid-cols-3 gap-3 mb-8">
          <StatCard label="Total links" value={summary.total_urls} />
          <StatCard label="Total clicks" value={summary.total_clicks.toLocaleString()} />
          <StatCard label="Active links" value={summary.active_urls} />
        </div>
      )}

      {/* Create new */}
      <div className="card p-5 mb-8">
        <h2 className="text-xs font-mono text-ink-500 mb-3 flex items-center gap-1.5">
          <Plus size={12} /> New short link
        </h2>
        <form onSubmit={handleCreate}>
          <div className="flex gap-2 mb-2">
            <input type="url" value={newUrl} onChange={e => setNewUrl(e.target.value)}
              placeholder="https://long-url.com/..." required
              className="input-field flex-1" />
            <button type="submit" disabled={creating || !newUrl}
              className="btn-primary shrink-0 flex items-center gap-1.5">
              <Link2 size={13} />
              {creating ? '…' : 'Shorten'}
            </button>
          </div>
          <div className="flex gap-2">
            <input type="text" value={newCode} onChange={e => setNewCode(e.target.value)}
              placeholder="custom-alias (optional)"
              className="input-field text-xs py-2" />
            <input type="text" value={newTitle} onChange={e => setNewTitle(e.target.value)}
              placeholder="Title (optional)"
              className="input-field text-xs py-2" />
          </div>
          {createError && (
            <div className="mt-2 text-signal text-xs font-mono">{createError}</div>
          )}
        </form>
      </div>

      {/* URL list */}
      <div>
        <h2 className="text-xs font-mono text-ink-500 mb-3">
          Your links ({urls.length})
        </h2>
        {urls.length === 0 ? (
          <div className="card p-10 text-center text-ink-600 font-mono text-sm">
            No links yet. Create your first one above.
          </div>
        ) : (
          <div className="space-y-2">
            {urls.map(url => (
              <URLRow key={url.id} url={url} onDelete={handleDelete} onToggle={handleToggle} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
