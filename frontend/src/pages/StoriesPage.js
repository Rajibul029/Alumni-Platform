import React, { useState, useEffect, useCallback } from 'react';
import { useUser } from '../context/UserContext';
import api from '../api/api';

export default function StoriesPage() {
  const { user, logout } = useUser();
  const [stories, setStories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showUnapproved, setShowUnapproved] = useState(false);
  const [unapprovedStories, setUnapprovedStories] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingStory, setEditingStory] = useState(null);
  const [storyForm, setStoryForm] = useState({
    title: '',
    content: '',
    tags: ''
  });
  const [commentText, setCommentText] = useState({});

  // Fetch stories on component mount
  useEffect(() => {
    const fetchStories = async () => {
      setLoading(true);
      try {
        // Only fetch approved stories
        const response = await api.get('/stories', {
          params: {
            approved: 'true',  // Only get approved stories
            limit: 100        // Get a higher limit to ensure we get all approved stories
          }
        });
        
        // Handle different possible response structures
        let storiesData = [];
        if (response && response.data) {
          // Handle case where data is in response.data
          storiesData = Array.isArray(response.data) ? response.data : [];
        } else if (response && response.docs) {
          // Handle case where data is in response.docs (pagination)
          storiesData = Array.isArray(response.docs) ? response.docs : [];
        }
        
        // Filter out any invalid story objects
        const validStories = storiesData.filter(story => 
          story && typeof story === 'object' && story.title && story._id
        );
        
        setStories(validStories);
      } catch (err) {
        console.error('Error fetching stories:', err);
        setError(err.response?.data?.message || 'Failed to load stories. Please try again later.');
        setStories([]); // Ensure we have an empty array on error
      } finally {
        setLoading(false);
      }
    };

    fetchStories();
    
    // If user is admin, fetch unapproved stories
    if (user?.role === 'admin') {
      console.log('User is admin, fetching unapproved stories...');
      fetchUnapprovedStories();
    }
  }, [user?.role]); // Add user.role as a dependency

  // Fetch unapproved stories (admin only)
  const fetchUnapprovedStories = useCallback(async () => {
    if (user?.role === 'admin') {
      try {
        console.log('Fetching unapproved stories...');
        
        // Log the full request URL for debugging
        const baseUrl = process.env.REACT_APP_API_URL || '';
        const params = {
          approved: 'false',  // Use boolean false instead of string 'false'
          limit: 100
        };
        const queryString = new URLSearchParams({...params, approved: 'false'}).toString();
        const fullUrl = `${baseUrl}/stories?${queryString}`;
        console.log('Making request to:', fullUrl);
        
        // Make authenticated request - the api instance will handle the token
        const response = await api.get('/stories', {
          params: {
            approved: 'false',  // Use boolean false instead of string 'false'
            limit: 100
          }
        });
        
        console.log('Full response:', response);
        console.log('Response data:', response?.data);
        
        // The response is paginated, extract the docs array
        const stories = response?.data|| [];
        
        console.log('Found unapproved stories:', stories.length);
        console.log('Stories data:', stories);
        
        // Set unapproved stories (no need to filter as we already filtered in the API)
        setUnapprovedStories(stories);
      } catch (err) {
        console.error('Error fetching unapproved stories:', err);
        if (err.response) {
          console.error('Response data:', err.response.data);
          console.error('Response status:', err.response.status);
          
          if (err.response.status === 401) {
            setError('Session expired. Please log in again.');
            // Optionally trigger logout
            logout();
          } else {
            setError('Failed to load unapproved stories. Please refresh the page to try again.');
          }
        } else {
          setError('Network error. Please check your connection and try again.');
        }
      }
    }
  }, [user?.role, logout]);

  // Handle story approval/rejection
  const handleApproveStory = async (storyId, approve = true) => {
    try {
      if (approve) {
        // If approving, update the story status
        await api.put(`/stories/${storyId}`, { isApproved: true });
        setSuccess('Story approved successfully!');
      } else {
        // If rejecting, delete the story
        await api.delete(`/stories/${storyId}`);
        setSuccess('Story rejected and deleted successfully!');
      }
      
      // Refresh the page after a short delay to show the success message
      setTimeout(() => {
        window.location.reload();
      }, 1000);
    } catch (err) {
      console.error('Error updating story approval:', err);
      setError(err.response?.data?.message || `Failed to ${approve ? 'approve' : 'reject'} story`);
    }
  };

  // Handle form input changes
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setStoryForm(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    
    try {
      let response;
      
      if (editingStory) {
        // Update existing story
        const updatedStory = await api.put(`/stories/${editingStory._id}`, storyForm);
        console.log('Story update response:', updatedStory);
        
        setStories(prevStories => 
          prevStories.map(story => 
            story._id === editingStory._id ? updatedStory : story
          )
        );
        setSuccess('Story updated successfully!');
      } else {
        // Create new story
        const newStory = await api.post('/stories', storyForm);
        console.log('New story data:', newStory);
        
        if (!newStory) {
          throw new Error('Failed to create story: No response from server');
        }
        
        // Add the new story to the beginning of the list
        setStories(prevStories => [newStory, ...prevStories]);
        
        // Determine the success message based on approval status
        const isApproved = newStory.isApproved === true || user?.role === 'admin';
        const approvalMessage = isApproved
          ? 'Your story has been published!' 
          : 'Your story has been submitted for admin approval. It will be visible to others once approved.';
        
        setSuccess(approvalMessage);
        
        // If admin, refresh the unapproved stories list
        if (user?.role === 'admin') {
          fetchUnapprovedStories();
        }
      }
      
      // Reset form and close modal
      setShowForm(false);
      setStoryForm({ title: '', content: '', tags: '' });
      setEditingStory(null);
      
    } catch (err) {
      console.error('Error saving story:', err);
      const errorMessage = err.response?.data?.message || 'Failed to save story';
      setError(errorMessage);
      
      // If it's a validation error, show more details
      if (err.response?.data?.errors) {
        const validationErrors = Object.values(err.response.data.errors)
          .map(err => err.msg || err)
          .join(' ');
        setError(`Validation error: ${validationErrors}`);
      }
    }
  };

  // Handle story deletion
  const handleDelete = async (storyId) => {
    if (!window.confirm('Are you sure you want to delete this story?')) return;
    try {
      await api.delete(`/stories/${storyId}`);
      setStories(stories.filter(story => story._id !== storyId));
    } catch (err) {
      console.error('Error deleting story:', err);
      setError(err.response?.data?.message || 'Failed to delete story');
    }
  };

  // Handle like/unlike
  const handleLike = async (storyId) => {
    if (!user) {
      setError('Please log in to like stories');
      return;
    }
    
    try {
      const response = await api.post(`/stories/${storyId}/like`);
      
      if (response && response._id) {
        // Update the stories list with the updated story
        setStories(prevStories => 
          prevStories.map(story => 
            story._id === storyId ? { 
              ...story, 
              likes: response.likes || [] 
            } : story
          )
        );
      }
    } catch (err) {
      console.error('Error updating like:', err);
      setError(err.response?.data?.message || 'Failed to update like');
    }
  };

  // Handle comment submission
  const handleCommentSubmit = async (storyId) => {
    const comment = commentText[storyId]?.trim();
    if (!comment) return;
    
    if (!user) {
      setError('Please log in to add comments');
      return;
    }
    
    try {
      const response = await api.post(`/stories/${storyId}/comments`, {
        text: comment
      });
      
      if (response && response._id) {
        // Update the stories list with the updated story
        setStories(prevStories => 
          prevStories.map(story => 
            story._id === storyId ? { ...story, ...response } : story
          )
        );
        
        // Clear the comment input
        setCommentText(prev => ({ ...prev, [storyId]: '' }));
      }
    } catch (err) {
      console.error('Error adding comment:', err);
      setError(err.response?.data?.message || 'Failed to add comment');
    }
  };

  // Format date
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Success Stories</h1>
          {user && (
            <button
              onClick={() => setShowForm(true)}
              className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
            >
              Share Your Story
            </button>
          )}
        </div>

        {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mb-4" role="alert">
          <span className="block sm:inline">{error}</span>
        </div>}
        
        {success && <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded relative mb-4" role="alert">
          <span className="block sm:inline">{success}</span>
        </div>}
        
        {/* Story Form Modal */}
        {showForm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-xl font-bold">
                    {editingStory ? 'Edit Story' : 'Share Your Success Story'}
                  </h2>
                  <button
                    onClick={() => {
                      setShowForm(false);
                      setEditingStory(null);
                      setStoryForm({ title: '', content: '', tags: '' });
                    }}
                    className="text-gray-500 hover:text-gray-700"
                  >
                    ✕
                  </button>
                </div>
                
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Title
                    </label>
                    <input
                      type="text"
                      name="title"
                      value={storyForm.title}
                      onChange={handleInputChange}
                      className="w-full p-2 border rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Enter story title"
                      required
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Your Story
                    </label>
                    <textarea
                      name="content"
                      value={storyForm.content}
                      onChange={handleInputChange}
                      rows={8}
                      className="w-full p-2 border rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Share your success story..."
                      required
                    ></textarea>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Tags (comma separated)
                    </label>
                    <input
                      type="text"
                      name="tags"
                      value={storyForm.tags}
                      onChange={handleInputChange}
                      className="w-full p-2 border rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="e.g., career, education, entrepreneurship"
                    />
                  </div>
                  
                  <div className="flex justify-end space-x-3 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowForm(false);
                        setEditingStory(null);
                        setStoryForm({ title: '', content: '', tags: '' });
                      }}
                      className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700"
                    >
                      {editingStory ? 'Update Story' : 'Publish Story'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* Stories List */}
        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
            <p className="mt-2 text-gray-600">Loading stories...</p>
          </div>
        ) : stories.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-lg shadow">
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
                d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <h3 className="mt-2 text-lg font-medium text-gray-900">No stories yet</h3>
            <p className="mt-1 text-sm text-gray-500">
              Be the first to share your success story!
            </p>
            {user && (
              <div className="mt-6">
                <button
                  onClick={() => setShowForm(true)}
                  className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  <svg
                    className="-ml-1 mr-2 h-5 w-5"
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path
                      fillRule="evenodd"
                      d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z"
                      clipRule="evenodd"
                    />
                  </svg>
                  Share Your Story
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            {stories && Array.isArray(stories) && stories.length > 0 ? (
              stories.map((story) => (
                story && story._id && story.title ? (
                  <article key={story._id} className="bg-white shadow overflow-hidden rounded-lg">
                <div className="px-6 py-5 border-b border-gray-200">
                  <div className="flex justify-between items-start">
                    <div>
                      <h2 className="text-xl font-semibold text-gray-900">{story.title}</h2>
                      <div className="mt-1 flex items-center text-sm text-gray-500">
                        <span>By {story.author?.name || 'Anonymous'}</span>
                        <span className="mx-2">•</span>
                        <time dateTime={story.createdAt}>
                          {formatDate(story.createdAt)}
                        </time>
                      </div>
                    </div>
                    {(user?.role === 'admin' || user?._id === story.author?._id) && (
                      <div className="flex space-x-2">
                        <button
                          onClick={() => {
                            setEditingStory(story);
                            setStoryForm({
                              title: story.title,
                              content: story.content,
                              tags: story.tags?.join(', ') || ''
                            });
                            setShowForm(true);
                          }}
                          className="text-blue-600 hover:text-blue-800"
                          title="Edit story"
                        >
                          ✏️
                        </button>
                        <button
                          onClick={() => handleDelete(story._id)}
                          className="text-red-600 hover:text-red-800"
                          title="Delete story"
                        >
                          🗑️
                        </button>
                      </div>
                    )}
                  </div>
                  
                  {story.tags?.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {story.tags.map((tag, index) => (
                        <span
                          key={index}
                          className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
                        >
                          {tag.trim()}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                
                <div className="px-6 py-4">
                  <div className="prose max-w-none text-gray-700 whitespace-pre-line">
                    {story.content}
                  </div>
                </div>
                
                <div className="px-6 py-3 bg-gray-50 border-t border-gray-200">
                  <div className="flex items-center justify-between">
                    <button
                      onClick={() => handleLike(story._id)}
                      className={`flex items-center space-x-1 ${
                        story.likes?.some(like => 
                          typeof like === 'string' 
                            ? like === user?._id 
                            : like._id === user?._id
                        ) 
                          ? 'text-pink-500 hover:text-pink-600' 
                          : 'text-gray-500 hover:text-gray-700'
                      } transition-colors duration-200`}
                      disabled={!user}
                      title={user ? 'Like this story' : 'Please log in to like'}
                    >
                      <svg
                        className="h-5 w-5"
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                      >
                        <path
                          fillRule="evenodd"
                          d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z"
                          clipRule="evenodd"
                        />
                      </svg>
                      <span>{story.likes?.length || 0} Likes</span>
                    </button>
                    
                    <div className="text-sm text-gray-500">
                      {story.comments?.length || 0} Comments
                    </div>
                  </div>
                </div>
                
                {/* Comments Section */}
                <div className="border-t border-gray-200 bg-gray-50 p-4">
                  {story.comments?.map((comment, index) => (
                    <div 
                      key={index} 
                      className="mb-3 pb-3 border-b border-gray-200 last:border-0 last:mb-0 last:pb-0"
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <span className="text-sm font-medium text-gray-900">
                            {comment.author?.name || 'Anonymous'}
                          </span>
                          <span className="mx-1 text-gray-500">•</span>
                          <span className="text-xs text-gray-500">
                            {new Date(comment.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        {(user?.role === 'admin' || user?._id === comment.author?._id) && (
                          <button
                            onClick={async () => {
                              if (window.confirm('Are you sure you want to delete this comment?')) {
                                try {
                                  await api.delete(
                                    `/stories/${story._id}/comments/${comment._id}`
                                  );
                                  
                                  // Update the stories list by removing the deleted comment
                                  setStories(prevStories => 
                                    prevStories.map(s => {
                                      if (s._id === story._id) {
                                        return {
                                          ...s,
                                          comments: s.comments.filter(c => c._id !== comment._id)
                                        };
                                      }
                                      return s;
                                    })
                                  );
                                } catch (err) {
                                  console.error('Error deleting comment:', err);
                                  setError(err.response?.data?.message || 'Failed to delete comment');
                                }
                              }
                            }}
                            className="text-red-500 hover:text-red-700 text-xs"
                            title="Delete comment"
                          >
                            ×
                          </button>
                        )}
                      </div>
                      <p className="mt-1 text-sm text-gray-700">{comment.text}</p>
                    </div>
                  ))}
                  
                  {user ? (
                    <div className="mt-4 flex">
                      <input
                        type="text"
                        value={commentText[story._id] || ''}
                        onChange={(e) => setCommentText(prev => ({
                          ...prev,
                          [story._id]: e.target.value
                        }))}
                        placeholder="Add a comment..."
                        className="flex-1 min-w-0 block w-full px-3 py-2 rounded-l-md border border-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                        onKeyPress={(e) => e.key === 'Enter' && handleCommentSubmit(story._id)}
                      />
                      <button
                        onClick={() => handleCommentSubmit(story._id)}
                        disabled={!commentText[story._id]?.trim()}
                        className={`inline-flex items-center px-4 py-2 border border-l-0 border-gray-300 rounded-r-md shadow-sm text-sm font-medium ${
                          commentText[story._id]?.trim()
                            ? 'bg-blue-600 text-white hover:bg-blue-700'
                            : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                        }`}
                      >
                        Post
                      </button>
                    </div>
                  ) : (
                    <div className="mt-2 text-center text-sm text-gray-500">
                      <button
                        onClick={() => {
                          // Redirect to login or show login modal
                          window.location.href = '/login';
                        }}
                        className="text-blue-600 hover:text-blue-800 font-medium"
                      >
                        Log in
                      </button>{' '}
                      to comment on this story
                    </div>
                  )}
                </div>
                  </article>
                ) : null
              ))
            ) : (
              <div className="text-center py-8">
                <p className="text-gray-500">No stories found. Be the first to share your story!</p>
              </div>
            )}
          </div>
        )}
        
        {/* Admin: Show unapproved stories */}
        {user?.role === 'admin' && (
          <div className="mb-8">
            <h2 className="text-xl font-semibold mb-4 text-gray-700">Pending Approval</h2>
            {unapprovedStories.length === 0 ? (
              <p className="text-gray-500 italic">No stories pending approval.</p>
            ) : (
              <div className="space-y-6">
                {unapprovedStories.map(story => (
                  <div key={story._id} className="bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="text-lg font-medium">{story.title}</h3>
                        <p className="text-sm text-gray-600 mb-2">
                          By {story.author?.name || 'Unknown'} • {formatDate(story.createdAt)}
                        </p>
                        <p className="text-gray-700">{story.content.substring(0, 200)}...</p>
                      </div>
                      <div className="flex space-x-2">
                        <button
                          onClick={() => handleApproveStory(story._id, true)}
                          className="text-green-600 hover:text-green-800 text-sm font-medium"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => handleApproveStory(story._id, false)}
                          className="text-red-600 hover:text-red-800 text-sm font-medium"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
