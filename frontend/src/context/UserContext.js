import React, { createContext, useContext, useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { jwtDecode } from 'jwt-decode';
import PropTypes from 'prop-types';
import { setAuthTokens, clearAuthTokens, apiService } from '../api/api';
import config from '../config/config';


// Safe localStorage access with SSR support and better error handling
const safeLocalStorage = (() => {
  const isAvailable = (() => {
    try {
      if (typeof window === 'undefined') return false;
      const testKey = '__test__';
      localStorage.setItem(testKey, testKey);
      localStorage.removeItem(testKey);
      return true;
    } catch (e) {
      console.warn('localStorage is not available', e);
      return false;
    }
  })();

  return {
    getItem: (key) => {
      if (!isAvailable) return null;
      try {
        return localStorage.getItem(key);
      } catch (error) {
        console.error('localStorage getItem error:', error);
        return null;
      }
    },
    setItem: (key, value) => {
      if (!isAvailable) return;
      try {
        localStorage.setItem(key, value);
      } catch (error) {
        console.error('localStorage setItem error:', error);
      }
    },
    removeItem: (key) => {
      if (!isAvailable) return;
      try {
        localStorage.removeItem(key);
      } catch (error) {
        console.error('localStorage removeItem error:', error);
      }
    },
    clear: () => {
      if (!isAvailable) return;
      try {
        localStorage.clear();
      } catch (error) {
        console.error('localStorage clear error:', error);
      }
    }
  };
})();

// Create context
const UserContext = createContext();

// Token refresh queue to handle concurrent requests
const refreshPromise = { current: null };

/**
 * UserProvider component that provides user authentication state and methods
 */

// Check if token is expired
const isTokenExpired = (token) => {
  if (!token) return true;
  try {
    const decoded = jwtDecode(token);
    const currentTime = Date.now() / 1000;
    const isExpired = decoded.exp < currentTime;
    console.log(`Token expiration check: ${isExpired ? 'expired' : 'valid'}`, { 
      exp: new Date(decoded.exp * 1000).toISOString(),
      current: new Date().toISOString()
    });
    return isExpired;
  } catch (error) {
    console.error('Error decoding token:', error);
    return true;
  }
};

export function UserProvider({ children }) {
  const [state, setState] = useState({
    user: null,
    loading: true,
    error: null,
    isAuthenticated: false,
    userRole: null
  });
  
  const { user, loading, error, isAuthenticated, userRole } = state;
  const isMounted = useRef(true);
  
  // Single state update function to ensure consistency
  const updateState = useCallback((updates) => {
    if (!isMounted.current) return;
    
    console.log('UserContext - Updating state:', { updates });
    setState(prev => {
      const newState = { ...prev, ...updates };
      console.log('UserContext - State updated:', newState);
      return newState;
    });
  }, []);

  /**
   * Fetch user profile from the server
   */
  const fetchUserProfile = useCallback(async () => {
    try {
      console.log('UserContext - Fetching user profile');
      const response = await apiService.get('/auth/me');
      
      if (!response || typeof response !== 'object') {
        throw new Error('Invalid response format from server');
      }
      
      // Handle both response.user and direct response formats
      const userData = response.user || response;
      
      if (!userData || typeof userData !== 'object') {
        throw new Error('Invalid user data received from server');
      }
      
      // Ensure role exists and has a valid value
      const userRole = userData.role || 'alumni'; // Default to 'alumni' if role is missing
      
      console.log('UserContext - Fetched user profile:', userData);
      
      const enhancedUserData = {
        ...userData,
        isAdmin: userRole === 'admin',
        isAlumni: userRole === 'alumni',
        isEmployer: userRole === 'employer',
        _lastUpdated: Date.now(),
        role: userRole // Ensure role is set
      };
      
      // Update the user state with the fresh data
      updateState({
        user: enhancedUserData,
        isAuthenticated: true,
        userRole: userRole,
        loading: false,
        error: null
      });
      
      return enhancedUserData;
    } catch (error) {
      console.error('UserContext - Failed to fetch user profile:', error);
      updateState({ loading: false, error: error.message });
      throw error;
    }
  }, [updateState]);

  /**
   * Refresh access token using refresh token
   */
  const refreshToken = useCallback(async () => {
    console.log('Attempting to refresh access token...');
    try {
      const refreshTokenValue = safeLocalStorage.getItem(config.auth.refreshTokenKey);
      if (!refreshTokenValue) {
        console.error('No refresh token available in storage');
        throw new Error('No refresh token available');
      }

      // If there's already a refresh in progress, return that promise
      if (refreshPromise.current) {
        console.log('Token refresh already in progress, returning existing promise');
        return refreshPromise.current;
      }

      // Create a new promise for the token refresh
      refreshPromise.current = (async () => {
        try {
          console.log('Sending refresh token request...');
          const response = await apiService.post('/auth/refresh-token', { 
            refreshToken: refreshTokenValue 
          });
          
          if (!response || !response.token) {
            throw new Error('Invalid response from refresh token endpoint');
          }
          
          const { token, refreshToken: newRefreshToken } = response;
          
          console.log('Refresh successful, updating tokens...');
          // Update tokens in storage
          setAuthTokens(token, newRefreshToken);
          
          // Update axios default headers
          apiService.defaults.headers.common['Authorization'] = `Bearer ${token}`;
          
          // Decode the new token
          const decoded = jwtDecode(token);
          
          // Fetch fresh user data to ensure we have the latest info
          const userProfile = await fetchUserProfile();
          
          const userData = {
            ...userProfile,
            token,
            isAdmin: decoded.role === 'admin',
            isAlumni: decoded.role === 'alumni',
            isEmployer: decoded.role === 'employer',
            _lastUpdated: Date.now()
          };
          
          console.log('Updating user state with refreshed token...');
          updateState({
            user: userData,
            isAuthenticated: true,
            userRole: decoded.role,
            loading: false,
            error: null
          });
          
          return { token, user: userData };
        } catch (error) {
          console.error('Error during token refresh:', error);
          // Clear tokens on refresh failure
          clearAuthTokens();
          updateState({
            isAuthenticated: false,
            user: null,
            userRole: null,
            loading: false,
            error: 'Your session has expired. Please log in again.'
          });
          throw error;
        } finally {
          refreshPromise.current = null;
        }
      })();

      return refreshPromise.current;
    } catch (error) {
      console.error('Token refresh failed:', error);
      // Clear tokens on any error
      clearAuthTokens();
      updateState({
        isAuthenticated: false,
        user: null,
        userRole: null,
        loading: false,
        error: 'Session expired. Please log in again.'
      });
      throw error;
    }
  }, [updateState, fetchUserProfile]);

  // Initialize auth state on mount and handle token refresh
  useEffect(() => {
    let isSubscribed = true;
    let isInitialized = false;
    
    const initializeAuth = async () => {
      if (!isMounted.current || isInitialized) return;
      isInitialized = true;
      
      console.log('Initializing authentication...');
      const isTokenExpired = (token) => {
        if (!token) return true;
        try {
          const decoded = jwtDecode(token);
          const currentTime = Date.now() / 1000;
          return decoded.exp < currentTime;
        } catch (error) {
          console.error('Error decoding token:', error);
          return true;
        }
      };

      try {
        console.log('Initializing auth...');
        const token = safeLocalStorage.getItem(config.auth.tokenKey);
        const refreshToken = safeLocalStorage.getItem(config.auth.refreshTokenKey);
        
        console.log('Auth init - Token from storage:', token ? 'found' : 'not found');
        console.log('Auth init - Refresh token from storage:', refreshToken ? 'found' : 'not found');
        
        // If no tokens at all, user is not authenticated
        if (!token && !refreshToken) {
          console.log('No auth tokens found, user is not authenticated');
          if (isSubscribed) {
            updateState({ 
              loading: false,
              isAuthenticated: false,
              user: null,
              userRole: null,
              error: null
            });
          }
          return;
        }

        // If we have a refresh token but no access token, try to refresh
        if (refreshToken && (!token || isTokenExpired(token))) {
          console.log('Access token missing or expired, attempting refresh...');
          try {
            await refreshToken();
            // After successful refresh, fetch user profile
            await fetchUserProfile();
          } catch (error) {
            console.error('Failed to refresh token:', error);
            if (isSubscribed) {
              updateState({ 
                loading: false,
                isAuthenticated: false,
                user: null,
                userRole: null,
                error: 'Session expired. Please log in again.'
              });
            }
            return;
          }
        } else if (token && !isTokenExpired(token)) {
          // If we have a valid token, fetch user profile
          console.log('Valid access token found, fetching user profile...');
          await fetchUserProfile();
        }
        
        // Set the token in axios headers if we have one
        if (token) {
          // Use the api instance directly from the imported axios instance
          // instead of the apiService object which doesn't expose defaults
          const api = require('../api/api').default;
          api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        }
      } catch (error) {
        console.error('Auth initialization error:', error);
        if (isSubscribed) {
          updateState({ 
            loading: false,
            isAuthenticated: false,
            user: null,
            userRole: null,
            error: 'Failed to initialize authentication'
          });
        }
      } finally {
        if (isSubscribed) {
          updateState(prev => ({ 
            ...prev, 
            loading: false 
          }));
        }
      }
    };
    
    // Initialize authentication when component mounts
    initializeAuth();
    
    return () => {
      // Cleanup function
      isSubscribed = false;
      isMounted.current = false;
    };
  }, [refreshToken, updateState, fetchUserProfile, clearAuthTokens]);

  /**
   * Safely update state if component is still mounted
   */
  const safeSetState = useCallback((updater, callback) => {
    if (!isMounted.current) return;
    
    console.log('UserContext - safeSetState: Updating user state', { 
      hasUpdater: !!updater,
      isFunction: typeof updater === 'function',
      hasCallback: !!callback,
      isMounted: isMounted.current
    });

    setState(prev => {
      let userUpdate = {};
      
      if (updater) {
        if (typeof updater === 'function') {
          console.log('UserContext - safeSetState: Using function updater');
          userUpdate = { user: updater(prev.user) };
        } else {
          console.log('UserContext - safeSetState: Using direct state update');
          userUpdate = { user: updater };
        }
        console.log('UserContext - safeSetState: New user state:', userUpdate.user);
      }
      
      const newState = { ...prev, ...userUpdate };
      
      // Update isAuthenticated based on user presence
      if (userUpdate.user !== undefined) {
        newState.isAuthenticated = !!userUpdate.user;
        newState.userRole = userUpdate.user?.role || null;
      }
      
      return newState;
    });
    
    if (callback) {
      console.log('UserContext - safeSetState: Executing callback');
      callback();
    }
  }, []);

  // Set up token refresh interval
  let refreshInterval;
  const setupRefreshInterval = useCallback(() => {
    // Clear any existing interval
    if (refreshInterval) {
      clearInterval(refreshInterval);
    }
    
    refreshInterval = setInterval(() => {
      const token = safeLocalStorage.getItem(config.auth.tokenKey);
      if (token) {
        const decoded = jwtDecode(token);
        const currentTime = Date.now() / 1000;
        const timeUntilExpiry = decoded.exp - currentTime;
        
        // If token expires in less than 5 minutes, refresh it
        if (timeUntilExpiry < 300) {
          console.log('Token expires soon, refreshing...');
          refreshToken().catch(error => {
            console.error('Failed to refresh token:', error);
          });
        }
      }
    }, 60000); // Check every minute
  }, [refreshToken]);

  // Initial setup of refresh interval
  setupRefreshInterval();

  /**
   * Initialize authentication state
   */
  const initializeAuth = useCallback(async () => {
    if (!isMounted.current) return;
    
    const token = safeLocalStorage.getItem(config.auth.tokenKey);
    
    if (!token) {
      updateState({ 
        loading: false,
        isAuthenticated: false,
        user: null,
        userRole: null
      });
      return;
    }
    
    try {
      // Verify token is still valid
      const decoded = jwtDecode(token);
      const currentTime = Date.now() / 1000;
      
      if (decoded.exp < currentTime) {
        // Token expired, try to refresh
        try {
          await refreshToken();
        } catch (error) {
          console.error('Token refresh failed during initialization:', error);
          clearAuthTokens();
          updateState({
            loading: false,
            isAuthenticated: false,
            user: null,
            userRole: null
          });
          return;
        }
      }
      
      // Token is valid, fetch user profile
      await fetchUserProfile();
      
    } catch (error) {
      console.error('Auth initialization error:', error);
      clearAuthTokens();
      updateState({
        loading: false,
        isAuthenticated: false,
        user: null,
        userRole: null
      });
    }
  }, [fetchUserProfile, refreshToken]);
  




  /**
   * Login user with email and password
   */
  const login = async (email, password, returnTo = { pathname: '/app/dashboard' }) => {
    if (!isMounted.current) {
      console.log('UserContext - Component not mounted, skipping login');
      return null;
    }
    
    try {
      console.log('UserContext - Starting login for:', email);
      updateState({ 
        error: null, 
        loading: true,
        isAuthenticated: false,
        user: null,
        userRole: null
      });
      
      // Clear any existing tokens to ensure a clean state
      clearAuthTokens();
      
      // Make the login API call
      console.log('UserContext - Making login API call to /auth/login');
      console.log('UserContext - Current state before API call:', state);
      console.log('UserContext - Request payload:', { email, password: '***' });
      console.log('UserContext - API base URL:', process.env.REACT_APP_API_URL || 'http://localhost:5000/api');
      
      let response;
      try {
        response = await apiService.post('/auth/login', { email, password });
        console.log('UserContext - Login API response:', response);
      } catch (apiError) {
        console.error('UserContext - Login API error:', {
          message: apiError.message,
          response: apiError.response ? {
            status: apiError.response.status,
            statusText: apiError.response.statusText,
            data: apiError.response.data,
            headers: apiError.response.headers
          } : 'No response',
          request: apiError.request ? 'Request was made but no response received' : 'No request was made',
          config: {
            url: apiError.config?.url,
            method: apiError.config?.method,
            headers: apiError.config?.headers
          }
        });
        throw apiError;
      }
      
      if (!response || !response.token) {
        console.error('UserContext - Invalid response format:', response);
        throw new Error('Invalid response from server - missing token');
      }
      
      console.log('UserContext - Login API response received:', response);
      
      if (!response) {
        console.error('UserContext - No response data received');
        throw new Error('No response data received from server');
      }
      
      const { token, name, email: userEmail, role } = response;
      
      // Set auth tokens in storage and axios headers
      console.log('UserContext - Setting auth token');
      setAuthTokens(token);
      
      // Prepare user data with role flags
      const userData = {
        _id: response._id,
        name,
        email: userEmail,
        role,
        token,
        isAdmin: role === 'admin',
        isAlumni: role === 'alumni',
        isEmployer: role === 'employer',
        _lastUpdated: Date.now()
      };
      
      console.log('UserContext - Updating user state with:', userData);
      
      // Update the state with the new user
      console.log('UserContext - About to update state with user data:', userData);
      updateState({
        user: userData,
        isAuthenticated: true,
        userRole: role,
        loading: false,
        error: null
      });
      
      // Verify state was updated
      console.log('UserContext - State after update:', {
        user: userData,
        isAuthenticated: true,
        userRole: role,
        loading: false,
        error: null
      });
      
      // Fetch fresh user data in the background
      console.log('UserContext - Fetching fresh user profile data');
      fetchUserProfile().catch(error => {
        console.error('UserContext - Error fetching user profile after login:', error);
        // Don't throw here, we already have the basic user data
      });
      
      console.log('UserContext - Login completed successfully');
      
      // Return the user data and returnTo location
      console.log('UserContext - Login successful, returning to:', returnTo);
      return { user: userData, returnTo };
      
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Login failed. Please check your credentials.';
      console.error('Login error:', errorMessage, error);
      updateState({
        error: errorMessage,
        loading: false
      });
      throw new Error(errorMessage);
    }
  };

  /**
   * Register a new user
   */
  const register = useCallback(async (userData) => {
    if (!isMounted.current) return null;
    
    try {
      updateState({ 
        error: null, 
        loading: true 
      });
      
      const response = await apiService.post('/auth/register', userData);
      
      if (response && response.user) {
        updateState({
          user: response.user,
          isAuthenticated: true,
          userRole: response.user.role,
          loading: false
        });
      }
      
      return response;
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Registration failed. Please try again.';
      console.error('Registration error:', errorMessage, error);
      updateState({ 
        error: errorMessage,
        loading: false 
      });
      throw new Error(errorMessage);
    }
  }, [updateState]);

  /**
   * Check if user has a specific role
   */
  const hasRole = useCallback((role) => {
    if (!userRole) return false;
    return userRole === role;
  }, [userRole]);

  /**
   * Check if user has any of the specified roles
   */
  const hasAnyRole = useCallback((roles) => {
    if (!userRole) return false;
    return Array.isArray(roles) ? roles.includes(userRole) : roles === userRole;
  }, [userRole]);

  /**
   * Logout the current user
   */
  const logout = useCallback(async () => {
    if (!isMounted.current) return;
    
    try {
      // Only try to call logout API if we have a valid token
      const token = safeLocalStorage.getItem(config.auth.tokenKey);
      if (token) {
        try {
          await apiService.post('/auth/logout');
        } catch (error) {
          console.error('Logout API error:', error);
          // Continue with logout even if API call fails
        }
      }
      
      // Clear auth tokens and reset state
      clearAuthTokens();
      updateState({
        user: null,
        isAuthenticated: false,
        userRole: null,
        error: null,
        loading: false
      });
      
      // Redirect to login page if in browser
      if (typeof window !== 'undefined') {
        window.location.href = '/login';
      }
    } catch (error) {
      console.error('Logout error:', error);
    }
  }, [isMounted, clearAuthTokens, updateState]);

  // Initialize auth state on component mount
  useEffect(() => {
    let isSubscribed = true;
    
    const checkAuth = async () => {
      updateState({ loading: true });
      try {
        await initializeAuth();
      } catch (error) {
        console.error('Auth initialization error:', error);
        if (isSubscribed) {
          updateState({ error: 'Failed to initialize authentication' });
        }
      } finally {
        if (isSubscribed) {
          updateState({ loading: false });
        }
      }
    };
    
    if (isMounted.current) {
      checkAuth();
    }
    
    return () => {
      isSubscribed = false;
    };
  }, [initializeAuth]);

  // Context value
  const contextValue = useMemo(() => ({
    user,
    loading,
    error,
    isAuthenticated,
    userRole,
    login,
    register,
    logout,
    hasRole,
    hasAnyRole,
    refreshUser: fetchUserProfile,
    refreshToken,
  }), [
    user,
    loading,
    error,
    isAuthenticated,
    userRole,
    login,
    register,
    logout,
    hasRole,
    hasAnyRole,
    fetchUserProfile,
    refreshToken,
  ]);

  return (
    <UserContext.Provider value={contextValue}>
      {!loading ? children : null}
    </UserContext.Provider>
  );
}

UserProvider.propTypes = {
  children: PropTypes.node.isRequired,
};

/**
 * Custom hook to use the user context
 */
export const useUser = () => {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
};

export default UserContext;