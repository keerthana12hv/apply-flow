import { Outlet, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Layout() {
  const { user } = useAuth();
  const location = useLocation();

  const handleLogout = () => {
    window.location.href = 'http://localhost:8080/api/logout';
  };

  const navLinks = [
    { name: 'Dashboard', path: '/dashboard' },
    { name: 'Calendar', path: '/calendar' },
    { name: 'Analytics', path: '/analytics' },
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Top Navigation Bar */}
      <nav className="bg-white border-b border-gray-200 shadow-sm px-6 py-4 flex justify-between items-center sticky top-0 z-10">
        <div className="flex items-center gap-8">
          <Link to="/dashboard" className="text-2xl font-bold text-blue-600">
            ApplyFlow
          </Link>
          <div className="hidden md:flex gap-4">
            {navLinks.map((link) => (
              <Link
                key={link.name}
                to={link.path}
                className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  location.pathname === link.path
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-gray-600 hover:bg-gray-100'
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
              <img src={user.picture} alt="Profile" className="w-8 h-8 rounded-full border border-gray-200" />
            )}
            <span className="text-sm font-medium text-gray-700 hidden sm:block">
              {user?.name}
            </span>
          </div>
          <button
            onClick={handleLogout}
            className="text-sm font-medium text-red-600 hover:text-red-700 hover:underline px-3 py-2"
          >
            Logout
          </button>
        </div>
      </nav>

      {/* Main Page Content goes here */}
      <main className="flex-1 overflow-auto">
        <Outlet /> 
      </main>
    </div>
  );
}