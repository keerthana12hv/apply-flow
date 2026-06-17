import { Outlet, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Layout() {
  const { user } = useAuth();
  const location = useLocation();

  const handleLogout = () => {
    window.location.href = '/api/logout';
  };

  const navLinks = [
    { name: 'Dashboard', path: '/dashboard' },
    { name: 'Calendar', path: '/calendar' },
  ];

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col">
      {/* Top Navigation Bar */}
      <nav className="bg-slate-900 border-b border-slate-700 shadow-sm px-6 py-4 flex justify-between items-center sticky top-0 z-10">
        <div className="flex items-center gap-8">
          <Link to="/dashboard" className="text-2xl font-bold text-teal-400">
            ApplyFlow
          </Link>
          <div className="hidden md:flex gap-2">
            {navLinks.map((link) => (
              <Link
                key={link.name}
                to={link.path}
                className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  location.pathname.startsWith(link.path)
                    ? 'bg-teal-900/50 text-teal-400'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                }`}
              >
                {link.name}
              </Link>
            ))}
          </div>
        </div>

        {/* User Profile & Logout */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            {user?.picture && (
              <img src={user.picture} alt="Profile" className="w-8 h-8 rounded-full border border-slate-600" />
            )}
            <span className="text-sm font-medium text-slate-300 hidden sm:block">
              {user?.name}
            </span>
          </div>
          <button
            onClick={handleLogout}
            className="text-sm font-medium text-red-400 hover:text-red-300 hover:underline px-3 py-2"
          >
            Logout
          </button>
        </div>
      </nav>

      {/* Main Page Content */}
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}
