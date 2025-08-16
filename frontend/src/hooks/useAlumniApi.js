import { useCallback } from 'react';
import { apiService } from '../api/api';
import { useApi } from './useApi';

/**
 * Hook for alumni-related API calls
 */
const useAlumniApi = () => {
  /**
   * Get all alumni with optional filters
   */
  const useAlumniList = (filters = {}, options = {}) => {
    const fetchAlumni = useCallback(
      (params) => apiService.get('/alumni', { ...filters, ...params }),
      [filters]
    );
    return useApi(fetchAlumni, { manual: false, ...options });
  };

  /**
   * Get single alumni by ID
   */
  const useAlumni = (id, options = {}) => {
    const fetchAlumni = useCallback(
      () => apiService.get(`/alumni/${id}`),
      [id]
    );
    return useApi(fetchAlumni, { manual: !id, ...options });
  };

  /**
   * Create new alumni profile
   */
  const createAlumni = useCallback(async (alumniData) => {
    try {
      const response = await apiService.post('/alumni', alumniData);
      return response;
    } catch (error) {
      console.error('Failed to create alumni profile:', error);
      throw error;
    }
  }, []);

  /**
   * Update alumni profile
   */
  const updateAlumni = useCallback(async (id, updates) => {
    try {
      const response = await apiService.put(`/alumni/${id}`, updates);
      return response;
    } catch (error) {
      console.error('Failed to update alumni profile:', error);
      throw error;
    }
  }, []);

  /**
   * Delete alumni profile
   */
  const deleteAlumni = useCallback(async (id) => {
    try {
      const response = await apiService.delete(`/alumni/${id}`);
      return response;
    } catch (error) {
      console.error('Failed to delete alumni profile:', error);
      throw error;
    }
  }, []);

  /**
   * Search alumni with query
   */
  const searchAlumni = useCallback(async (query) => {
    try {
      const response = await apiService.get('/alumni/search', { q: query });
      return response;
    } catch (error) {
      console.error('Alumni search failed:', error);
      throw error;
    }
  }, []);

  return {
    useAlumniList,
    useAlumni,
    createAlumni,
    updateAlumni,
    deleteAlumni,
    searchAlumni,
  };
};

export { useAlumniApi };
