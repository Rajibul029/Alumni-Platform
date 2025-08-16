import React, { useState, useCallback, useEffect } from 'react';
import { 
  FiBriefcase, 
  FiPlus, 
  FiEdit2, 
  FiTrash2, 
  FiClock, 
  FiDollarSign, 
  FiMapPin, 
  FiExternalLink,
  FiFilter,
  FiX,
  FiSearch,
  FiChevronDown,
  FiChevronUp,
  FiCheckCircle,
  FiXCircle,
  FiClock as FiPendingIcon
} from 'react-icons/fi';
import { format } from 'date-fns';
import { useUser } from '../context/UserContext';
import useJobsApi from '../hooks/useJobsApi';
import { SORT_OPTIONS } from '../hooks/useJobsApi';
import JobModal from '../components/JobModal';
import JobFilters from '../components/JobFilters';
import Pagination from '../components/Pagination';
import JobApplicationModal from '../components/JobApplicationModal';
import ConfirmationDialog from '../components/ConfirmationDialog';
import Button from '../components/Button';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';

export default function JobsPage() {
  const [jobs_Data, setJobsData] = useState(null);
  const { user } = useUser();
  const [showJobModal, setShowJobModal] = useState(false);
  const [isApplicationModalOpen, setIsApplicationModalOpen] = useState(false);
  const [selectedJob, setSelectedJob] = useState(null);
  const [editingJob, setEditingJob] = useState(null);
  const [jobToDelete, setJobToDelete] = useState(null);
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);
  const [selectedJobId, setSelectedJobId] = useState(null);
  const [jobForm, setJobForm] = useState({
    title: '',
    company: '',
    location: '',
    description: '',
    requirements: '',
    skills: [],
    employmentType: 'Full-time',
    experienceLevel: 'Mid Level',
    salary: {
      min: '',
      max: '',
      currency: 'USD',
      period: 'year',
      isPublic: true
    },
    isRemote: false,
    applicationDeadline: '',
    contactEmail: '',
    status: 'published'
  });
  
  const initialJobForm = { ...jobForm };
  
  // Filter, sort, and pagination state
  const [filters, setFilters] = useState({
    search: '',
    company: '',
    location: '',
    employmentType: '',
    experienceLevel: '',
    isRemote: false,
    minSalary: '',
    skills: [],
    status: 'published'
  });
  
  const [sort, setSort] = useState(SORT_OPTIONS.NEWEST);
  
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 1000, // Increased limit to show all jobs
    total: 0,
    totalPages: 1,
  });
  
  // Job application state
  const [applicationStatus, setApplicationStatus] = useState({});

  // Use the jobs API hook with filtering, sorting, and pagination
  const {
    useJobsList,
    useJobFilterOptions,
    useJobApplications,
    createJob,
    updateJob,
    deleteJob,
    applyToJob,
    updateApplicationStatus,
    EMPLOYMENT_TYPES,
    EXPERIENCE_LEVELS
  } = useJobsApi();
  
  // Fetch filter options
  const { data: filterOptions } = useJobFilterOptions();
  
  // Fetch jobs with current filters, sort, and pagination
  const { 
    data: jobsData, 
    loading, 
    error,
    execute: fetchJobs
  } = useJobsList({
    filters: {
      ...filters,
      // Only show published jobs to non-admin users
      ...(user?.role !== 'admin' && { status: 'published' })
    },
    sort,
    pagination: {
      page: pagination.page,
      limit: pagination.limit,
    },
  });

  
  // Set the first job as selected for applications
  useEffect(() => {
    if (jobsData?.data?.length > 0 && !selectedJobId) {
      setSelectedJobId(jobsData.data[0]._id);
    }
  }, [jobsData, selectedJobId]);

  // Fetch applications for the selected job
  const { data: userApplications } = useJobApplications(selectedJobId || '', {
    manual: !selectedJobId
  });
  
  // Check if user has already applied to jobs
  useEffect(() => {
    if (userApplications) {
      const statusMap = {};
      userApplications.forEach(app => {
        statusMap[app.job] = app.status;
      });
      setApplicationStatus(statusMap);
    }
  }, [userApplications]);
  
  // Function to fetch all jobs and update state
  const fetchAllJobs = useCallback(async () => {
    try {
      const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}/jobs?limit=1000`);
      const data = await response.json();
      
      // Log the raw API response
      console.log('All jobs in database:', {
        count: data.data?.length || data.length || 0,
        jobs: data.data || data || []
      });
      
      // If we have a jobsData state, update it to match the direct API response
      if (jobsData) {
        const updatedJobsData = {
          ...jobsData,
          data: data.data || data || [],
          total: data.pagination?.total || data.length || 0,
          totalPages: data.pagination?.totalPages || 1,
          page: 1,
          limit: 1000
        };
        
        console.log('Updated jobsData to match direct API response:', updatedJobsData);
        console.log('jobsData state:', jobsData);
        
        return updatedJobsData;
      }

    } catch (error) {
      console.error('Error fetching all jobs:', error);
    }
    return jobsData;
  }, [jobsData]);

  // Sync jobsData with direct API response when component mounts or jobsData changes
  useEffect(() => {
    const syncJobsData = async () => {
      const syncedData = await fetchAllJobs();
      if (syncedData && JSON.stringify(syncedData) !== JSON.stringify(jobsData)) {
        // Update state with synced data if different
        setJobsData(syncedData);
      }
    };
    
    syncJobsData();
  }, [fetchAllJobs]);

  // Log jobsData when it changes
  useEffect(() => {
    if (jobsData) {
      console.log('Jobs data state:', {
        jobs: jobsData.data?.length,
        total: jobsData.total,
        totalPages: jobsData.totalPages,
        currentPage: jobsData.page,
        limit: jobsData.limit
      });
      
      // Update pagination state with the response data
      setPagination({
        total: jobsData.total || 0,
        totalPages: jobsData.totalPages || 1,
        page: jobsData.page || 1,
        limit: jobsData.limit || 10
      });

      // Fetch all jobs to verify count (for debugging)
      fetchAllJobs();
    }
  }, [jobsData, fetchAllJobs]);

  const jobs = jobsData?.data || [];
  
  // Handler for filter changes
  const handleFilterChange = (newFilters) => {
    setFilters(prev => ({
      ...prev,
      ...newFilters,
      // Reset to first page when filters change
      page: 1
    }));
  };
  
  // Handler for clearing all filters
  const handleClearFilters = () => {
    setFilters({
      search: '',
      company: '',
      location: '',
      employmentType: '',
      experienceLevel: '',
      isRemote: false,
      minSalary: '',
      skills: [],
      status: 'published'
    });
  };
  
  // Handler for sort changes
  const handleSortChange = (newSort) => {
    setSort(SORT_OPTIONS[newSort] || SORT_OPTIONS.NEWEST);
  };
  
  // Handler for job application
  const handleApply = async (jobId, applicationData) => {
    try {
      await applyToJob(jobId, applicationData);
      // Refresh jobs to update application status
      await refetchJobs();
      return { success: true };
    } catch (error) {
      console.error('Application failed:', error);
      return { success: false, error: error.message };
    }
  };
  
  // Handler for updating application status (for employers/admins)
  const handleUpdateApplicationStatus = async (jobId, applicationId, status, notes = '') => {
    try {
      await updateApplicationStatus(jobId, applicationId, status, notes);
      // Refresh applications
      if (selectedJob) {
        // Refresh job details if a job is selected
        // This would be implemented if you have a job details view
      }
      return { success: true };
    } catch (error) {
      console.error('Failed to update application status:', error);
      return { success: false, error: error.message };
    }
  };
  
  // Handle page changes
  const handlePageChange = (newPage) => {
    setPagination(prev => ({
      ...prev,
      page: newPage,
    }));
    
    // Scroll to top of job listings
    window.scrollTo({ top: 450, behavior: 'smooth' });
  };

  const handleAddJob = () => {
    setEditingJob(null);
    setJobForm(initialJobForm);
    setShowJobModal(true);
  };

  const handleJobChange = (e) => {
    const { name, value, type, checked, files } = e.target;
    
    // Handle nested fields (like salary.min, salary.max, etc.)
    if (name.includes('.')) {
      const [parent, child] = name.split('.');
      setJobForm(prev => ({
        ...prev,
        [parent]: {
          ...prev[parent],
          [child]: type === 'checkbox' ? checked : value
        }
      }));
    } 
    // Handle file inputs
    else if (type === 'file') {
      setJobForm(prev => ({
        ...prev,
        [name]: files[0]
      }));
    }
    // Handle checkboxes
    else if (type === 'checkbox') {
      setJobForm(prev => ({
        ...prev,
        [name]: checked
      }));
    }
    // Handle regular inputs
    else {
      setJobForm(prev => ({
        ...prev,
        [name]: value
      }));
    }
  };

  const handleJobSubmit = async (e) => {
    e.preventDefault();
    
    try {
      if (editingJob) {
        await updateJob(editingJob._id, jobForm);
      } else {
        await createJob(jobForm);
      }
      
      // Refresh jobs list by calling fetchJobs with current filters and pagination
      if (typeof fetchJobs === 'function') {
        await fetchJobs({
          filters: {
            ...filters,
            ...(user?.role !== 'admin' && { status: 'published' })
          },
          sort,
          pagination: {
            page: pagination.page,
            limit: pagination.limit
          }
        });
      } else {
        console.warn('fetchJobs is not available');
      }
      
      // Close modal and reset form
      setShowJobModal(false);
      setJobForm(initialJobForm);
      setEditingJob(null);
      
      return { success: true };
    } catch (error) {
      console.error('Error saving job:', error);
      return { 
        success: false, 
        error: error.response?.data?.message || 'Failed to save job' 
      };
    }
  };

  const handleEditJob = (job) => {
    setEditingJob(job);
    setJobForm({
      ...job,
      applicationDeadline: job.applicationDeadline ? format(new Date(job.applicationDeadline), 'yyyy-MM-dd') : ''
    });
    setShowJobModal(true);
  };

  const handleDeleteClick = (job) => {
    setJobToDelete(job);
  };

  const confirmDelete = async () => {
    if (jobToDelete) {
      await deleteJob(jobToDelete._id);
      setJobToDelete(null);
    }
  };

  const handleApplyClick = (job) => {
    setSelectedJob(job);
    setIsApplicationModalOpen(true);
  };
  
  const handleApplicationSubmit = async (formData) => {
    if (!selectedJob) return { success: false, error: 'No job selected' };
    
    try {
      // Get the resume file if it exists
      const resumeFile = formData.get('resume');
      
      // Prepare application data
      const applicationData = {
        fullName: formData.get('fullName'),
        email: formData.get('email'),
        phone: formData.get('phone'),
        coverLetter: formData.get('coverLetter'),
        linkedinUrl: formData.get('linkedinUrl'),
        githubUrl: formData.get('githubUrl'),
        portfolioUrl: formData.get('portfolioUrl'),
        resume: '' // Will be set after file upload if needed
      };
      
      // Submit application with file handling
      const result = await handleApply(selectedJob._id, {
        ...applicationData,
        resume: resumeFile
      });
      
      if (result.success) {
        setIsApplicationModalOpen(false);
        setSelectedJob(null);
        // Update application status in local state
        setApplicationStatus(prev => ({
          ...prev,
          [selectedJob._id]: 'pending'
        }));
      }
      
      return result;
    } catch (error) {
      console.error('Failed to submit application:', error);
      return { 
        success: false, 
        error: error.response?.data?.message || 'Failed to submit application' 
      };
    }
  };
  
  // Helper to render application status badge
  const renderApplicationStatus = (jobId) => {
    const status = applicationStatus[jobId];
    if (!status) return null;
    
    const statusConfig = {
      pending: { 
        icon: <FiClock className="mr-1.5 h-4 w-4 text-yellow-500" />, 
        bg: 'bg-yellow-100 text-yellow-800' 
      },
      reviewed: { 
        icon: <FiCheckCircle className="mr-1.5 h-4 w-4 text-blue-500" />, 
        bg: 'bg-blue-100 text-blue-800' 
      },
      accepted: { 
        icon: <FiCheckCircle className="mr-1.5 h-4 w-4 text-green-500" />, 
        bg: 'bg-green-100 text-green-800' 
      },
      rejected: { 
        icon: <FiXCircle className="mr-1.5 h-4 w-4 text-red-500" />, 
        bg: 'bg-red-100 text-red-800' 
      },
    };
    
    const config = statusConfig[status] || statusConfig.pending;
    
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.bg} mt-2`}>
        {config.icon}
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };

  const isEmployerOrAdmin = user?.role === 'employer' || user?.role === 'admin';

  return (
    <div className="bg-gray-50 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="lg:flex lg:items-center lg:justify-between mb-8">
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl font-bold leading-7 text-gray-900 sm:text-3xl sm:truncate">
              Job Listings
            </h1>
            <p className="mt-2 text-sm text-gray-500">
              Browse and apply to the latest job opportunities
            </p>
          </div>
          
          {user && (user.role === 'employer' || user.role === 'admin') && (
            <div className="mt-4 flex lg:mt-0 lg:ml-4">
              <button
                type="button"
                onClick={handleAddJob}
                className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                <FiPlus className="-ml-1 mr-2 h-5 w-5" />
                Post a Job
              </button>
            </div>
          )}
        </div>
        
        {/* Filters and Sort */}
        <div className="mb-6">
          <JobFilters
            filters={filters}
            sort={sort}
            filterOptions={filterOptions}
            onFilterChange={handleFilterChange}
            onSortChange={handleSortChange}
            onClearFilters={handleClearFilters}
            sortOptions={SORT_OPTIONS}
            employmentTypes={EMPLOYMENT_TYPES}
            experienceLevels={EXPERIENCE_LEVELS}
          />
        </div>

        {/* Loading State */}
        {loading && !error && (
        <div className="flex justify-center items-center py-12">
          <LoadingSpinner size="lg" />
          <span className="ml-3 text-gray-600">Loading jobs...</span>
        </div>
      )}

      {/* Error State */}
      {error && !loading && (
        <div className="rounded-md bg-red-50 p-4 mb-6">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-red-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">
                Failed to load jobs
              </h3>
              <div className="mt-2 text-sm text-red-700">
                <p>{error.message || 'An error occurred while loading jobs. Please try again.'}</p>
              </div>
              <div className="mt-4">
                <button
                  onClick={refetchJobs}
                  className="bg-red-50 text-sm font-medium text-red-700 hover:text-red-600 focus:outline-none focus:underline transition duration-150 ease-in-out"
                >
                  Try again
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && jobs.length === 0 && (
        <div className="text-center py-12">
          <svg
            className="mx-auto h-12 w-12 text-gray-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1}
              d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
            />
          </svg>
          <h3 className="mt-2 text-sm font-medium text-gray-900">
            {Object.values(filters).some(Boolean) 
              ? 'No jobs match your filters' 
              : 'No jobs found'}
          </h3>
          <p className="mt-1 text-sm text-gray-500">
            {Object.values(filters).some(Boolean)
              ? 'Try adjusting your search or filter criteria.'
              : 'There are currently no job postings. Check back later.'}
          </p>
          {Object.values(filters).some(Boolean) && (
            <div className="mt-4">
              <button
                type="button"
                onClick={handleClearFilters}
                className="inline-flex items-center px-3 py-1.5 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                Clear all filters
              </button>
            </div>
          )}
          {user && (user.role === 'employer' || user.role === 'admin') && !Object.values(filters).some(Boolean) && (
            <div className="mt-6">
              <button
                onClick={handleAddJob}
                className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                <FiPlus className="-ml-1 mr-2 h-5 w-5" />
                Post a Job
              </button>
            </div>
          )}
        </div>
      )}

      {/* Jobs Grid */}
      {!loading && !error && jobs.length > 0 && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {jobs.map(job => (
              <div key={job._id} className="bg-white overflow-hidden shadow rounded-lg">
                <div className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <div className="flex-shrink-0 bg-blue-100 rounded-md p-3">
                        <FiBriefcase className="h-6 w-6 text-blue-600" />
                      </div>
                      <div className="ml-4">
                        <h3 className="text-lg font-medium text-gray-900">{job.title}</h3>
                        <p className="text-sm font-medium text-gray-500">{job.company}</p>
                      </div>
                    </div>
                    {job.isRemote && (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        Remote
                      </span>
                    )}
                  </div>
                  
                  <div className="mt-4">
                    <div className="flex items-center text-sm text-gray-500">
                      <FiMapPin className="flex-shrink-0 mr-1.5 h-5 w-5 text-gray-400" />
                      <span>{job.location || 'Location not specified'}</span>
                    </div>
                    <div className="mt-2 flex items-center text-sm text-gray-500">
                      <FiBriefcase className="flex-shrink-0 mr-1.5 h-5 w-5 text-gray-400" />
                      <span>{job.employmentType || 'Full-time'}</span>
                    </div>
                    {job.salary && (
                      <div className="mt-2 flex items-center text-sm text-gray-500">
                        <FiDollarSign className="flex-shrink-0 mr-1.5 h-5 w-5 text-gray-400" />
                        <span>
                          {job.salary.min ? `$${job.salary.min.toLocaleString()}` : 'Negotiable'}
                          {job.salary.max ? ` - $${job.salary.max.toLocaleString()}` : ''}
                          {job.salary.currency && ` ${job.salary.currency}`}
                          {job.salary.period && ` / ${job.salary.period}`}
                        </span>
                      </div>
                    )}
                    {job.applicationDeadline && (
                      <div className="mt-2 flex items-center text-sm text-gray-500">
                        <FiClock className="flex-shrink-0 mr-1.5 h-5 w-5 text-gray-400" />
                        <span>Apply by {format(new Date(job.applicationDeadline), 'MMM d, yyyy')}</span>
                      </div>
                    )}
                  </div>
                  
                  <div className="mt-4 flex items-center justify-between">
                    <span className="text-sm text-gray-500">
                      Posted {format(new Date(job.createdAt), 'MMM d, yyyy')}
                    </span>
                    <button
                      type="button"
                      className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                      onClick={() => {
                        setSelectedJob(job);
                        setIsApplicationModalOpen(true);
                      }}
                      disabled={!!applicationStatus[job._id]}
                    >
                      {applicationStatus[job._id] ? 'Applied' : 'Apply'}
                    </button>
                  </div>
                  
                  {applicationStatus[job._id] && renderApplicationStatus(job._id)}
                </div>
              </div>
            ))}
          </div>
          
          {/* Pagination */}
          <div className="mt-8 flex justify-between items-center">
            {pagination.page > 1 && (
              <button
                onClick={() => handlePageChange(pagination.page - 1)}
                className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
              >
                Previous Page
              </button>
            )}
            
            <div className="text-sm text-gray-500">
              Page {pagination.page} of {pagination.totalPages}
            </div>
            
            {pagination.page < pagination.totalPages && (
              <button
                onClick={() => handlePageChange(pagination.page + 1)}
                className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                Next Page
              </button>
            )}
          </div>
        </div>
      )}

      {/* Job Modal */}
      <JobModal
        isOpen={showJobModal}
        onClose={() => {
          setShowJobModal(false);
          setEditingJob(null);
          setJobForm(initialJobForm);
        }}
        jobForm={jobForm}
        onChange={handleJobChange}
        onSubmit={handleJobSubmit}
        isSubmitting={loading}
        error={error}
        isEditing={!!editingJob}
        title={editingJob ? 'Edit Job' : 'Post New Job'}
        submitText={editingJob ? 'Update Job' : 'Post Job'}
        loading={false}
        employmentTypes={EMPLOYMENT_TYPES}
        experienceLevels={EXPERIENCE_LEVELS}
      />
    </div>
  </div>
  );
}