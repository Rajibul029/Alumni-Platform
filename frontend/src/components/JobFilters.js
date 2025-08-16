import React, { useState, useEffect } from 'react';
import { FiFilter, FiX, FiChevronDown, FiChevronUp, FiSearch, FiMapPin, FiPhone, FiBriefcase } from 'react-icons/fi';

// Default filter options to prevent undefined errors
const defaultFilterOptions = {
  companies: [],
  locations: [],
  employmentTypes: [],
  experienceLevels: [],
  skills: []
};

const JobFilters = ({
  filters = {},
  sort = { field: 'createdAt', order: 'desc' },
  filterOptions = defaultFilterOptions,
  onFilterChange = () => {},
  onSortChange = () => {},
  onReset = () => {},
  className = '',
}) => {
  // Ensure filterOptions has all required properties
  const safeFilterOptions = {
    ...defaultFilterOptions,
    ...filterOptions
  };
  
  // Ensure arrays are always arrays
  safeFilterOptions.companies = Array.isArray(safeFilterOptions.companies) ? safeFilterOptions.companies : [];
  safeFilterOptions.locations = Array.isArray(safeFilterOptions.locations) ? safeFilterOptions.locations : [];
  safeFilterOptions.employmentTypes = Array.isArray(safeFilterOptions.employmentTypes) ? safeFilterOptions.employmentTypes : [];
  safeFilterOptions.experienceLevels = Array.isArray(safeFilterOptions.experienceLevels) ? safeFilterOptions.experienceLevels : [];
  safeFilterOptions.skills = Array.isArray(safeFilterOptions.skills) ? safeFilterOptions.skills : [];
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);
  const [localFilters, setLocalFilters] = useState({
    search: '',
    company: '',
    location: '',
    employmentType: '',
    isRemote: false,
    ...filters,
  });

  const [activeSort, setActiveSort] = useState(sort);

  // Update local state when props change
  useEffect(() => {
    setLocalFilters(prev => ({
      ...prev,
      ...filters,
    }));
    setActiveSort(sort);
  }, [filters, sort]);

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    const newFilters = {
      ...localFilters,
      [name]: type === 'checkbox' ? checked : value,
    };
    setLocalFilters(newFilters);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onFilterChange(localFilters);
    if (isMobileFiltersOpen) {
      setIsMobileFiltersOpen(false);
    }
  };

  const handleSortChange = (field, order) => {
    const newSort = { field, order };
    setActiveSort(newSort);
    onSortChange(newSort);
  };

  const handleReset = () => {
    const resetFilters = {
      search: '',
      company: '',
      location: '',
      employmentType: '',
      isRemote: false,
    };
    setLocalFilters(resetFilters);
    onFilterChange(resetFilters);
    onReset();
  };

  const hasActiveFilters = Object.entries(filters).some(
    ([key, value]) => 
      (key === 'isRemote' && value) || 
      (key !== 'isRemote' && value && value !== '')
  );

  return (
    <div className={`bg-white rounded-lg shadow-sm border border-gray-200 ${className}`}>
      {/* Mobile filter toggle */}
      <div className="lg:hidden border-b border-gray-200 px-4 py-3 flex items-center justify-between">
        <h3 className="text-sm font-medium text-gray-900">Filters</h3>
        <button
          type="button"
          className="text-gray-500 hover:text-gray-700"
          onClick={() => setIsMobileFiltersOpen(!isMobileFiltersOpen)}
        >
          {isMobileFiltersOpen ? (
            <FiX className="h-5 w-5" />
          ) : (
            <FiFilter className="h-5 w-5" />
          )}
        </button>
      </div>

      {/* Desktop filters */}
      <div className="hidden lg:block p-4">
        <form onSubmit={handleSubmit}>
          {/* Search */}
          <div className="mb-4">
            <label htmlFor="search" className="block text-sm font-medium text-gray-700 mb-1">
              Search jobs
            </label>
            <div className="relative rounded-md shadow-sm">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <FiSearch className="h-4 w-4 text-gray-400" />
              </div>
              <input
                type="text"
                name="search"
                id="search"
                value={localFilters.search || ''}
                onChange={handleInputChange}
                className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                placeholder="Job title, keywords, or company"
              />
            </div>
          </div>

          {/* Company filter */}
          <div className="mb-4">
            <label htmlFor="company" className="block text-sm font-medium text-gray-700 mb-1">
              Company
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <FiBriefcase className="h-4 w-4 text-gray-400" />
              </div>
              <select
                id="company"
                name="company"
                value={localFilters.company || ''}
                onChange={handleInputChange}
                className="block w-full pl-10 pr-3 py-2 text-base border border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md"
              >
                <option value="">All companies</option>
                {safeFilterOptions.companies.map((company) => (
                  <option key={company} value={company}>
                    {company}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Location filter */}
          <div className="mb-4">
            <label htmlFor="location" className="block text-sm font-medium text-gray-700 mb-1">
              Location
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <FiMapPin className="h-4 w-4 text-gray-400" />
              </div>
              <select
                id="location"
                name="location"
                value={localFilters.location || ''}
                onChange={handleInputChange}
                className="block w-full pl-10 pr-3 py-2 text-base border border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md"
              >
                <option value="">All locations</option>
                {safeFilterOptions.locations.map((location) => (
                  <option key={location} value={location}>
                    {location}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Employment type filter */}
          <div className="mb-4">
            <label htmlFor="employmentType" className="block text-sm font-medium text-gray-700 mb-1">
              Job Type
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <FiBriefcase className="h-4 w-4 text-gray-400" />
              </div>
              <select
                id="employmentType"
                name="employmentType"
                value={localFilters.employmentType || ''}
                onChange={handleInputChange}
                className="block w-full pl-10 pr-3 py-2 text-base border border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md"
              >
                <option value="">All types</option>
                {safeFilterOptions.employmentTypes.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Remote work toggle */}
          <div className="flex items-center mb-6">
            <input
              id="isRemote"
              name="isRemote"
              type="checkbox"
              checked={localFilters.isRemote || false}
              onChange={handleInputChange}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            />
            <label htmlFor="isRemote" className="ml-2 block text-sm text-gray-700">
              Remote only
            </label>
          </div>

          <div className="flex space-x-3">
            <button
              type="submit"
              className="flex-1 bg-blue-600 text-white py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              Apply Filters
            </button>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleReset}
                className="text-gray-700 bg-white py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                Reset
              </button>
            )}
          </div>
        </form>

        {/* Sort options */}
        <div className="mt-6">
          <h3 className="text-sm font-medium text-gray-900 mb-2">Sort by</h3>
          <div className="space-y-2">
            <button
              onClick={() => handleSortChange('createdAt', 'desc')}
              className={`w-full text-left px-3 py-2 text-sm rounded-md ${
                activeSort.field === 'createdAt' && activeSort.order === 'desc'
                  ? 'bg-blue-50 text-blue-700 font-medium'
                  : 'text-gray-700 hover:bg-gray-50'
              }`}
            >
              <div className="flex items-center justify-between">
                <span>Newest</span>
                {activeSort.field === 'createdAt' && activeSort.order === 'desc' && (
                  <FiChevronDown className="h-4 w-4 ml-2" />
                )}
              </div>
            </button>
            <button
              onClick={() => handleSortChange('title', 'asc')}
              className={`w-full text-left px-3 py-2 text-sm rounded-md ${
                activeSort.field === 'title' && activeSort.order === 'asc'
                  ? 'bg-blue-50 text-blue-700 font-medium'
                  : 'text-gray-700 hover:bg-gray-50'
              }`}
            >
              <div className="flex items-center justify-between">
                <span>Title (A-Z)</span>
                {activeSort.field === 'title' && activeSort.order === 'asc' && (
                  <FiChevronUp className="h-4 w-4 ml-2" />
                )}
              </div>
            </button>
            <button
              onClick={() => handleSortChange('company', 'asc')}
              className={`w-full text-left px-3 py-2 text-sm rounded-md ${
                activeSort.field === 'company' && activeSort.order === 'asc'
                  ? 'bg-blue-50 text-blue-700 font-medium'
                  : 'text-gray-700 hover:bg-gray-50'
              }`}
            >
              <div className="flex items-center justify-between">
                <span>Company (A-Z)</span>
                {activeSort.field === 'company' && activeSort.order === 'asc' && (
                  <FiChevronUp className="h-4 w-4 ml-2" />
                )}
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile filters */}
      {isMobileFiltersOpen && (
        <div className="lg:hidden p-4 border-t border-gray-200">
          <form onSubmit={handleSubmit}>
            <div className="space-y-4">
              {/* Search */}
              <div>
                <label htmlFor="mobile-search" className="block text-sm font-medium text-gray-700 mb-1">
                  Search jobs
                </label>
                <div className="relative rounded-md shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <FiSearch className="h-4 w-4 text-gray-400" />
                  </div>
                  <input
                    type="text"
                    id="mobile-search"
                    name="search"
                    value={localFilters.search || ''}
                    onChange={handleInputChange}
                    className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                    placeholder="Job title, keywords, or company"
                  />
                </div>
              </div>

              {/* Company filter */}
              <div>
                <label htmlFor="mobile-company" className="block text-sm font-medium text-gray-700 mb-1">
                  Company
                </label>
                <select
                  id="mobile-company"
                  name="company"
                  value={localFilters.company || ''}
                  onChange={handleInputChange}
                  className="mt-1 block w-full pl-3 pr-10 py-2 text-base border border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md"
                >
                  <option value="">All companies</option>
                  {safeFilterOptions.companies.map((company) => (
                    <option key={company} value={company}>
                      {company}
                    </option>
                  ))}
                </select>
              </div>

              {/* Location filter */}
              <div>
                <label htmlFor="mobile-location" className="block text-sm font-medium text-gray-700 mb-1">
                  Location
                </label>
                <select
                  id="mobile-location"
                  name="location"
                  value={localFilters.location || ''}
                  onChange={handleInputChange}
                  className="mt-1 block w-full pl-3 pr-10 py-2 text-base border border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md"
                >
                  <option value="">All locations</option>
                  {safeFilterOptions.locations.map((location) => (
                    <option key={location} value={location}>
                      {location}
                    </option>
                  ))}
                </select>
              </div>

              {/* Employment type filter */}
              <div>
                <label htmlFor="mobile-employmentType" className="block text-sm font-medium text-gray-700 mb-1">
                  Job Type
                </label>
                <select
                  id="mobile-employmentType"
                  name="employmentType"
                  value={localFilters.employmentType || ''}
                  onChange={handleInputChange}
                  className="mt-1 block w-full pl-3 pr-10 py-2 text-base border border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md"
                >
                  <option value="">All types</option>
                  {safeFilterOptions.employmentTypes.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>

              {/* Remote work toggle */}
              <div className="flex items-center">
                <input
                  id="mobile-isRemote"
                  name="isRemote"
                  type="checkbox"
                  checked={localFilters.isRemote || false}
                  onChange={handleInputChange}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <label htmlFor="mobile-isRemote" className="ml-2 block text-sm text-gray-700">
                  Remote only
                </label>
              </div>

              <div className="flex space-x-3 pt-2">
                <button
                  type="submit"
                  className="flex-1 bg-blue-600 text-white py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  Apply Filters
                </button>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleReset}
                    className="text-gray-700 bg-white py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>
          </form>

          {/* Mobile sort options */}
          <div className="mt-6">
            <h3 className="text-sm font-medium text-gray-900 mb-2">Sort by</h3>
            <div className="space-y-2">
              <button
                onClick={() => {
                  handleSortChange('createdAt', 'desc');
                  setIsMobileFiltersOpen(false);
                }}
                className={`w-full text-left px-3 py-2 text-sm rounded-md ${
                  activeSort.field === 'createdAt' && activeSort.order === 'desc'
                    ? 'bg-blue-50 text-blue-700 font-medium'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span>Newest</span>
                  {activeSort.field === 'createdAt' && activeSort.order === 'desc' && (
                    <FiChevronDown className="h-4 w-4 ml-2" />
                  )}
                </div>
              </button>
              <button
                onClick={() => {
                  handleSortChange('title', 'asc');
                  setIsMobileFiltersOpen(false);
                }}
                className={`w-full text-left px-3 py-2 text-sm rounded-md ${
                  activeSort.field === 'title' && activeSort.order === 'asc'
                    ? 'bg-blue-50 text-blue-700 font-medium'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span>Title (A-Z)</span>
                  {activeSort.field === 'title' && activeSort.order === 'asc' && (
                    <FiChevronUp className="h-4 w-4 ml-2" />
                  )}
                </div>
              </button>
              <button
                onClick={() => {
                  handleSortChange('company', 'asc');
                  setIsMobileFiltersOpen(false);
                }}
                className={`w-full text-left px-3 py-2 text-sm rounded-md ${
                  activeSort.field === 'company' && activeSort.order === 'asc'
                    ? 'bg-blue-50 text-blue-700 font-medium'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span>Company (A-Z)</span>
                  {activeSort.field === 'company' && activeSort.order === 'asc' && (
                    <FiChevronUp className="h-4 w-4 ml-2" />
                  )}
                </div>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default JobFilters;
