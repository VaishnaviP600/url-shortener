import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { analyticsApi } from '../lib/api';
import { URLWithAnalytics } from '../types';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, Cell, PieChart, Pie
} from 'recharts';
import { ArrowLeft, Globe, Monitor, ExternalLink, MousePointer } from 'lucide-react';

const ACID = '#c8ff00';
const MUTED = '#3d3d3d';

const DEVICE_COLORS: Record<string, string> = {
  desktop: '#c8ff00',
  mobile: '#60a5fa',
  tablet: '#f59e0b',
};

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-ink-800 border border-ink-600 px-3 py-2 text-xs font-mono">
      <div className="text-ink-400 mb-1">{label}</div>
      <div className="text-acid">{payload[0].value} clicks</div>
    </div>
  );
}

function BarTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-ink-800 border border-ink-600 px-3 py-2 text-xs font-mono">
      <div className="text-ink-100">{label}</div>
      <div className="text-acid">{payload[0].value}</div>
    </div>
  );
}

function HorizontalBar({ name, count, max }: { name: string; count: number; max: number }) {
  const pct = max > 0 ? (count / max) * 100 : 0;
  return (
    <div className="flex items-center gap-3">
      <div className="text-xs font-mono text-ink-300 w-28 truncate shrink-0">{name || 'Direct'}</div>
      <div className="flex-1 bg-ink-700 h-1.5">
        <div className="h-1.5 bg-acid transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>
      <div className="text-xs font-mono text-ink-500 w-8 text-right">{count}</div>
    </div>
  );
}

export default function AnalyticsPage() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<URLWithAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    analyticsApi.getUrlAnalytics(id)
      .then(res => setData(res.data))
      .catch(() => setError('Failed to load analytics'))
      .finally(() => setLoading(false));
  }, [id]);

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

  if (error || !data) return (
    <div className="max-w-4xl mx-auto px-6 py-10 text-signal font-mono text-sm">{error || 'Not found'}</div>
  );

  const { url, analytics } = data;
  const maxCountry = analytics.top_countries[0]?.count || 1;
  const maxReferrer = analytics.top_referrers[0]?.count || 1;
  const maxBrowser = analytics.top_browsers[0]?.count || 1;

  // Prepare device pie data
  const deviceData = analytics.top_devices.map(d => ({
    name: d.name,
    value: d.count,
    color: DEVICE_COLORS[d.name] || '#737373',
  }));

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
      {/* Header */}
      <Link to="/dashboard"
        className="inline-flex items-center gap-1.5 text-xs font-mono text-ink-500 hover:text-ink-300 mb-6 transition-colors">
        <ArrowLeft size={13} /> Back to dashboard
      </Link>

      <div className="mb-8">
        <h1 className="font-display text-2xl font-bold text-ink-100 mb-1">
          {url.title || url.short_code}
        </h1>
        <div className="flex items-center gap-3 flex-wrap">
          <a href={url.short_url} target="_blank" rel="noopener noreferrer"
            className="text-acid font-mono text-sm hover:text-acid-dark flex items-center gap-1">
            {url.short_url} <ExternalLink size={12} />
          </a>
          <span className="text-ink-600 font-mono text-xs">→</span>
          <span className="text-ink-500 font-mono text-xs truncate max-w-sm">{url.original_url}</span>
        </div>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
        {[
          { label: 'Total clicks', value: analytics.total_clicks.toLocaleString(), icon: <MousePointer size={14} /> },
          { label: 'Countries', value: analytics.unique_countries, icon: <Globe size={14} /> },
          { label: 'Top browser', value: analytics.top_browsers[0]?.name || '—', icon: <Monitor size={14} /> },
          { label: 'Top device', value: analytics.top_devices[0]?.name || '—', icon: <Monitor size={14} /> },
        ].map(s => (
          <div key={s.label} className="stat-card">
            <div className="text-ink-500 mb-2">{s.icon}</div>
            <div className="text-2xl font-display font-bold text-ink-100">{s.value}</div>
            <div className="text-xs font-mono text-ink-600">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Clicks over time */}
      <div className="card p-5 mb-4">
        <h2 className="text-xs font-mono text-ink-500 mb-4">Clicks over time</h2>
        {analytics.clicks_over_time.length > 0 ? (
          <ResponsiveContainer width="100%" height={160}>
            <AreaChart data={analytics.clicks_over_time} margin={{ top: 4, right: 0, bottom: 0, left: -30 }}>
              <defs>
                <linearGradient id="acidGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={ACID} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={ACID} stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="date" tick={{ fontSize: 10, fontFamily: 'IBM Plex Mono', fill: '#737373' }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fontSize: 10, fontFamily: 'IBM Plex Mono', fill: '#737373' }} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="clicks" stroke={ACID} strokeWidth={1.5} fill="url(#acidGrad)" dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-40 flex items-center justify-center text-ink-600 font-mono text-sm">
            No clicks yet
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
        {/* Countries */}
        <div className="card p-5">
          <h2 className="text-xs font-mono text-ink-500 mb-4 flex items-center gap-1.5">
            <Globe size={12} /> Top countries
          </h2>
          {analytics.top_countries.length > 0 ? (
            <div className="space-y-3">
              {analytics.top_countries.map(c => (
                <HorizontalBar key={c.name} name={c.name} count={c.count} max={maxCountry} />
              ))}
            </div>
          ) : (
            <div className="text-ink-600 font-mono text-xs">No data yet</div>
          )}
        </div>

        {/* Referrers */}
        <div className="card p-5">
          <h2 className="text-xs font-mono text-ink-500 mb-4">Top referrers</h2>
          {analytics.top_referrers.length > 0 ? (
            <div className="space-y-3">
              {analytics.top_referrers.map(r => (
                <HorizontalBar key={r.name} name={r.name} count={r.count} max={maxReferrer} />
              ))}
            </div>
          ) : (
            <div className="text-ink-600 font-mono text-xs">No referrer data</div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Browsers */}
        <div className="card p-5">
          <h2 className="text-xs font-mono text-ink-500 mb-4">Browsers</h2>
          {analytics.top_browsers.length > 0 ? (
            <ResponsiveContainer width="100%" height={140}>
              <BarChart data={analytics.top_browsers} margin={{ top: 0, right: 0, bottom: 0, left: -30 }}>
                <XAxis dataKey="name" tick={{ fontSize: 10, fontFamily: 'IBM Plex Mono', fill: '#737373' }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 10, fontFamily: 'IBM Plex Mono', fill: '#737373' }} tickLine={false} axisLine={false} />
                <Tooltip content={<BarTooltip />} />
                <Bar dataKey="count" fill={ACID} radius={[2,2,0,0]}>
                  {analytics.top_browsers.map((_, i) => (
                    <Cell key={i} fill={i === 0 ? ACID : MUTED} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="text-ink-600 font-mono text-xs">No data</div>
          )}
        </div>

        {/* Devices */}
        <div className="card p-5">
          <h2 className="text-xs font-mono text-ink-500 mb-4">Devices</h2>
          {deviceData.length > 0 ? (
            <div className="flex items-center gap-4">
              <PieChart width={120} height={120}>
                <Pie data={deviceData} cx={55} cy={55} innerRadius={35} outerRadius={55}
                     dataKey="value" strokeWidth={0}>
                  {deviceData.map((d, i) => <Cell key={i} fill={d.color} />)}
                </Pie>
              </PieChart>
              <div className="space-y-2">
                {deviceData.map(d => (
                  <div key={d.name} className="flex items-center gap-2 text-xs font-mono">
                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: d.color }} />
                    <span className="text-ink-300 capitalize">{d.name}</span>
                    <span className="text-ink-500">{d.value}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-ink-600 font-mono text-xs">No data</div>
          )}
        </div>
      </div>
    </div>
  );
}
