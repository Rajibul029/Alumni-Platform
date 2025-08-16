import { useState, useCallback, useRef, useEffect } from 'react';
import { apiService } from '../api/api';

/**
 * Custom hook for making API calls with loading and error states
 * @param {Function} apiCall - The API call function that returns a promise
 * @param {Object} options - Options for the hook
 * @param {boolean} options.initialLoading - Whether to set loading to true initially
 * @param {boolean} options.manual - If true, the API call won't be made automatically
 * @param {Array} options.deps - Dependencies that should trigger the API call when changed
 * @returns {Object} - The API call result, loading state, error, and call function
 */
const useApi = (apiCall, options = {}) => {
  const {
    initialLoading = false,
    manual = false,
    deps = [],
    ...callOptions
  } = options;
  
  // Use a ref to track the last call's dependencies for comparison
  const lastDepsRef = useRef([]);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(initialLoading);
  const [error, setError] = useState(null);
  const isMounted = useRef(true);

  const execute = useCallback(async (params) => {
    // Create a controller for the request
    const controller = new AbortController();
    const requestId = Math.random().toString(36).substr(2, 9);
    
    // Set a timeout for the request
    const timeoutId = setTimeout(() => {
      controller.abort('Request timed out');
    }, 15000); // 15 second timeout
    
    console.log(`[useApi][${requestId}] Starting API call`);
    
    if (!isMounted.current) {
      console.log(`[useApi][${requestId}] Component unmounted before API call`);
      clearTimeout(timeoutId);
      return null;
    }

    console.log(`[useApi][${requestId}] Setting loading to true`);
    setLoading(true);
    setError(null);

    try {
      const callParams = { ...(params || callOptions), signal: controller.signal };
      console.log(`[useApi][${requestId}] Making API call with params:`, callParams);
      
      const response = await apiCall(callParams);
      clearTimeout(timeoutId);
      
      if (!isMounted.current) {
        console.log(`[useApi][${requestId}] Component unmounted, discarding response`);
        return null;
      }
      
      console.log(`[useApi][${requestId}] API call successful`);
      setData(response);
      return response;
      
    } catch (err) {
      clearTimeout(timeoutId);
      
      if (err.name === 'AbortError') {
        console.log(`[useApi][${requestId}] Request was aborted`);
        if (!isMounted.current) return null;
        setError({ message: 'Request was cancelled' });
      } else {
        console.error(`[useApi][${requestId}] API call failed:`, err);
        if (isMounted.current) {
          const errorData = err.response?.data || { message: err.message || 'An error occurred' };
          setError(errorData);
        }
      }
      
      if (isMounted.current) {
        throw err;
      }
      return null;
      
    } finally {
      if (isMounted.current) {
        console.log(`[useApi][${requestId}] Setting loading to false`);
        setLoading(false);
      } else {
        console.log(`[useApi][${requestId}] Component unmounted, skipping state update`);
      }
    }
  }, [apiCall, ...Object.values(callOptions)]);

  // Auto-execute on mount if not manual
  useEffect(() => {
    let isSubscribed = true;
    isMounted.current = true;
    
    // Check if dependencies have actually changed
    const depsChanged = deps.length === 0 || 
      !lastDepsRef.current || 
      !deps.every((dep, i) => Object.is(dep, lastDepsRef.current[i]));
    
    const fetchData = async () => {
      if (!manual && isMounted.current && depsChanged) {
        try {
          lastDepsRef.current = deps;
          console.log('[useApi] Auto-executing API call with changed dependencies');
          await execute();
        } catch (error) {
          // Error is already handled in execute()
          console.error('[useApi] Error in auto-execute:', error);
        }
      } else if (!depsChanged) {
        console.log('[useApi] Skipping API call - dependencies unchanged');
      }
    };

    fetchData();

    // Cleanup function
    return () => {
      console.log('[useApi] Component unmounting, cleaning up');
      isSubscribed = false;
      isMounted.current = false;
    };
  }, [execute, manual, ...deps]);

  return { data, loading, error, execute };
};

export { useApi };
