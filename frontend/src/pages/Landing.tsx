import { Link } from 'react-router-dom';

export default function Landing() {
  return (
    <div className="flex h-screen flex-col items-center justify-center bg-blue-50">
      <h1 className="text-5xl font-bold text-blue-900 mb-6">Welcome to ApplyFlow</h1>
      <p className="text-xl text-gray-600 mb-8">Automate your job search and placement tracking.</p>
      <Link to="/login" className="rounded-lg bg-blue-600 px-6 py-3 text-white hover:bg-blue-700">
        Get Started
      </Link>
    </div>
  );
}