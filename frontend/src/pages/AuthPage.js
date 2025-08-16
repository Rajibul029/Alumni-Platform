import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { useUser } from '../context/UserContext';
import { useAuthApi } from '../hooks';
import { FiEye, FiEyeOff, FiLogIn, FiUserPlus } from 'react-icons/fi';

export default function AuthPage({ mode: initialMode = 'login' }) {
  const [mode, setMode] = useState(initialMode);
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { user, login } = useUser();
  const { login: loginApi, register: registerApi } = useAuthApi();

  // Update mode when the URL changes
  useEffect(() => {
    const pathMode = location.pathname.includes('register') ? 'register' : 'login';
    setMode(pathMode);
  }, [location]);

  // Handle authentication state and redirection
  useEffect(() => {
    console.log('AuthPage - Authentication state changed:', { 
      hasUser: !!user,
      isAuthenticated: user?.isAuthenticated,
      currentPath: window.location.pathname,
      locationState: location.state,
      searchParams: Object.fromEntries(searchParams.entries()),
      timestamp: new Date().toISOString()
    });

    // Check if we have a valid user object with required properties
    const isValidUser = user && (user._id || user.id) && user.email && user.role;
    console.log(window.location.pathname);
    
    if (isValidUser) {
      // Only redirect if we're on the login/register page
      if (['/login', '/register'].includes(window.location.pathname)) {
        // Get the intended destination or default to dashboard
        const fromPath = location.state?.from?.pathname || 
                        searchParams.get('redirect') || 
                        '/app/dashboard';
        
        console.log('AuthPage - On auth page, redirecting to:', fromPath);
        
        // Use replace: true to prevent adding to browser history
        navigate(fromPath, { 
          replace: true,
          state: { 
            // Preserve the from location to prevent redirect loops
            from: { pathname: fromPath } 
          }
        });
      }
      // If we're on any other page, do nothing (stay on current page)
      else {
        console.log('AuthPage - Staying on current page:', window.location.pathname);
      }
    } else {
      // If not authenticated and on a protected route, we'll be redirected to login by ProtectedRoute
      if (window.location.pathname.startsWith('/app/')) {
        console.log('AuthPage - Not authenticated, will be redirected to login');
      }
    }
  }, [user, navigate, location.pathname, location.state, searchParams]);

  const toggleAuthMode = () => {
    const newMode = mode === 'login' ? 'register' : 'login';
    navigate(`/${newMode}`);
    setError('');
  };

  const handleChange = e => {
    setForm(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  const handleSubmit = async e => {
    e.preventDefault();
    console.log('AuthPage - Form submitted', { 
      mode, 
      form: { ...form, password: '***' },
      hasLoginFunction: typeof login === 'function',
      locationState: location.state,
      timestamp: new Date().toISOString()
    });
    setError('');
    setIsSubmitting(true);
    
    try {
      if (mode === 'login') {
        console.log('Attempting to login with:', form.email);
        
        // Get the current path before login to redirect back after successful login
        const currentPath = window.location.pathname;
        
        // Get the intended destination from location state or current path or dashboard
        const returnTo = location.state?.from || 
                        (currentPath.startsWith('/app/') 
                          ? { pathname: currentPath } 
                          : { pathname: '/app/dashboard' });
        
        console.log('Login - Will redirect after login to:', returnTo);
        
        // Call login with the returnTo location
        const result = await login(form.email, form.password, returnTo);
        
        // If we have a returnTo from the login result, use that for navigation
        if (result?.returnTo) {
          console.log('Login - Redirecting to:', result.returnTo);
          navigate(result.returnTo.pathname || '/app/dashboard', { 
            replace: true,
            state: { 
              from: { pathname: result.returnTo.pathname || '/app/dashboard' } 
            }
          });
        }
      } else {
        console.log('Attempting to register with:', form.email);
        await registerApi(form);
        console.log('Registration successful');
        
        // After registration, redirect to login with the original redirect URL
        const redirectUrl = searchParams.get('redirect') || '/app/dashboard';
        const searchParamsStr = searchParams.toString() ? `?${searchParams.toString()}` : '';
        
        setError('Registration successful! Please log in.');
        navigate(`/login${searchParamsStr}`, { 
          state: { 
            email: form.email,
            from: location.state?.from || { pathname: redirectUrl }
          },
          replace: true
        });
        
        // Clear the form but keep the email for convenience
        setForm(prev => ({ ...prev, name: '', password: '' }));
      }
    } catch (err) {
      console.error('Authentication error:', err);
      const errorMessage = err.response?.data?.message || 
                         (mode === 'login' ? 'Invalid email or password' : 'Registration failed') || 
                         'An error occurred. Please try again.';
      
      console.error('Error details:', { 
        message: errorMessage,
        status: err.response?.status,
        data: err.response?.data 
      });
      
      setError(errorMessage);
    } finally {
      console.log('Form submission complete');
      setIsSubmitting(false);
    }
  };

  if (user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md w-full space-y-8">
          <div>
            <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
              Welcome, {user.name || user.email}
            </h2>
          </div>
          <button
            className="w-full bg-red-600 text-white font-semibold py-2 px-4 rounded hover:bg-red-700 disabled:opacity-50"
            onClick={() => {
              localStorage.clear();
              window.location.href = '/';
            }}
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Logging out...' : 'Logout'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            {mode === 'login' ? 'Sign in to your account' : 'Create a new account'}
          </h2>
        </div>
        {error && (
          <div className={`p-4 rounded-md ${mode === 'login' && error.includes('success') ? 'bg-green-50 border-l-4 border-green-400' : 'bg-red-50 border-l-4 border-red-400'}`}>
            <div className="flex">
              <div className="flex-shrink-0">
                {mode === 'login' && error.includes('success') ? (
                  <svg className="h-5 w-5 text-green-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                ) : (
                  <svg className="h-5 w-5 text-red-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                )}
              </div>
              <div className="ml-3">
                <p className={`text-sm ${mode === 'login' && error.includes('success') ? 'text-green-700' : 'text-red-700'}`}>
                  {error}
                </p>
              </div>
            </div>
          </div>
        )}
        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          <div className="rounded-md shadow-sm -space-y-px">
            {mode === 'register' && (
              <div className="mb-4">
                <label htmlFor="name" className="sr-only">Full Name</label>
                <div className="relative rounded-md shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <FiUserPlus className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    id="name"
                    name="name"
                    type="text"
                    required
                    className="appearance-none rounded-none relative block w-full pl-10 pr-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-t-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 focus:z-10 sm:text-sm"
                    placeholder="Full Name"
                    value={form.name}
                    onChange={handleChange}
                  />
                </div>
              </div>
            )}
            <div className="mb-4">
              <label htmlFor="email-address" className="sr-only">Email address</label>
              <div className="relative rounded-md shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg className="h-5 w-5 text-gray-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z" />
                    <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z" />
                  </svg>
                </div>
                <input
                  id="email-address"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  className={`appearance-none relative block w-full pl-10 pr-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 focus:z-10 sm:text-sm ${mode === 'register' ? 'rounded-t-md' : 'rounded-t-md'}`}
                  placeholder="Email address"
                  value={form.email}
                  onChange={handleChange}
                />
              </div>
            </div>
            <div className="relative">
              <label htmlFor="password" className="sr-only">Password</label>
              <div className="relative rounded-md shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg className="h-5 w-5 text-gray-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                  </svg>
                </div>
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  required
                  className={`appearance-none relative block w-full pl-10 pr-10 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 focus:z-10 sm:text-sm ${mode === 'register' ? 'rounded-b-md' : 'rounded-b-md'}`}
                  placeholder={mode === 'login' ? 'Password' : 'Create a password'}
                  value={form.password}
                  onChange={handleChange}
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-500"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <FiEyeOff className="h-5 w-5" />
                  ) : (
                    <FiEye className="h-5 w-5" />
                  )}
                </button>
              </div>
            </div>
          </div>

          {mode === 'login' && (
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <input
                  id="remember-me"
                  name="remember-me"
                  type="checkbox"
                  className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                />
                <label htmlFor="remember-me" className="ml-2 block text-sm text-gray-900">
                  Remember me
                </label>
              </div>

              <div className="text-sm">
                <a href="#" className="font-medium text-indigo-600 hover:text-indigo-500">
                  Forgot your password?
                </a>
              </div>
            </div>
          )}

          <div>
            <button
              type="submit"
              disabled={isSubmitting}
              className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span className="absolute left-0 inset-y-0 flex items-center pl-3">
                <FiLogIn className={`h-5 w-5 text-indigo-500 group-hover:text-indigo-400 ${isSubmitting ? 'animate-pulse' : ''}`} />
              </span>
              {isSubmitting ? (
                'Processing...'
              ) : mode === 'login' ? (
                'Sign in to your account'
              ) : (
                'Create new account'
              )}
            </button>
          </div>
        </form>

        <div className="mt-6">
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-300"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-gray-50 text-gray-500">
                {mode === 'login' ? "Don't have an account?" : 'Already have an account?'}
              </span>
            </div>
          </div>

          <div className="mt-6">
            <button
              type="button"
              onClick={toggleAuthMode}
              className="w-full flex justify-center py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
              {mode === 'login' ? 'Create a new account' : 'Sign in to existing account'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
