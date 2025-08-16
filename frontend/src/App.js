import React from 'react';
import { useUser } from './context/UserContext';
import { Outlet, Navigate, useLocation, useNavigate } from 'react-router-dom';

// Main app component
export default function App() {
  const { user, loading } = useUser();
  const location = useLocation();
  const navigate = useNavigate();
  
  // Show loading state while checking authentication
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }
  
  // If not loading but no user, redirect to login with return URL
  if (!user) {
    // Only redirect to login if we're not already on the login/register page
    if (!['/login', '/register'].includes(location.pathname)) {
      return <Navigate to="/login" state={{ from: location }} replace />;
    }
    return <Navigate to={location.pathname} state={{ from: location }} replace />;
  }
  
  // If user is already on login/register page but authenticated, redirect to dashboard
  if (['/login', '/register'].includes(location.pathname)) {
    const from = location.state?.from?.pathname || '/app/dashboard';
    return <Navigate to={from} replace />;
  }
  
  // User is authenticated, render the app
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold text-gray-900">Alumni Association Platform</h1>
        </div>
      </header>
      <main>
        <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
