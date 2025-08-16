import axios from 'axios';
import config from '../config/config';

// Create axios instance with base URL from config
const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api',
  timeout: config.api.timeout || 10000,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    ...config.api.headers,
  },
  withCredentials: true, // Required for cookies, authorization headers with HTTPS
  xsrfCookieName: 'XSRF-TOKEN',
  xsrfHeaderName: 'X-XSRF-TOKEN',
});

// Request interceptor for API calls
api.interceptors.request.use(
  (requestConfig) => {
    // Get token from localStorage
    const tokenKey = config.auth.tokenKey;
    const token = localStorage.getItem(tokenKey);
    
    // If token exists, add to request headers
    if (token) {
      requestConfig.headers['Authorization'] = `Bearer ${token}`;
    }
    
    // Add request timestamp
    requestConfig.headers['X-Request-Timestamp'] = new Date().toISOString();
    
    return requestConfig;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for API calls
api.interceptors.response.use(
  (response) => {
    // Handle successful responses
    return response.data;
  },
  async (error) => {
    const originalRequest = error.config;
    
    // Handle error responses
    if (error.response) {
      const { status, data } = error.response;
      
      // Skip refresh token logic for login/register/refresh-token endpoints
      const isAuthEndpoint = originalRequest.url.includes('/auth/');
      
      // Handle specific status codes
      switch (status) {
        case 400:
          console.error('Bad Request:', data);
          break;
          
        case 401:
          // Skip refresh token logic for auth endpoints
          if (isAuthEndpoint) {
            return Promise.reject(error);
          }
          
          // If 401 was returned and we haven't already tried to refresh the token
          if (!originalRequest._retry) {
            originalRequest._retry = true;
            
            try {
              console.log('Attempting to refresh token...');
              const refreshToken = localStorage.getItem(config.auth.refreshTokenKey);
              
              if (!refreshToken) {
                console.error('No refresh token available');
                throw new Error('No refresh token available');
              }
              
              // Clear the current token to prevent race conditions
              const currentToken = localStorage.getItem(config.auth.tokenKey);
              delete api.defaults.headers.common['Authorization'];
              
              // Try to refresh the token
              console.log('Sending refresh token request...');
              const response = await axios.post(
                `${config.api.baseURL}/auth/refresh-token`, 
                { refreshToken },
                {
                  headers: {
                    'Content-Type': 'application/json',
                    'Authorization': currentToken ? `Bearer ${currentToken}` : undefined
                  }
                }
              );
              
              console.log('Refresh token response:', response.data);
              
              const { token, refreshToken: newRefreshToken } = response.data;
              
              if (!token) {
                throw new Error('No access token in refresh response');
              }
              
              console.log('Token refresh successful');
              
              // Save the new tokens
              setAuthTokens(token, newRefreshToken || refreshToken);
              
              // Update the Authorization header for the original request
              originalRequest.headers['Authorization'] = `Bearer ${token}`;
              
              // Retry the original request with the new token
              console.log('Retrying original request with new token');
              return api(originalRequest);
              
            } catch (refreshError) {
              // If refresh token fails, logout the user
              console.error('Refresh token failed:', refreshError);
              clearAuthTokens();
              
              // Only redirect if we're not already on the login page
              if (!window.location.pathname.includes('/login')) {
                window.location.href = '/login';
              }
              
              return Promise.reject(refreshError);
            }
          } else {
            // If already retried or no refresh token, clear auth and redirect
            console.log('No refresh token available or already retried');
            clearAuthTokens();
            
            // Only redirect if we're not already on the login page
            if (!window.location.pathname.includes('/login')) {
              window.location.href = '/login';
            }
          }
          break;
          
        case 403:
          console.error('Forbidden:', data);
          // Redirect to unauthorized page or show access denied
          if (!window.location.pathname.includes('/unauthorized')) {
            window.location.href = '/unauthorized';
          }
          break;
          
        case 404:
          console.error('Not Found:', data);
          break;
          
        case 500:
          console.error('Server Error:', data);
          // Redirect to error page or show error message
          break;
          
        default:
          console.error('Unhandled Error:', data);
      }
    } else if (error.request) {
      // The request was made but no response was received
      console.error('No response received from server:', error.request);
    } else {
      // Something happened in setting up the request
      console.error('Error setting up request:', error.message);
    }
    
    return Promise.reject(error);
  }
);

/**
 * Set authentication tokens
 * @param {string} token - Access token
 * @param {string} refreshToken - Refresh token (optional)
 */
export const setAuthTokens = (token, refreshToken = null) => {
  try {
    if (token) {
      localStorage.setItem(config.auth.tokenKey, token);
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      console.log('Access token set in localStorage and axios defaults');
    }
    
    if (refreshToken) {
      localStorage.setItem(config.auth.refreshTokenKey, refreshToken);
      console.log('Refresh token set in localStorage');
    }
  } catch (error) {
    console.error('Error setting auth tokens:', error);
  }
};

/**
 * Clear authentication tokens
 */
export const clearAuthTokens = () => {
  try {
    console.log('Clearing auth tokens...');
    const tokenKey = config.auth.tokenKey;
    const refreshTokenKey = config.auth.refreshTokenKey;
    
    localStorage.removeItem(tokenKey);
    localStorage.removeItem(refreshTokenKey);
    delete api.defaults.headers.common['Authorization'];
    
    // Verify removal
    if (localStorage.getItem(tokenKey) || localStorage.getItem(refreshTokenKey)) {
      console.error('Failed to clear one or more tokens from localStorage');
    }
    
    console.log('Auth tokens cleared');
  } catch (error) {
    console.error('Error clearing auth tokens:', error);
  }
};

// For backward compatibility
export const setAuthToken = (token) => setAuthTokens(token);

// Export commonly used HTTP methods with consistent response handling
export const apiService = {
  get: (url, params = {}, config = {}) => api.get(url, { params, ...config }),
  post: (url, data = {}, config = {}) => {
    // Log the request details for debugging
    console.log('API POST Request:', {
      url: `${api.defaults.baseURL}${url}`,
      data,
      headers: {
        'Content-Type': 'application/json',
        ...config.headers,
      },
      withCredentials: api.defaults.withCredentials,
    });
    
    // Let axios handle the JSON stringification
    return api.post(url, data, {
      ...config,
      headers: {
        'Content-Type': 'application/json',
        ...config.headers,
      },
    }).then(response => {
      console.log('API Response:', {
        url: `${api.defaults.baseURL}${url}`,
        status: response.status,
        data: response.data,
        headers: response.headers,
      });
      return response;
    }).catch(error => {
      console.error('API Error:', {
        url: `${api.defaults.baseURL}${url}`,
        error: error.message,
        request: {
          data,
          headers: {
            'Content-Type': 'application/json',
            ...config.headers,
          },
        },
        response: error.response ? {
          status: error.response.status,
          data: error.response.data,
          headers: error.response.headers,
        } : 'No response',
      });
      return Promise.reject(error);
    });
  },
  put: (url, data = {}, config = {}) => {
    const processedData = typeof data === 'object' ? JSON.stringify(data) : data;
    return api.put(url, processedData, {
      ...config,
      headers: {
        'Content-Type': 'application/json',
        ...config.headers,
      },
    });
  },
  delete: (url, config = {}) => api.delete(url, config),
  patch: (url, data = {}, config = {}) => {
    const processedData = typeof data === 'object' ? JSON.stringify(data) : data;
    return api.patch(url, processedData, {
      ...config,
      headers: {
        'Content-Type': 'application/json',
        ...config.headers,
      },
    });
  },
};

export default api;
