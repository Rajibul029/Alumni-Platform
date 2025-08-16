import React, { useCallback } from 'react';
import { apiService } from '../api/api';
import { useApi } from './useApi';
import axios from 'axios';
import config from '../config/config'; // For API base URL

// Employment type options
const EMPLOYMENT_TYPES = [
  'Full-time', 'Part-time', 'Contract', 'Temporary', 'Internship', 'Volunteer'
];

// Experience level options
const EXPERIENCE_LEVELS = [
  'Entry Level', 'Mid Level', 'Senior Level', 'Executive'
];

// Sort options
const SORT_OPTIONS = {
  NEWEST: { field: 'createdAt', order: 'desc' },
  OLDEST: { field: 'createdAt', order: 'asc' },
  TITLE_ASC: { field: 'title', order: 'asc' },
  TITLE_DESC: { field: 'title', order: 'desc' },
  COMPANY_ASC: { field: 'company', order: 'asc' },
  COMPANY_DESC: { field: 'company', order: 'desc' },
  SALARY_DESC: { field: 'salary.max', order: 'desc' },
  SALARY_ASC: { field: 'salary.min', order: 'asc' },
  DEADLINE_ASC: { field: 'applicationDeadline', order: 'asc' },
};

// Default pagination settings
const DEFAULT_PAGINATION = {
  page: 1,
  limit: 10,
  total: 0,
  totalPages: 1,
};

/**
 * Hook for job-related API calls with filtering, sorting, and pagination support
 */
const useJobsApi = () => {

  /**
   * Get all jobs with filtering, sorting, and pagination
   * @param {Object} params - Query parameters
   * @param {Object} params.filters - Filter criteria
   * @param {string} params.filters.search - Search query string
   * @param {string} params.filters.company - Filter by company
   * @param {string} params.filters.location - Filter by location
   * @param {string} params.filters.employmentType - Filter by employment type
   * @param {string} params.filters.experienceLevel - Filter by experience level
   * @param {boolean} params.filters.isRemote - Filter remote jobs
   * @param {number} params.filters.minSalary - Minimum salary filter
   * @param {string[]} params.filters.skills - Array of skill names to filter by
   * @param {string} params.filters.status - Job status filter (default: 'published')
   * @param {Object} params.sort - Sort configuration
   * @param {string} params.sort.field - Field to sort by
   * @param {string} params.sort.order - Sort order (asc/desc)
   * @param {Object} params.pagination - Pagination settings
   * @param {number} params.pagination.page - Current page number
   * @param {number} params.pagination.limit - Items per page
   * @param {Object} options - useApi hook options
   */
  const useJobsList = (listOptions = {}, options = {}) => {
    // Use a ref to track the last request parameters
    const lastRequestRef = React.useRef();
    
    // Create a stable default options object
    const defaultOptions = React.useMemo(() => ({
      filters: {},
      sort: SORT_OPTIONS.NEWEST,
      pagination: { page: 1, limit: 10 }
    }), []);
    
    // Only update the request params when they actually change
    const requestParams = React.useMemo(() => {
      const params = {
        filters: { ...defaultOptions.filters, ...listOptions.filters },
        sort: listOptions.sort || defaultOptions.sort,
        pagination: { ...defaultOptions.pagination, ...listOptions.pagination }
      };
      
      // Check if the params have actually changed
      const paramsString = JSON.stringify(params);
      if (lastRequestRef.current?.paramsString === paramsString) {
        return lastRequestRef.current.params;
      }
      
      const newRequest = { params, paramsString };
      lastRequestRef.current = newRequest;
      return params;
    }, [
      listOptions.filters,
      listOptions.sort,
      listOptions.pagination,
      defaultOptions
    ]);
    
    const { filters, sort, pagination } = requestParams;
    
    console.log('[useJobsList] Using params:', { filters, sort, pagination });
    
    const fetchJobs = useCallback(
      async (overrides = {}) => {
        console.log('[useJobsList] Fetching jobs with filters:', filters);
        
        // Create a controller for the fetch request to support cancellation
        const controller = new AbortController();
        const signal = controller.signal;
        
        // Set a timeout for the request
        const timeoutId = setTimeout(() => {
          controller.abort('Request timed out');
        }, 10000); // 10 second timeout

        try {
          // Merge all parameters
          const mergedFilters = { ...filters, ...(overrides.filters || {}) };
          const mergedSort = overrides.sort || sort;
          const mergedPagination = { ...pagination, ...(overrides.pagination || {}) };
          
          const queryParams = new URLSearchParams();
          
          // Add filters to query params
          Object.entries(mergedFilters).forEach(([key, value]) => {
            if (Array.isArray(value)) {
              value.forEach(item => queryParams.append(key, item));
            } else if (value !== undefined && value !== null) {
              queryParams.append(key, value);
            }
          });

          // Add sort and pagination
          if (mergedSort) {
            // Handle sort object properly
            if (typeof mergedSort === 'object' && mergedSort !== null) {
              queryParams.append('sort', JSON.stringify(mergedSort));
            } else {
              queryParams.append('sort', mergedSort);
            }
          }
          
          // Set a high limit to get all jobs at once
          const page = 1;
          const limit = 1000; // High limit to get all jobs
          
          queryParams.append('page', page);
          queryParams.append('limit', limit);
          
          console.log('[useJobsList] Pagination params:', { page, limit });
          
          // Ensure status is set (default to published)
          if (!queryParams.has('status')) {
            queryParams.append('status', 'published');
          }

          console.log('[useJobsList] Making API request to /jobs with params:', queryParams.toString());
          
          const response = await apiService.get(`/jobs?${queryParams.toString()}`, { signal });
          clearTimeout(timeoutId);
          
          console.log('[useJobsList] Jobs API Response:', response);
          
          // Handle the backend response structure
          let responseData = [];
          let responsePagination = {
            total: 0,
            totalPages: 1,
            currentPage: 1,
            limit: limit
          };
          
          // Check for standard API response format
          if (response.data && response.data.success !== undefined) {
            // Handle success: true format
            responseData = response.data.data || [];
            responsePagination = {
              total: response.data.pagination?.total || responseData.length,
              totalPages: response.data.pagination?.totalPages || 1,
              currentPage: response.data.pagination?.currentPage || 1,
              limit: response.data.pagination?.limit || limit
            };
          } 
          // Fallback to direct array or other formats if needed
          else if (Array.isArray(response.data)) {
            responseData = response.data;
            responsePagination.total = responseData.length;
          } else if (response.data && Array.isArray(response.data.data)) {
            responseData = response.data.data;
            responsePagination = {
              total: response.data.pagination?.total || responseData.length,
              totalPages: response.data.pagination?.totalPages || 1,
              currentPage: response.data.pagination?.currentPage || 1,
              limit: response.data.pagination?.limit || limit
            };
          }
          
          console.log('[useJobsList] Response pagination:', responsePagination);
          
          const result = {
            data: responseData,
            total: responsePagination.total,
            totalPages: responsePagination.totalPages,
            page: responsePagination.currentPage,
            limit: responsePagination.limit,
          };
          
          console.log('[useJobsList] Transformed jobs data:', result);
          return result;
          
        } catch (error) {
          clearTimeout(timeoutId);
          if (error.name === 'AbortError') {
            console.log('[useJobsList] Request was aborted');
            return { data: [], total: 0, totalPages: 0, page: 1, limit: 10 };
          }
          console.error('[useJobsList] Error fetching jobs:', error);
          throw error;
        }
      },
      [filters, sort, pagination]
    );

    return useApi(fetchJobs, { manual: false, ...options });
  };

  /**
   * Get single job by ID
   */
  const useJob = (id, options = {}) => {
    const fetchJob = useCallback(
      async () => {
        const response = await apiService.get(`/jobs/${id}`);
        console.log('Single Job API Response:', response);
        return response.data?.data || null;
      },
      [id]
    );
    return useApi(fetchJob, { manual: !id, ...options });
  };

  /**
   * Create new job posting
   */
  const createJob = useCallback(async (jobData) => {
    try {
      const response = await apiService.post('/jobs', jobData);
      return response.data;
    } catch (error) {
      console.error('Failed to create job posting:', error);
      throw error;
    }
  }, []);

  /**
   * Update job posting
   */
  const updateJob = useCallback(async (id, updates) => {
    try {
      const response = await apiService.put(`/jobs/${id}`, updates);
      return response;
    } catch (error) {
      console.error('Failed to update job posting:', error);
      throw error;
    }
  }, []);

  /**
   * Delete job posting
   */
  const deleteJob = useCallback(async (id) => {
    try {
      const response = await apiService.delete(`/jobs/${id}`);
      return response;
    } catch (error) {
      console.error('Failed to delete job posting:', error);
      throw error;
    }
  }, []);

  /**
   * Apply to a job with optional file upload
   */
  const applyToJob = useCallback(async (jobId, applicationData, file) => {
    try {
      let resumeUrl = applicationData.resume;
      
      // Handle file upload if present
      if (file) {
        const formData = new FormData();
        formData.append('resume', file);
        
        const uploadResponse = await axios.post(
          `${config.api.baseURL}/upload/resume`,
          formData,
          {
            headers: {
              'Content-Type': 'multipart/form-data',
              'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
          }
        );
        
        resumeUrl = uploadResponse.data.url;
      }

      const response = await apiService.post(
        `/jobs/${jobId}/apply`,
        { ...applicationData, resume: resumeUrl }
      );
      
      return response.data;
    } catch (error) {
      console.error('Failed to apply to job:', error);
      throw error;
    }
  }, []);

  /**
   * Update application status (employer/admin only)
   */
  const updateApplicationStatus = useCallback(async (jobId, applicationId, status, notes = '') => {
    try {
      const response = await apiService.patch(
        `/jobs/${jobId}/applications/${applicationId}`,
        { status, notes }
      );
      return response.data;
    } catch (error) {
      console.error('Failed to update application status:', error);
      throw error;
    }
  }, []);

  /**
   * Get applications for a job (employer/admin only)
   */
  const useJobApplications = (jobId, options = {}) => {
    const fetchApplications = useCallback(
      async () => {
        const response = await apiService.get(`/jobs/${jobId}/applications`);
        return response.data || [];
      },
      [jobId]
    );
    return useApi(fetchApplications, { manual: !jobId, ...options });
  };

  /**
   * Search jobs with query, filters, and pagination
   * @deprecated Use useJobsList with filters.search instead
   */
  const searchJobs = useCallback(async (query, filters = {}, pagination = {}) => {
    try {
      const response = await apiService.get('/jobs/search', { 
        q: query, 
        ...filters,
        page: pagination.page,
        limit: pagination.limit,
      });
      
      return {
        data: response.data || [],
        pagination: {
          page: response.page || 1,
          limit: response.limit || 10,
          total: response.total || 0,
          totalPages: response.totalPages || 1,
        },
      };
    } catch (error) {
      console.error('Job search failed:', error);
      throw error;
    }
  }, []);
  
  /**
   * Get filter options for jobs
   */
  const useJobFilterOptions = (options = {}) => {
    const fetchFilterOptions = useCallback(async () => {
      try {
        const response = await apiService.get('/jobs/filter-options');
        // The response is already the data object with companies, locations, etc.
        return {
          companies: response.companies || [],
          locations: response.locations || [],
          employmentTypes: response.employmentTypes || EMPLOYMENT_TYPES,
          experienceLevels: response.experienceLevels || EXPERIENCE_LEVELS,
          skills: response.skills || [],
        };
      } catch (error) {
        console.error('Failed to fetch job filter options:', error);
        // Return default values if the request fails
        return {
          companies: [],
          locations: [],
          employmentTypes: EMPLOYMENT_TYPES,
          experienceLevels: EXPERIENCE_LEVELS,
          skills: [],
        };
      }
    }, []);

    return useApi(fetchFilterOptions, { manual: false, ...options });
  };

  return {
    // Data fetching
    useJobsList,
    useJob,
    useJobApplications,
    useJobFilterOptions,
    
    // Mutations
    createJob,
    updateJob,
    deleteJob,
    applyToJob,
    updateApplicationStatus,
    
    // Search (legacy)
    searchJobs,
    
    // Constants
    SORT_OPTIONS,
    EMPLOYMENT_TYPES,
    EXPERIENCE_LEVELS,
  };
};

// Export the hook as default and constants as named exports
export default useJobsApi;
export { SORT_OPTIONS, EMPLOYMENT_TYPES, EXPERIENCE_LEVELS };
