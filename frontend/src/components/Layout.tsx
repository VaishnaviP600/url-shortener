import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Link2, BarChart2, LogOut, User, Zap } from 'lucide-react';

export default function Layout() {
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Navbar */}
      <nav className="border-b border-ink-700 bg-ink-900/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 group">
            <div className="w-7 h-7 bg-acid flex items-center justify-center">
              <Zap size={14} className="text-ink-900" strokeWidth={2.5} />
            </div>
            <span className="font-display font-700 text-lg tracking-tight text-ink-100">
              SHRTN
            </span>
          </Link>

          {/* Nav links */}
          <div className="flex items-center gap-1">
            {isAuthenticated ? (
              <>
                <Link
                  to="/dashboard"
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono transition-colors ${
                    location.pathname === '/dashboard'
                      ? 'text-acid'
                      : 'text-ink-400 hover:text-ink-100'
                  }`}
                >
                  <Link2 size={13} />
                  <span>Links</span>
                </Link>

                <div className="w-px h-4 bg-ink-700 mx-1" />

                <div className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono text-ink-500">
                  <User size={13} />
                  <span>{user?.username}</span>
                </div>

                <button
                  onClick={handleLogout}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono text-ink-400 hover:text-signal transition-colors"
                >
                  <LogOut size={13} />
                  <span>Out</span>
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-3 py-1.5 text-xs font-mono text-ink-400 hover:text-ink-100 transition-colors"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="btn-primary text-xs px-4 py-1.5"
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Page content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="border-t border-ink-800 py-6 mt-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex items-center justify-between">
          <span className="text-ink-600 text-xs font-mono">SHRTN v1.0.0</span>
          <span className="text-ink-700 text-xs font-mono">FastAPI · PostgreSQL · Redis · React</span>
        </div>
      </footer>
    </div>
  );
}
