import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Zap } from 'lucide-react';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await register(email, username, password);
      navigate('/dashboard');
    } catch (err: any) {
      const detail = err.response?.data?.detail;
      setError(typeof detail === 'string' ? detail : 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-sm mx-auto px-4 py-20">
      <div className="text-center mb-8">
        <div className="w-10 h-10 bg-acid flex items-center justify-center mx-auto mb-4">
          <Zap size={18} className="text-ink-900" strokeWidth={2.5} />
        </div>
        <h1 className="font-display text-2xl font-bold text-ink-100">Create account</h1>
        <p className="text-ink-500 text-sm font-mono mt-1">Start tracking your links</p>
      </div>

      <div className="card p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="bg-signal/10 border border-signal/30 px-3 py-2.5 text-signal text-xs font-mono">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-mono text-ink-400 mb-1.5">Email</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)}
              className="input-field" placeholder="you@example.com" required />
          </div>

          <div>
            <label className="block text-xs font-mono text-ink-400 mb-1.5">Username</label>
            <input type="text" value={username} onChange={e => setUsername(e.target.value)}
              className="input-field" placeholder="cooluser123" required minLength={3} />
          </div>

          <div>
            <label className="block text-xs font-mono text-ink-400 mb-1.5">Password</label>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)}
              className="input-field" placeholder="Min 8 characters" required minLength={8} />
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full justify-center">
            {loading ? 'Creating account…' : 'Create account'}
          </button>
        </form>
      </div>

      <p className="text-center text-xs font-mono text-ink-500 mt-4">
        Already have an account?{' '}
        <Link to="/login" className="text-acid hover:text-acid-dark transition-colors">
          Sign in →
        </Link>
      </p>
    </div>
  );
}
