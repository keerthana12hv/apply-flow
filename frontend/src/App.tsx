import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';
import Layout from './components/Layout';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import ApplicationDetails from './pages/ApplicationDetails'; // <-- Added Import
import CalendarPage from './pages/CalendarPage';

// Placeholder components for routes we haven't built yet
const CalendarPlaceholder = () => <div className="p-8 text-center text-gray-500">Calendar Page Coming Soon</div>;
const AnalyticsPlaceholder = () => <div className="p-8 text-center text-gray-500">Analytics Page Coming Soon</div>;

function App() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />

      {/* Protected Routes wrapped in Layout */}
      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route path="/dashboard" element={<Dashboard />} />
         <Route path="/calendar" element={<CalendarPage />} />  
          <Route path="/analytics" element={<AnalyticsPlaceholder />} />
          
          {/* THE FIX: Added this specific route so it doesn't kick you out */}
          <Route path="/applications/:id" element={<ApplicationDetails />} />
        </Route>
      </Route>

      {/* Fallback - kicks unknown URLs back to the landing page */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;