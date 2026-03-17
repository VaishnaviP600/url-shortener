import { useState } from 'react';
import { Link2, Copy, Check, ChevronDown, ChevronUp, ExternalLink, Zap } from 'lucide-react';
import { urlsApi } from '../lib/api';
import { URLItem } from '../types';
import { useAuth } from '../hooks/useAuth';
import { Link } from 'react-router-dom';

export default function HomePage() {
  const { isAuthenticated } = useAuth();
  const [url, setUrl] = useState('');
  const [customCode, setCustomCode] = useState('');
  const [title, setTitle] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<URLItem | null>(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const handleShorten = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;

    setLoading(true);
    setError('');
    setResult(null);

    try {
      const payload: any = { original_url: url };
      if (customCode.trim()) payload.custom_code = customCode.trim();
      if (title.trim()) payload.title = title.trim();

      const res = await urlsApi.shorten(payload);
      setResult(res.data);
      setUrl('');
      setCustomCode('');
      setTitle('');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to shorten URL');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = async (text: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-20">
      {/* Hero */}
      <div className="text-center mb-12">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-acid/10 border border-acid/20 text-acid text-xs font-mono mb-6">
          <span className="w-1.5 h-1.5 rounded-full bg-acid animate-pulse-dot" />
          Rate-limited · JWT Auth · Full Analytics
        </div>
        <h1 className="font-display text-5xl sm:text-6xl font-bold text-ink-100 leading-none tracking-tight mb-4">
          Short links,<br />
          <span className="text-acid">deep data.</span>
        </h1>
        <p className="text-ink-400 text-sm font-mono max-w-sm mx-auto leading-relaxed">
          Shorten any URL. Track every click with device, browser, location, and referrer analytics.
        </p>
      </div>

      {/* Main form */}
      <div className="card p-1 mb-4">
        <form onSubmit={handleShorten}>
          <div className="flex gap-1">
            <input
              type="url"
              value={url}
              onChange={e => setUrl(e.target.value)}
              placeholder="https://your-very-long-url.com/goes/here"
              className="input-field flex-1 border-0 bg-transparent focus:ring-0 text-base"
              required
            />
            <button
              type="submit"
              disabled={loading || !url.trim()}
              className="btn-primary flex items-center gap-2 whitespace-nowrap"
            >
              {loading ? (
                <div className="flex gap-1">
                  {[0,1,2].map(i => (
                    <div key={i} className="w-1.5 h-1.5 rounded-full bg-ink-900 animate-pulse-dot"
                         style={{ animationDelay: `${i*0.15}s` }} />
                  ))}
                </div>
              ) : (
                <>
                  <Zap size={14} strokeWidth={2.5} />
                  Shorten
                </>
              )}
            </button>
          </div>

          {/* Advanced options */}
          <div className="border-t border-ink-700">
            <button
              type="button"
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="w-full flex items-center justify-between px-4 py-2.5 text-xs font-mono text-ink-500 hover:text-ink-300 transition-colors"
            >
              <span>Advanced options</span>
              {showAdvanced ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            </button>

            {showAdvanced && (
              <div className="px-4 pb-4 grid grid-cols-2 gap-3 animate-slide-up">
                <div>
                  <label className="block text-xs font-mono text-ink-500 mb-1.5">
                    Custom alias
                  </label>
                  <input
                    type="text"
                    value={customCode}
                    onChange={e => setCustomCode(e.target.value)}
                    placeholder="my-link"
                    className="input-field text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono text-ink-500 mb-1.5">
                    Title / label
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={e => setTitle(e.target.value)}
                    placeholder="Campaign name"
                    className="input-field text-sm"
                  />
                </div>
              </div>
            )}
          </div>
        </form>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-signal/10 border border-signal/30 px-4 py-3 text-signal text-sm font-mono mb-4 animate-slide-up">
          {error}
        </div>
      )}

      {/* Result */}
      {result && (
        <div className="card p-4 border-acid/30 bg-acid/5 animate-slide-up">
          <div className="flex items-start justify-between gap-4 mb-3">
            <div className="min-w-0">
              <div className="text-xs font-mono text-ink-500 mb-1">Short URL</div>
              <a
                href={result.short_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-acid font-mono text-lg font-medium hover:text-acid-dark flex items-center gap-1.5 transition-colors"
              >
                {result.short_url}
                <ExternalLink size={14} />
              </a>
            </div>
            <button
              onClick={() => copyToClipboard(result.short_url)}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-mono border border-ink-600 hover:border-acid hover:text-acid text-ink-400 transition-all shrink-0"
            >
              {copied ? <Check size={13} /> : <Copy size={13} />}
              {copied ? 'Copied!' : 'Copy'}
            </button>
          </div>
          <div className="text-xs font-mono text-ink-600 truncate">{result.original_url}</div>

          {!isAuthenticated && (
            <div className="mt-3 pt-3 border-t border-ink-700 text-xs font-mono text-ink-500">
              <Link to="/register" className="text-acid hover:text-acid-dark">Sign up</Link>
              {' '}to track clicks and view analytics →
            </div>
          )}
        </div>
      )}

      {/* Feature pills */}
      <div className="flex flex-wrap justify-center gap-2 mt-12">
        {['Custom aliases', 'Click analytics', 'Geo tracking', 'Device detection', 'Rate limiting', 'JWT auth'].map(f => (
          <span key={f} className="tag">{f}</span>
        ))}
      </div>
    </div>
  );
}
