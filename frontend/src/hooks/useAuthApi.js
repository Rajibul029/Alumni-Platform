import { useCallback } from 'react';
import { apiService } from '../api/api';
import { useApi } from './useApi';

/**
 * Hook for authentication-related API calls
 */
const useAuthApi = () => {
  /**
   * Login user and store token
   */
  const login = useCallback(async (credentials) => {
    try {
      const response = await apiService.post('/auth/login', credentials);
      
      // The token is in the root of the response object
      if (response?.token) {
        localStorage.setItem('alumni_platform_token', response.token);
        // Update axios default headers with the new token
        apiService.defaults.headers.common['Authorization'] = `Bearer ${response.token}`;
        console.log('Token stored and headers updated');
      } else {
        console.warn('No token received in login response:', response);
      }
      
      return response;
    } catch (error) {
      console.error('Login failed:', error);
      // Clear any existing token on login failure
      localStorage.removeItem('alumni_platform_token');
      delete apiService.defaults.headers.common['Authorization'];
      throw error;
    }
  }, []);

  /**
   * Register new user
   */
  const register = useCallback(async (userData) => {
    try {
      const response = await apiService.post('/auth/register', userData);
      return response;
    } catch (error) {
      console.error('Registration failed:', error);
      throw error;
    }
  }, []);

  /**
   * Request password reset
   */
  const requestPasswordReset = useCallback(async (email) => {
    try {
      const response = await apiService.post('/auth/forgot-password', { email });
      return response;
    } catch (error) {
      console.error('Password reset request failed:', error);
      throw error;
    }
  }, []);

  /**
   * Reset password with token
   */
  const resetPassword = useCallback(async ({ token, password }) => {
    try {
      const response = await apiService.post('/auth/reset-password', { token, password });
      return response;
    } catch (error) {
      console.error('Password reset failed:', error);
      throw error;
    }
  }, []);

  /**
   * Get current user profile
   */
  const useProfile = (options = {}) => {
    const fetchProfile = useCallback(() => apiService.get('/auth/me'), []);
    return useApi(fetchProfile, { manual: false, ...options });
  };

  return {
    login,
    register,
    requestPasswordReset,
    resetPassword,
    useProfile,
  };
};

export { useAuthApi };
