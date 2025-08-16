import { useCallback } from 'react';
import { apiService } from '../api/api';
import { useApi } from './useApi';

/**
 * Hook for events-related API calls
 */
const useEventsApi = () => {
  /**
   * Get all events with optional filters
   */
  const useEventsList = (filters = {}, options = {}) => {
    const fetchEvents = useCallback(
      (params) => apiService.get('/events', { ...filters, ...params }),
      [filters]
    );
    return useApi(fetchEvents, { manual: false, ...options });
  };

  /**
   * Get single event by ID
   */
  const useEvent = (id, options = {}) => {
    const fetchEvent = useCallback(
      () => apiService.get(`/events/${id}`),
      [id]
    );
    return useApi(fetchEvent, { manual: !id, ...options });
  };

  /**
   * Create new event
   */
  const createEvent = useCallback(async (eventData) => {
    try {
      const response = await apiService.post('/events', eventData);
      return response;
    } catch (error) {
      console.error('Failed to create event:', error);
      throw error;
    }
  }, []);

  /**
   * Update event
   */
  const updateEvent = useCallback(async (id, updates) => {
    try {
      const response = await apiService.put(`/events/${id}`, updates);
      return response;
    } catch (error) {
      console.error('Failed to update event:', error);
      throw error;
    }
  }, []);

  /**
   * Delete event
   */
  const deleteEvent = useCallback(async (id) => {
    try {
      const response = await apiService.delete(`/events/${id}`);
      return response;
    } catch (error) {
      console.error('Failed to delete event:', error);
      throw error;
    }
  }, []);

  /**
   * Register for an event
   */
  const registerForEvent = useCallback(async (eventId, registrationData = {}) => {
    try {
      const response = await apiService.post(`/events/${eventId}/register`, registrationData);
      return response;
    } catch (error) {
      console.error('Failed to register for event:', error);
      throw error;
    }
  }, []);

  /**
   * Get event registrations (for event organizer)
   */
  const useEventRegistrations = (eventId, options = {}) => {
    const fetchRegistrations = useCallback(
      () => apiService.get(`/events/${eventId}/registrations`),
      [eventId]
    );
    return useApi(fetchRegistrations, { manual: !eventId, ...options });
  };

  /**
   * Get upcoming events
   */
  const useUpcomingEvents = (limit = 5, options = {}) => {
    const fetchUpcomingEvents = useCallback(
      () => apiService.get('/events/upcoming', { limit }),
      [limit]
    );
    return useApi(fetchUpcomingEvents, { manual: false, ...options });
  };

  return {
    useEventsList,
    useEvent,
    createEvent,
    updateEvent,
    deleteEvent,
    registerForEvent,
    useEventRegistrations,
    useUpcomingEvents,
  };
};

export { useEventsApi };
