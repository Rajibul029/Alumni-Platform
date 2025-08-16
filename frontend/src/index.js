import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate, Link } from 'react-router-dom';
import { createBrowserHistory } from 'history';
import { UserProvider, useUser } from './context/UserContext';
import App from './App';
import AuthPage from './pages/AuthPage';
import DirectoryPage from './pages/DirectoryPage';
import DonationsPage from './pages/DonationsPage';
import JobsPage from './pages/JobsPage';
import EventsPage from './pages/EventsPage';
import StoriesPage from './pages/StoriesPage';

// Navigation component for authenticated users
const Navigation = () => {
  const { logout } = useUser();
  
  return (
    <nav className="bg-gray-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <Link to="/app" className="text-white font-bold">Alumni Portal</Link>
            </div>
            <div className="hidden md:block">
              <div className="ml-10 flex items-baseline space-x-4">
                <Link to="/app/directory" className="text-gray-300 hover:bg-gray-700 hover:text-white px-3 py-2 rounded-md text-sm font-medium">Directory</Link>
                <Link to="/app/donations" className="text-gray-300 hover:bg-gray-700 hover:text-white px-3 py-2 rounded-md text-sm font-medium">Donations</Link>
                <Link to="/app/jobs" className="text-gray-300 hover:bg-gray-700 hover:text-white px-3 py-2 rounded-md text-sm font-medium">Jobs</Link>
                <Link to="/app/events" className="text-gray-300 hover:bg-gray-700 hover:text-white px-3 py-2 rounded-md text-sm font-medium">Events</Link>
                <Link to="/app/stories" className="text-gray-300 hover:bg-gray-700 hover:text-white px-3 py-2 rounded-md text-sm font-medium">Stories</Link>
              </div>
            </div>
          </div>
          <div>
            <button 
              onClick={logout}
              className="bg-gray-700 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-gray-600"
            >
              Logout
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
};

// Protected Layout component
const ProtectedLayout = ({ children }) => {
  const { user, loading } = useUser();
  
  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }
  
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  
  return (
    <>
      <Navigation />
      {children}
    </>
  );
};

// Create a custom history object
const history = createBrowserHistory();

// Configure React Router v7 future flags
const routerConfig = {
  future: {
    v7_startTransition: true,
    v7_relativeSplatPath: true,
    v7_throwAbortReason: true,
  },
};

// Dashboard component
const Dashboard = () => (
  <div>
    <h2 className="text-2xl font-bold mb-4">Welcome to your Dashboard</h2>
    <p>Select an option from the navigation menu to get started.</p>
  </div>
);

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(

    <BrowserRouter {...routerConfig}>
      <UserProvider>
        <Routes>
          {/* Public routes */}
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/register" element={<AuthPage mode="register" />} />
          
          {/* Protected routes */}
          <Route path="/app" element={
            <ProtectedLayout>
              <App />
            </ProtectedLayout>
          }>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="directory" element={<DirectoryPage />} />
            <Route path="donations" element={<DonationsPage />} />
            <Route path="jobs" element={<JobsPage />} />
            <Route path="events" element={<EventsPage />} />
            <Route path="stories" element={<StoriesPage />} />
          </Route>
          
          {/* Catch all other routes */}
          <Route path="*" element={<Navigate to="/app" replace />} />
        </Routes>
      </UserProvider>
    </BrowserRouter>

);
