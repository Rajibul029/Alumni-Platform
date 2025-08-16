import React, { useState, useEffect } from 'react';
import api from '../api/api';
import { useUser } from '../context/UserContext';

export default function DonationsPage() {
  const { user } = useUser();
  const [donations, setDonations] = useState([]); // Initialize as empty array
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showDonationForm, setShowDonationForm] = useState(false);
  const [donationForm, setDonationForm] = useState({
    amount: '',
    paymentMethod: 'credit_card',
    isRecurring: false,
    frequency: 'monthly',
    message: ''
  });
  const [activeTab, setActiveTab] = useState('all');
  const [formLoading, setFormLoading] = useState(false);
  
  // Tabs for filtering donations
  const tabs = [
    ...(user?.role === 'admin' ? [{ id: 'all', label: 'All Donations' }] : []),
    { id: 'my', label: 'My Donations' },
    { id: 'completed', label: 'Completed' },
    { id: 'pending', label: 'Pending' },
    { id: 'failed', label: 'Failed' },
  ];

  // Filter donations based on active tab
  const filteredDonations = React.useMemo(() => {
    if (!donations || !Array.isArray(donations)) return [];
    
    // First filter by status if a specific status tab is selected
    let result = [...donations];
    
    if (['completed', 'pending', 'failed'].includes(activeTab)) {
      result = result.filter(d => d?.status?.toLowerCase() === activeTab);
    } else if (activeTab === 'my' && user) {
      // For 'My Donations' tab, show only the current user's donations
      result = result.filter(d => {
        const donorId = d?.alumni?._id || d?.alumni;
        return donorId === user.id || donorId === user._id;
      });
    }
    
    // Sort by date (newest first)
    result.sort((a, b) => {
      const dateA = new Date(a?.createdAt || 0);
      const dateB = new Date(b?.createdAt || 0);
      return dateB - dateA;
    });
    
    return result;
  }, [donations, activeTab, user]);

  // Fetch donations on component mount and when activeTab changes
  useEffect(() => {
    if (!user) {
      console.log('User not available, skipping donations fetch');
      return;
    }
    
    const fetchDonations = async () => {
      setLoading(true);
      console.log('Starting to fetch donations...');
      
      try {
        if (!user) {
          throw new Error('User not authenticated');
        }
        
        const userId = user.id || user._id;
        if (!userId) {
          throw new Error('User ID is not available');
        }
        
        console.log(`Fetching donations for user: ${userId}, role: ${user.role}, active tab: ${activeTab}`);
        
        let endpoint = '';
        let response;
        
        if (activeTab === 'all' && user.role === 'admin') {
          // Admin viewing all donations
          endpoint = '/donations';
          console.log('Admin: Fetching all donations from', endpoint);
          response = await api.get(endpoint);
        } else if (activeTab === 'my' || user.role !== 'admin') {
          // Regular user or 'My Donations' tab selected
          endpoint = '/donations/my-donations';
          console.log('Fetching user-specific donations from', endpoint);
          response = await api.get(endpoint);
        } else {
          // For other tabs (completed, pending, failed), fetch all and filter client-side
          endpoint = '/donations';
          console.log(`Fetching all donations from ${endpoint} for filtering by status: ${activeTab}`);
          response = await api.get(endpoint);
        }
        
        if (!response) {
          throw new Error('No response received from server');
        }
        console.log('Response received from server:', response);
        
        console.log(`Response from ${endpoint}:`, {
          status: response.status,
          statusText: response.statusText,
          hasData: !!response.donations,
          dataType: typeof response.donations,
          isArray: Array.isArray(response.donations),
          dataKeys: response.donations ? Object.keys(response.donations) : 'no data'
        });
        
        if (!response.donations) {
          console.warn('Response data is empty or undefined');
          setDonations([]);
          return;
        }
        
        console.log('Raw API response:', response);
        
        if (!response) {
          throw new Error('No response received from server');
        }
        
        // Handle different response formats
        let donationsData = [];
        
        try {
          // Debug: Log the full response structure
          console.log('Raw response data:', {
            data: response.donations,
            dataType: typeof response.donations,
            isArray: Array.isArray(response.donations),
            keys: response.donations ? Object.keys(response.donations) : []
          });

          // Case 1: Direct array response (from /donations/my-donations)
          if (Array.isArray(response.donations)) {
            donationsData = response.donations;
            console.log('Using direct array response with', donationsData.length, 'donations');
          } 
          // Case 2: Paginated response (from /donations)
          else if (response.donations && Array.isArray(response.donations.donations)) {
            donationsData = response.donations.donations;
            console.log('Using paginated response with', donationsData.length, 'donations');
          } 
          // Case 3: Single donation object
          else if (response.donations && typeof response.donations === 'object' && response.donations._id) {
            console.log('Received single donation object, converting to array');
            donationsData = [response.donations];
          } 
          // Case 4: Nested data array (alternative pagination format)
          else if (response.donations && response.donations.data) {
            if (Array.isArray(response.donations.data)) {
              donationsData = response.donations.data;
              console.log('Using nested data array with', donationsData.length, 'donations');
            } else if (typeof response.donations.data === 'object' && response.donations.data !== null) {
              // Handle case where data is an object with arrays inside
              const possibleArrays = Object.values(response.donations.data).filter(Array.isArray);
              if (possibleArrays.length > 0) {
                donationsData = possibleArrays[0];
                console.log('Found array in response.data, using it as donations:', donationsData.length);
              }
            }
          }
          
          // If we still don't have data, try to find any array in the response
          if (donationsData.length === 0 && response.data && typeof response.data === 'object') {
            const allValues = Object.values(response.data);
            const possibleArrays = allValues.filter(Array.isArray);
            
            if (possibleArrays.length > 0) {
              // Find the longest array in the response
              possibleArrays.sort((a, b) => b.length - a.length);
              donationsData = possibleArrays[0];
              console.log('Using longest array found in response with', donationsData.length, 'items');
            } else {
              // If no arrays found, try to convert object values to array
              const objectValues = allValues.filter(v => v && typeof v === 'object' && !Array.isArray(v));
              if (objectValues.length > 0) {
                donationsData = objectValues;
                console.log('Using object values as donations:', donationsData.length);
              }
            }
          }
          
          // Ensure we have an array
          if (!Array.isArray(donationsData)) {
            console.warn('Response did not contain a valid array, using empty array');
            donationsData = [];
          }
          
          console.log('Final donations data:', {
            count: donationsData.length,
            firstItem: donationsData[0],
            keys: donationsData.length > 0 ? Object.keys(donationsData[0]) : []
          });
          
        } catch (parseError) {
          console.error('Error parsing response data:', parseError);
          console.error('Response data that caused error:', response.data);
          donationsData = [];
        }
        
        console.log('Processed donations data:', donationsData);
        setDonations(donationsData || []);
      } catch (err) {
        console.error('Error fetching donations:', err);
        // If there's an error (including 403 Forbidden), try to fetch only user's donations
        try {
          const userEndpoint = `/donations?alumni=${user.id || user._id}`;
          const userResponse = await api.get(userEndpoint);
          setDonations(Array.isArray(userResponse.data) ? userResponse.data : []);
        } catch (userErr) {
          console.error('Error fetching user donations:', userErr);
          setError('You can only view your own donations');
          setDonations([]);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchDonations();
  }, [user]);

  // Handle form input changes
  const handleDonationChange = (e) => {
    const { name, value, type, checked } = e.target;
    setDonationForm(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  // Handle form submission
  const handleDonationSubmit = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    setError(''); // Clear any previous errors
    
    console.log('Current user object:', user); // Debug log
    
    try {
      const amount = parseFloat(donationForm.amount);
      if (isNaN(amount) || amount <= 0) {
        throw new Error('Please enter a valid donation amount');
      }

      // Get user ID - try both user.id and user._id
      const userId = user?.id || user?._id;
      
      if (!userId) {
        throw new Error('User not authenticated. Please log in again.');
      }

      // Prepare donation data with all required fields
      const donationData = {
        amount: Number(amount), // Ensure it's a number
        currency: 'INR',
        paymentProvider: donationForm.paymentMethod === 'credit_card' ? 'stripe' : 'razorpay',
        alumni: userId,
        // Include additional fields that might be required
        isRecurring: donationForm.isRecurring || false,
        frequency: donationForm.frequency || 'one-time',
        message: donationForm.message || '',
        // Backend will add:
        // - date: defaults to Date.now()
        // - receiptUrl: optional
      };
      
      // Log the exact request that will be sent
      console.log('Prepared donation data:', JSON.stringify(donationData, null, 2));
      console.log('Data types:', {
        amount: typeof donationData.amount,
        currency: typeof donationData.currency,
        paymentProvider: typeof donationData.paymentProvider,
        alumni: typeof donationData.alumni,
        isRecurring: typeof donationData.isRecurring,
        frequency: typeof donationData.frequency
      });
      
      // Get auth token from localStorage using the correct key from config
      const token = localStorage.getItem('alumni_platform_token');
      console.log('Auth token exists:', !!token);
      
      if (!token) {
        throw new Error('No authentication token found. Please log in again.');
      }
      
      // Create a clean data object matching the backend schema exactly
      const requestData = {
        amount: Number(donationForm.amount),
        currency: 'INR',
        paymentProvider: donationForm.paymentMethod === 'credit_card' ? 'stripe' : 'razorpay',
        alumni: userId,
        // Optional field
        receiptUrl: '' // You can set this when you have a receipt URL
      };
      
      // Log the exact data being sent
      console.log('Prepared donation data for backend:', JSON.stringify(requestData, null, 2));
      
      // Log the transformed data for debugging
      console.log('Transformed request data:', JSON.stringify(requestData, null, 2));
      
      console.log('Sending request data:', JSON.stringify(requestData, null, 2));
      
      // Log the exact data types being sent
      console.log('Data types:', {
        amount: { type: typeof requestData.amount, value: requestData.amount },
        currency: { type: typeof requestData.currency, value: requestData.currency },
        paymentProvider: { type: typeof requestData.paymentProvider, value: requestData.paymentProvider },
        alumni: { type: typeof requestData.alumni, value: requestData.alumni },
        isRecurring: { type: typeof requestData.isRecurring, value: requestData.isRecurring },
        frequency: { type: typeof requestData.frequency, value: requestData.frequency },
        message: { type: typeof requestData.message, value: requestData.message }
      });
      
      try {
        // Log the exact data being sent (without sensitive info)
        console.log('Prepared donation data:', {
          ...requestData,
          alumni: `ObjectId(${userId})` // Just show the ID, not the full token
        });
        
        // Make the API call using the api service (which handles auth headers)
        const response = await api.post('/donations', requestData, {
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            'Authorization': `Bearer ${token}`
          }
        });
        
        // Log the full response for debugging
        console.log('Donation API response:', {
          status: response.status,
          statusText: response.statusText,
          headers: response.headers,
          data: response.data
        });
        
        // If no data is returned but the request was successful, create a donation from the request data
        if (!response.data) {
          console.warn('No data returned from server, creating donation from request data');
          const tempDonation = {
            _id: `temp-${Date.now()}`,
            amount: requestData.amount,
            status: 'pending',
            paymentProvider: requestData.paymentProvider,
            currency: requestData.currency || 'INR',
            createdAt: new Date().toISOString(),
            isRecurring: requestData.isRecurring || false,
            frequency: requestData.frequency || 'one-time',
            alumni: {
              _id: userId,
              name: user?.name || 'Anonymous Donor',
              email: user?.email || ''
            },
            message: requestData.message || ''
          };
          setDonations(prevDonations => [tempDonation, ...prevDonations]);
          
          // Close the form and show success message
          setShowDonationForm(false);
          setDonationForm({
            amount: '',
            paymentMethod: 'credit_card',
            isRecurring: false,
            frequency: 'monthly',
            message: ''
          });
          
          alert('Thank you for your donation!');
          return; // Exit early
        }
        
        // Create a complete donation object with all required fields
        const newDonation = {
          ...response.data,
          // Ensure all required fields have default values if not provided
          _id: response.data._id || `temp-${Date.now()}`,
          amount: response.data.amount || requestData.amount,
          status: response.data.status || 'pending',
          paymentProvider: response.data.paymentProvider || requestData.paymentProvider,
          currency: response.data.currency || 'INR',
          createdAt: response.data.createdAt || new Date().toISOString(),
          isRecurring: response.data.isRecurring || requestData.isRecurring || false,
          frequency: response.data.frequency || (requestData.isRecurring ? 'monthly' : 'one-time'),
          alumni: response.data.alumni || {
            _id: userId,
            name: user?.name || 'Anonymous Donor',
            email: user?.email || ''
          }
        };
        
        console.log('Processed new donation:', newDonation);
        console.error('Donation error details:', {
          status: err.response?.status,
          statusText: err.response?.statusText,
          data: err.response?.data,
          requestData: requestData, // Log the data we tried to send
          config: {
            url: err.config?.url,
            method: err.config?.method,
            data: err.config?.data,
            headers: {
              ...err.config?.headers,
              // Don't log the full auth token for security
              Authorization: err.config?.headers?.Authorization ? 'Bearer [REDACTED]' : undefined
            }
          }
        });
        
        let errorMessage = 'Failed to process donation';
        
        if (err.response?.data?.errors) {
          // Log detailed validation errors
          console.group('Detailed Validation Errors:');
          err.response.data.errors.forEach((error, index) => {
            console.log(`Error ${index + 1}:`, {
              field: error.param || 'unknown',
              value: error.value,
              message: error.msg || 'Invalid value',
              location: error.location,
              type: error.type
            });
          });
          console.groupEnd();
          
          // Format error message for UI
          errorMessage = err.response.data.errors
            .map(e => {
              const fieldName = e.param || 'field';
              const fieldValue = e.value ? ` (value: ${e.value})` : '';
              return `${fieldName}: ${e.msg || 'Invalid value'}${fieldValue}`;
            })
            .join('\n');
        } else if (err.response?.data?.message) {
          errorMessage = err.response.data.message;
        } else if (err.message) {
          errorMessage = err.message;
        }
        
        console.error('Error details:', {
          errorMessage,
          responseData: err.response?.data,
          validationErrors: err.response?.data?.errors,
          requestData: {
            ...requestData,
            // Don't log sensitive data
            alumni: `ObjectId(${requestData.alumni})`
          },
          requestHeaders: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            'Authorization': 'Bearer [REDACTED]'
          }
        });
        
        setError(`Error: ${errorMessage}`);
      } finally {
        setFormLoading(false);
      }
    } catch (err) {
      console.error('Error in donation submission:', err);
      setError(err.message || 'An unexpected error occurred');
      setFormLoading(false);
    }
  };

  // Handle updating donation status
  const handleStatusUpdate = async (donationId, newStatus) => {
    try {
      console.log('Updating donation status:', { donationId, newStatus });
      
      // Check if this is a temporary donation (starts with 'temp-')
      const isTemporary = donationId.startsWith('temp-');
      
      if (isTemporary) {
        // For temporary donations, just update the local state
        console.log('Updating temporary donation status locally');
        setDonations(prevDonations => 
          prevDonations.map(d => 
            d?._id === donationId ? { 
              ...d, 
              status: newStatus,
              updatedAt: new Date().toISOString()
            } : d
          )
        );
        return;
      }
      
      // For non-temporary donations, make the API call
      console.log('Making API call to update donation status');
      
      try {
        let response;
        const donation = donations.find(d => d?._id === donationId);
        
        if (donation?._id?.startsWith('temp-') && newStatus === 'completed') {
          // If this is a temporary donation being marked as completed, create it on the server
          console.log('Saving temporary donation to server');
          const { _id, ...donationData } = donation; // Remove the temp ID
          response = await api.post('/donations', {
            ...donationData,
            status: newStatus
          });
          
          // Update the local state with the server-assigned ID
          setDonations(prevDonations => 
            prevDonations.map(d => 
              d?._id === donationId ? {
                ...d,
                ...response.data,
                _id: response.data._id, // Replace temp ID with server ID
                status: response.data.status || newStatus,
                updatedAt: response.data.updatedAt || new Date().toISOString()
              } : d
            )
          );
        } else {
          // Regular status update for existing server-side donations
          response = await api.put(`/donations/${donationId}`, { 
            status: newStatus 
          });
          
          console.log('Status update response:', response);
          
          // Update the donation in the local state with the server response
          setDonations(prevDonations => 
            prevDonations.map(d => 
              d?._id === donationId ? { 
                ...d, 
                ...response.data,
                status: response.data.status || newStatus,
                updatedAt: response.data.updatedAt || new Date().toISOString()
              } : d
            )
          );
        }
      } catch (err) {
        console.error('Error updating donation status:', err);
        setError(err.response?.data?.message || 'Failed to update donation status');
      }
    } catch (err) {
      console.error('Error updating donation status:', {
        error: err,
        response: err.response?.data,
        status: err.response?.status,
        statusText: err.response?.statusText,
        config: {
          url: err.config?.url,
          method: err.config?.method,
          data: err.config?.data
        }
      });
      
      const errorMessage = err.response?.data?.message || 
                         err.message || 
                         'Failed to update donation status';
      
      setError(errorMessage);
      
      // If the error is a 404, it might be because the donation doesn't exist on the server yet
      if (err.response?.status === 404) {
        console.warn('Donation not found on server, updating local state only');
        setDonations(prevDonations => 
          prevDonations.map(d => 
            d?._id === donationId ? { 
              ...d, 
              status: newStatus,
              updatedAt: new Date().toISOString()
            } : d
          )
        );
      }
    }
  };

  // Handle donation deletion
  const handleDonationDelete = async (donationId) => {
    if (!window.confirm('Are you sure you want to delete this donation?')) return;
    
    try {
      // Check if this is a temporary donation (starts with 'temp-')
      const isTemporary = donationId.startsWith('temp-');
      
      if (isTemporary) {
        // For temporary donations, just remove from local state
        console.log('Removing temporary donation from local state:', donationId);
        setDonations(prevDonations => prevDonations.filter(d => d?._id !== donationId));
        return;
      }
      
      // For server-side donations, make the API call
      console.log('Deleting donation from server:', donationId);
      await api.delete(`/donations/${donationId}`);
      
      // Update the local state to remove the deleted donation
      setDonations(prevDonations => prevDonations.filter(d => d?._id !== donationId));
    } catch (err) {
      console.error('Error deleting donation:', {
        error: err,
        response: err.response?.data,
        status: err.response?.status,
        statusText: err.response?.statusText,
        config: {
          url: err.config?.url,
          method: err.config?.method,
          data: err.config?.data,
          headers: {
            ...err.config?.headers,
            Authorization: err.config?.headers?.Authorization ? 'Bearer [REDACTED]' : undefined
          }
        }
      });
      
      const errorMessage = err.response?.data?.message || 
                         err.message || 
                         'Failed to delete donation';
      
      setError(errorMessage);
      
      // If the error is a 404, it might be because the donation was already deleted
      // Just remove it from the local state to keep the UI in sync
      if (err.response?.status === 404) {
        console.warn('Donation not found on server, removing from local state');
        setDonations(prevDonations => prevDonations.filter(d => d?._id !== donationId));
      }
    }
  };

  // Filtering is now handled by the useMemo hook above

  // Format currency
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  // Get status badge with appropriate styling
  const getStatusBadge = (status) => {
    const statusText = status || 'unknown';
    const statusStyles = {
      completed: 'bg-green-100 text-green-800',
      pending: 'bg-yellow-100 text-yellow-800',
      failed: 'bg-red-100 text-red-800',
      unknown: 'bg-gray-100 text-gray-800'
    };
    
    const displayStatus = statusText.charAt(0).toUpperCase() + statusText.slice(1);
    
    return (
      <span 
        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
          statusStyles[statusText.toLowerCase()] || statusStyles.unknown
        }`}
      >
        {displayStatus}
      </span>
    );
  };

  if (!user) {
    return (
      <div className="p-8">
        <h1 className="text-2xl font-bold mb-4">Donation Portal</h1>
        <div className="text-red-600">Please log in to view or make donations.</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 md:p-8">
      <h1 className="text-2xl font-bold mb-6">Donation Portal</h1>
      
      {/* Error message */}
      {error && (
        <div className="mb-4 p-4 bg-red-100 border border-red-400 text-red-700 rounded">
          {error}
        </div>
      )}
      
      {/* Donation stats */}
      <div className="mb-6 p-4 bg-blue-50 rounded-lg">
        <h3 className="text-lg font-medium text-gray-900 mb-2">Total Donations</h3>
        <div className="text-3xl font-bold text-blue-700">
          {formatCurrency(
            filteredDonations.reduce((sum, d) => {
              const amount = d?.amount || 0;
              console.log('Processing donation:', { donation: d, amount });
              return sum + (parseFloat(amount) || 0);
            }, 0)
          )}
        </div>
        <p className="text-sm text-gray-500 mt-1">
          {filteredDonations.length} donation{filteredDonations.length !== 1 ? 's' : ''} in total
        </p>
      </div>

      {/* Tab navigation */}
      <div className="flex space-x-2 mb-6 overflow-x-auto pb-2">
        {user?.role === 'admin' && (
          <button
            onClick={() => setActiveTab('all')}
            className={`px-4 py-2 rounded-md text-sm font-medium whitespace-nowrap ${
              activeTab === 'all' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            All Donations
          </button>
        )}
        <button
          onClick={() => setActiveTab('my')}
          className={`px-4 py-2 rounded-md text-sm font-medium whitespace-nowrap ${
            activeTab === 'my' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          My Donations
        </button>
        {['completed', 'pending', 'failed'].map((status) => (
          <button
            key={status}
            onClick={() => setActiveTab(status)}
            className={`px-4 py-2 rounded-md text-sm font-medium whitespace-nowrap ${
              activeTab === status ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </button>
        ))}
      </div>

      {/* Donation list */}
      <div className="bg-white shadow rounded-lg overflow-hidden mb-8">
        <div className="p-4 bg-gray-50 border-b flex justify-between items-center">
          <h2 className="text-lg font-medium text-gray-900">Donation History</h2>
          <button
            onClick={() => setShowDonationForm(true)}
            className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 text-sm font-medium"
          >
            + New Donation
          </button>
        </div>

        {loading ? (
          <div className="p-8 text-center text-gray-500">Loading donations...</div>
        ) : error ? (
          <div className="p-8 text-center text-red-600">{error}</div>
        ) : filteredDonations.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            No donations found. Be the first to donate!
          </div>
        ) : (
          <ul className="divide-y divide-gray-200">
            {filteredDonations.filter(Boolean).map((donation) => (
              <li key={donation?._id || Math.random().toString(36).substr(2, 9)} className="p-4 hover:bg-gray-50">
                <div className="flex justify-between items-start">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2">
                      <span className="font-medium text-lg">
                        {formatCurrency(donation?.amount || 0)} {donation?.currency || 'INR'}
                      </span>
                      {getStatusBadge(donation?.alumni.name)}
                      {donation?.isRecurring && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                          {donation?.frequency ? `${donation.frequency.charAt(0).toUpperCase()}${donation.frequency.slice(1)}` : 'Recurring'}
                        </span>
                      )}
                      {donation?.paymentProvider && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                          {String(donation.paymentProvider).toUpperCase()}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 text-sm text-gray-500">
                      {new Date(donation?.createdAt || Date.now()).toLocaleDateString('en-IN', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </div>
                    {donation?.paymentProvider && (
                      <div className="mt-1 text-sm text-gray-500">
                        Paid with {String(donation.paymentProvider || '').split('_').map(word => 
                          word.charAt(0).toUpperCase() + word.slice(1)
                        ).join(' ')}
                      </div>
                    )}
                    {donation?.message && (
                      <p className="mt-2 text-gray-700">{donation.message}</p>
                    )}
                  </div>
                  {user?.role === 'admin' && (
                    <div className="flex space-x-2">
                      {donation?.status === 'pending' ? (
                        <>
                          <button
                            onClick={() => handleStatusUpdate(donation._id, 'completed')}
                            className="text-green-600 hover:text-green-800"
                            title="Mark as completed"
                          >
                            ✓
                          </button>
                          <button
                            onClick={() => donation?._id && handleDonationDelete(donation._id)}
                            className="text-red-600 hover:text-red-800"
                            title="Delete donation"
                            disabled={!donation?._id}
                          >
                            ×
                          </button>
                        </>
                      ) : (
                        <span className="text-sm text-gray-500">
                          {donation?.status === 'completed' ? 'Completed' : 'Action not available'}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Donation Form Modal */}
      {showDonationForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg w-full max-w-md">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold">Make a Donation</h2>
                <button
                  onClick={() => setShowDonationForm(false)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  ✕
                </button>
              </div>
              
              <form onSubmit={handleDonationSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Amount (₹)
                  </label>
                  <input
                    type="number"
                    name="amount"
                    min="1"
                    step="1"
                    value={donationForm.amount}
                    onChange={handleDonationChange}
                    className="w-full p-2 border rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Enter amount"
                    required
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Payment Method
                  </label>
                  <select
                    name="paymentMethod"
                    value={donationForm.paymentMethod}
                    onChange={handleDonationChange}
                    className="w-full p-2 border rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="credit_card">Credit/Debit Card</option>
                    <option value="upi">UPI</option>
                    <option value="net_banking">Net Banking</option>
                  </select>
                </div>
                
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="isRecurring"
                    name="isRecurring"
                    checked={donationForm.isRecurring}
                    onChange={handleDonationChange}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <label htmlFor="isRecurring" className="ml-2 block text-sm text-gray-700">
                    Make this a recurring donation
                  </label>
                </div>
                
                {donationForm.isRecurring && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Frequency
                    </label>
                    <select
                      name="frequency"
                      value={donationForm.frequency}
                      onChange={handleDonationChange}
                      className="w-full p-2 border rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="monthly">Monthly</option>
                      <option value="quarterly">Quarterly</option>
                      <option value="yearly">Yearly</option>
                    </select>
                  </div>
                )}
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Message (Optional)
                  </label>
                  <textarea
                    name="message"
                    value={donationForm.message}
                    onChange={handleDonationChange}
                    rows="3"
                    className="w-full p-2 border rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Add a message with your donation"
                  ></textarea>
                </div>
                
                <div className="flex justify-end space-x-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowDonationForm(false)}
                    className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                    disabled={formLoading}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
                    disabled={formLoading || !donationForm.amount}
                  >
                    {formLoading ? 'Processing...' : 'Donate Now'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}