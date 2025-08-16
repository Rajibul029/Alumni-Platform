import React, { useState } from 'react';
import { FiX, FiUpload, FiFileText, FiUser, FiMail, FiPhone, FiLinkedin, FiGithub } from 'react-icons/fi';

const JobApplicationModal = ({
  isOpen,
  onClose,
  jobTitle,
  companyName,
  onSubmit,
  isLoading = false,
  error = null,
}) => {
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    resume: null,
    coverLetter: '',
    linkedinUrl: '',
    githubUrl: '',
    portfolioUrl: '',
  });
  const [resumeFileName, setResumeFileName] = useState('');
  const [validationErrors, setValidationErrors] = useState({});

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value, files } = e.target;
    
    if (name === 'resume') {
      const file = files[0];
      if (file) {
        // Validate file type (PDF, DOC, DOCX)
        const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
        if (!allowedTypes.includes(file.type)) {
          setValidationErrors(prev => ({
            ...prev,
            resume: 'Please upload a valid file (PDF, DOC, or DOCX)'
          }));
          return;
        }
        
        // Validate file size (5MB max)
        const maxSize = 5 * 1024 * 1024; // 5MB
        if (file.size > maxSize) {
          setValidationErrors(prev => ({
            ...prev,
            resume: 'File size should be less than 5MB'
          }));
          return;
        }
        
        setResumeFileName(file.name);
        setFormData(prev => ({
          ...prev,
          resume: file
        }));
        
        // Clear any previous errors
        setValidationErrors(prev => ({
          ...prev,
          resume: null
        }));
      }
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
      
      // Clear validation error when user types
      if (validationErrors[name]) {
        setValidationErrors(prev => ({
          ...prev,
          [name]: null
        }));
      }
    }
  };

  const validateForm = () => {
    const errors = {};
    let isValid = true;

    if (!formData.fullName.trim()) {
      errors.fullName = 'Full name is required';
      isValid = false;
    }

    if (!formData.email) {
      errors.email = 'Email is required';
      isValid = false;
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      errors.email = 'Please enter a valid email address';
      isValid = false;
    }

    if (!formData.phone) {
      errors.phone = 'Phone number is required';
      isValid = false;
    } else if (!/^[0-9\-\+\(\)\s]+$/.test(formData.phone)) {
      errors.phone = 'Please enter a valid phone number';
      isValid = false;
    }

    if (!formData.resume) {
      errors.resume = 'Resume is required';
      isValid = false;
    }

    if (formData.linkedinUrl && !/^(https?:\/\/)?([\w-]+\.)?linkedin\.com\/.*$/.test(formData.linkedinUrl)) {
      errors.linkedinUrl = 'Please enter a valid LinkedIn URL';
      isValid = false;
    }

    if (formData.githubUrl && !/^(https?:\/\/)?([\w-]+\.)?github\.com\/.*$/.test(formData.githubUrl)) {
      errors.githubUrl = 'Please enter a valid GitHub URL';
      isValid = false;
    }

    setValidationErrors(errors);
    return isValid;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (validateForm()) {
      const formDataToSend = new FormData();
      Object.keys(formData).forEach(key => {
        if (formData[key] !== null && formData[key] !== undefined) {
          formDataToSend.append(key, formData[key]);
        }
      });
      
      onSubmit(formDataToSend);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
      <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
        {/* Background overlay */}
        <div 
          className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" 
          aria-hidden="true"
          onClick={onClose}
        ></div>

        {/* Modal panel */}
        <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">
          &#8203;
        </span>
        
        <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-2xl sm:w-full">
          <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
            <div className="sm:flex sm:items-start">
              <div className="mt-3 text-center sm:mt-0 sm:ml-4 sm:text-left w-full">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg leading-6 font-medium text-gray-900" id="modal-title">
                    Apply for {jobTitle} at {companyName}
                  </h3>
                  <button
                    type="button"
                    className="bg-white rounded-md text-gray-400 hover:text-gray-500 focus:outline-none"
                    onClick={onClose}
                    disabled={isLoading}
                  >
                    <span className="sr-only">Close</span>
                    <FiX className="h-6 w-6" />
                  </button>
                </div>
                
                <div className="mt-4">
                  <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Full Name */}
                    <div>
                      <label htmlFor="fullName" className="block text-sm font-medium text-gray-700">
                        Full Name <span className="text-red-500">*</span>
                      </label>
                      <div className="mt-1 relative rounded-md shadow-sm">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <FiUser className="h-5 w-5 text-gray-400" />
                        </div>
                        <input
                          type="text"
                          name="fullName"
                          id="fullName"
                          value={formData.fullName}
                          onChange={handleChange}
                          className={`focus:ring-blue-500 focus:border-blue-500 block w-full pl-10 sm:text-sm border-gray-300 rounded-md ${
                            validationErrors.fullName ? 'border-red-300' : ''
                          }`}
                          placeholder="John Doe"
                          disabled={isLoading}
                        />
                      </div>
                      {validationErrors.fullName && (
                        <p className="mt-1 text-sm text-red-600">{validationErrors.fullName}</p>
                      )}
                    </div>
                    
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      {/* Email */}
                      <div>
                        <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                          Email <span className="text-red-500">*</span>
                        </label>
                        <div className="mt-1 relative rounded-md shadow-sm">
                          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <FiMail className="h-5 w-5 text-gray-400" />
                          </div>
                          <input
                            type="email"
                            name="email"
                            id="email"
                            value={formData.email}
                            onChange={handleChange}
                            className={`focus:ring-blue-500 focus:border-blue-500 block w-full pl-10 sm:text-sm border-gray-300 rounded-md ${
                              validationErrors.email ? 'border-red-300' : ''
                            }`}
                            placeholder="you@example.com"
                            disabled={isLoading}
                          />
                        </div>
                        {validationErrors.email && (
                          <p className="mt-1 text-sm text-red-600">{validationErrors.email}</p>
                        )}
                      </div>
                      
                      {/* Phone */}
                      <div>
                        <label htmlFor="phone" className="block text-sm font-medium text-gray-700">
                          Phone <span className="text-red-500">*</span>
                        </label>
                        <div className="mt-1 relative rounded-md shadow-sm">
                          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <FiPhone className="h-5 w-5 text-gray-400" />
                          </div>
                          <input
                            type="tel"
                            name="phone"
                            id="phone"
                            value={formData.phone}
                            onChange={handleChange}
                            className={`focus:ring-blue-500 focus:border-blue-500 block w-full pl-10 sm:text-sm border-gray-300 rounded-md ${
                              validationErrors.phone ? 'border-red-300' : ''
                            }`}
                            placeholder="(123) 456-7890"
                            disabled={isLoading}
                          />
                        </div>
                        {validationErrors.phone && (
                          <p className="mt-1 text-sm text-red-600">{validationErrors.phone}</p>
                        )}
                      </div>
                    </div>
                    
                    {/* Resume Upload */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700">
                        Resume <span className="text-red-500">*</span>
                      </label>
                      <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md">
                        <div className="space-y-1 text-center">
                          <FiUpload className="mx-auto h-12 w-12 text-gray-400" />
                          <div className="flex text-sm text-gray-600">
                            <label
                              htmlFor="resume-upload"
                              className="relative cursor-pointer bg-white rounded-md font-medium text-blue-600 hover:text-blue-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-blue-500"
                            >
                              <span>Upload a file</span>
                              <input
                                id="resume-upload"
                                name="resume"
                                type="file"
                                className="sr-only"
                                onChange={handleChange}
                                accept=".pdf,.doc,.docx"
                                disabled={isLoading}
                              />
                            </label>
                            <p className="pl-1">or drag and drop</p>
                          </div>
                          <p className="text-xs text-gray-500">
                            PDF, DOC, DOCX up to 5MB
                          </p>
                        </div>
                      </div>
                      {resumeFileName && (
                        <p className="mt-1 text-sm text-gray-700">
                          <FiFileText className="inline-block mr-1" />
                          {resumeFileName}
                        </p>
                      )}
                      {validationErrors.resume && (
                        <p className="mt-1 text-sm text-red-600">{validationErrors.resume}</p>
                      )}
                    </div>
                    
                    {/* Cover Letter */}
                    <div>
                      <label htmlFor="coverLetter" className="block text-sm font-medium text-gray-700">
                        Cover Letter
                      </label>
                      <div className="mt-1">
                        <textarea
                          id="coverLetter"
                          name="coverLetter"
                          rows={4}
                          className="shadow-sm focus:ring-blue-500 focus:border-blue-500 block w-full sm:text-sm border border-gray-300 rounded-md"
                          placeholder="Tell us why you're a good fit for this position..."
                          value={formData.coverLetter}
                          onChange={handleChange}
                          disabled={isLoading}
                        />
                      </div>
                    </div>
                    
                    {/* LinkedIn URL */}
                    <div>
                      <label htmlFor="linkedinUrl" className="block text-sm font-medium text-gray-700">
                        LinkedIn Profile
                      </label>
                      <div className="mt-1 relative rounded-md shadow-sm">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <FiLinkedin className="h-5 w-5 text-gray-400" />
                        </div>
                        <input
                          type="url"
                          name="linkedinUrl"
                          id="linkedinUrl"
                          value={formData.linkedinUrl}
                          onChange={handleChange}
                          className={`focus:ring-blue-500 focus:border-blue-500 block w-full pl-10 sm:text-sm border-gray-300 rounded-md ${
                            validationErrors.linkedinUrl ? 'border-red-300' : ''
                          }`}
                          placeholder="https://linkedin.com/in/username"
                          disabled={isLoading}
                        />
                      </div>
                      {validationErrors.linkedinUrl && (
                        <p className="mt-1 text-sm text-red-600">{validationErrors.linkedinUrl}</p>
                      )}
                    </div>
                    
                    {/* GitHub URL */}
                    <div>
                      <label htmlFor="githubUrl" className="block text-sm font-medium text-gray-700">
                        GitHub Profile
                      </label>
                      <div className="mt-1 relative rounded-md shadow-sm">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <FiGithub className="h-5 w-5 text-gray-400" />
                        </div>
                        <input
                          type="url"
                          name="githubUrl"
                          id="githubUrl"
                          value={formData.githubUrl}
                          onChange={handleChange}
                          className={`focus:ring-blue-500 focus:border-blue-500 block w-full pl-10 sm:text-sm border-gray-300 rounded-md ${
                            validationErrors.githubUrl ? 'border-red-300' : ''
                          }`}
                          placeholder="https://github.com/username"
                          disabled={isLoading}
                        />
                      </div>
                      {validationErrors.githubUrl && (
                        <p className="mt-1 text-sm text-red-600">{validationErrors.githubUrl}</p>
                      )}
                    </div>
                    
                    {/* Portfolio URL */}
                    <div>
                      <label htmlFor="portfolioUrl" className="block text-sm font-medium text-gray-700">
                        Portfolio Website
                      </label>
                      <div className="mt-1">
                        <input
                          type="url"
                          name="portfolioUrl"
                          id="portfolioUrl"
                          value={formData.portfolioUrl}
                          onChange={handleChange}
                          className="focus:ring-blue-500 focus:border-blue-500 block w-full sm:text-sm border-gray-300 rounded-md"
                          placeholder="https://yourportfolio.com"
                          disabled={isLoading}
                        />
                      </div>
                    </div>
                    
                    {error && (
                      <div className="bg-red-50 border-l-4 border-red-400 p-4">
                        <div className="flex">
                          <div className="flex-shrink-0">
                            <svg className="h-5 w-5 text-red-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                            </svg>
                          </div>
                          <div className="ml-3">
                            <p className="text-sm text-red-700">{error}</p>
                          </div>
                        </div>
                      </div>
                    )}
                    
                    <div className="mt-5 sm:mt-6 sm:grid sm:grid-cols-2 sm:gap-3 sm:grid-flow-row-dense">
                      <button
                        type="submit"
                        disabled={isLoading}
                        className={`w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-blue-600 text-base font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:col-start-2 sm:text-sm ${
                          isLoading ? 'opacity-75 cursor-not-allowed' : ''
                        }`}
                      >
                        {isLoading ? 'Submitting...' : 'Submit Application'}
                      </button>
                      <button
                        type="button"
                        onClick={onClose}
                        disabled={isLoading}
                        className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:mt-0 sm:col-start-1 sm:text-sm"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default JobApplicationModal;
