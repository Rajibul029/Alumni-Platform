import React, { useEffect, useState } from 'react';
import { FiSearch, FiEdit2, FiMail } from 'react-icons/fi';
import { FaLinkedin, FaGithub, FaTwitter } from 'react-icons/fa';
import api from '../api/api';
import { useUser } from '../context/UserContext';

export default function DirectoryPage() {
  const { user } = useUser();
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: '',
    email: '',
    graduationYear: '',
    degree: '',
    jobTitle: '',
    company: '',
    location: '',
    bio: '',
    skills: [],
    linkedin: '',
    github: '',
    twitter: ''
  });
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    console.log('Fetching alumni profiles...');
    api.get('/alumni')
      .then(res => {
        console.log('Alumni API Response:', res);

        console.log('Alumni API Response:', {
          status: res,
          data: res,
          isArray: Array.isArray(res),
          length: Array.isArray(res) ? res.length : 'N/A'
        });
        setProfiles(Array.isArray(res) ? res : []);
      })
      .catch(err => {
        console.error('Error loading alumni:', {
          error: err,
          response: err.response?.data,
          status: err.response?.status,
          statusText: err.response?.statusText,
          config: {
            url: err.config?.url,
            method: err.config?.method,
            headers: {
              ...err.config?.headers,
              Authorization: err.config?.headers?.Authorization ? 'Bearer [REDACTED]' : undefined
            }
          }
        });
        setError(err.response?.data?.message || 'Failed to load alumni');
      })
      .finally(() => {
        console.log('Current profiles state:', profiles);
        setLoading(false);
      });
  }, [user]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (!searchTerm.trim()) {
      // If search is empty, reload all profiles
      loadProfiles();
      return;
    }
    setLoading(true);
    api.get(`/alumni?search=${searchTerm}`)
      .then(res => {
        setProfiles(Array.isArray(res.data) ? res.data : []);
      })
      .catch(err => {
        console.error('Search error:', err);
        setError(err.response?.data?.message || 'Search failed');
      })
      .finally(() => setLoading(false));
  };

  const loadProfiles = () => {
    setLoading(true);
    api.get('/alumni')
      .then(res => {
        setProfiles(Array.isArray(res.data) ? res.data : []);
      })
      .catch(err => {
        console.error('Error loading alumni:', err);
        setError(err.response?.data?.message || 'Failed to load alumni');
      })
      .finally(() => setLoading(false));
  };

  const handleProfileChange = (e) => {
    setProfileForm({ ...profileForm, [e.target.name]: e.target.value });
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    setFormError('');
    try {
      const isUpdate = profileForm._id;
      const endpoint = isUpdate ? `/alumni/${profileForm._id}` : '/alumni';
      const method = isUpdate ? 'put' : 'post';
      
      // Prepare form data if you're sending files
      const formData = new FormData();
      Object.keys(profileForm).forEach(key => {
        formData.append(key, profileForm[key]);
      });
  
      const res = await api[method](endpoint, formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      
      if (isUpdate) {
        setProfiles(profiles.map(p => p._id === res.data._id ? res.data : p));
      } else {
        setProfiles([...profiles, res.data]);
      }
      setShowModal(false);
    } catch (err) {
      console.error('Profile update error:', err);
      setFormError(err.response?.data?.message || 'Failed to save profile');
    } finally {
      setFormLoading(false);
    }
  };

  const loadProfileForEdit = (profile = {}) => {
    console.log("profile", profile);
    setProfileForm({
      name: profile.name || '',
      email: profile.email || '',
      graduationYear: profile.graduationYear || '',
      degree: profile.degree || '',
      jobTitle: profile.jobTitle || '',
      company: profile.company || '',
      location: profile.location || '',
      bio: profile.bio || '',
      skills: Array.isArray(profile.skills) ? profile.skills.join(', ') : '',
      linkedin: profile.linkedin || '',
      github: profile.github || '',
      twitter: profile.twitter || ''
    });
    setShowModal(true);
  };

  const filteredProfiles = searchTerm
    ? profiles.filter(profile =>
      `${profile.name || ''} ${profile.graduationYear || ''} ${profile.degree || ''} ${profile.jobTitle || ''} ${profile.company || ''} ${profile.location || ''} ${profile.skills?.join(' ') || ''}`
        .toLowerCase()
        .includes(searchTerm.toLowerCase())
    )
    : profiles;

  if (!user) {
    return (
      <div className="p-8">
        <h1 className="text-2xl font-bold mb-4">Alumni Directory</h1>
        <div className="text-red-600">You must be logged in to view the alumni directory.</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-8">
      <h1 className="text-2xl font-bold mb-4">Alumni Directory</h1>

      <div className="mb-6">
        <form onSubmit={handleSearch} className="flex gap-2">
          <input
            type="text"
            placeholder="Search by name, batch, company..."
            className="flex-1 p-2 border rounded"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">
            Search
          </button>
        </form>
      </div>

      {user && (
        <button
          onClick={() => loadProfileForEdit(Array.isArray(profiles) ? profiles.find(p => p?._id === user?._id) : {})}
          className="mb-6 bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
          disabled={!Array.isArray(profiles)}
        >
          {Array.isArray(profiles)
            ? (profiles.some(p => p?._id === user?._id) ? 'Update My Profile' : 'Create My Profile')
            : 'Loading...'}
        </button>
      )}

      {showModal && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-40 z-50">
          <div className="bg-white p-6 rounded shadow-md w-full max-w-2xl relative max-h-[80vh] overflow-y-auto">
            <button className="absolute top-2 right-2 text-gray-500" onClick={() => setShowModal(false)}>✕</button>
            <h2 className="text-xl font-bold mb-4">Update Profile</h2>
            <form onSubmit={handleProfileSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Profile Photo</label>
                  <div className="mt-1 flex items-center">
                    <span className="inline-block h-12 w-12 rounded-full overflow-hidden bg-gray-100 mr-4">
                      <img
                        src={profileForm.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(profileForm.name || 'U')}&background=random`}
                        alt="Profile preview"
                        className="h-full w-full object-cover"
                      />
                    </span>
                    <label className="cursor-pointer bg-white py-2 px-3 border border-gray-300 rounded-md shadow-sm text-sm leading-4 font-medium text-gray-700 hover:bg-gray-50">
                      <span>Upload</span>
                      <input
                        type="file"
                        className="sr-only"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onloadend = () => {
                              setProfileForm({ ...profileForm, avatar: reader.result });
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                    </label>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Name</label>
                  <input type="text" name="name" value={profileForm.name} onChange={handleProfileChange} className="w-full p-2 border rounded" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Email</label>
                  <input type="text" name="email" value={profileForm.email} onChange={handleProfileChange} className="w-full p-2 border rounded" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Graduation Year</label>
                  <input type="text" name="graduationYear" value={profileForm.graduationYear} onChange={handleProfileChange} className="w-full p-2 border rounded" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Department</label>
                  <input type="text" name="degree" value={profileForm.degree} onChange={handleProfileChange} className="w-full p-2 border rounded" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Current Job Title</label>
                  <input type="text" name="jobTitle" value={profileForm.jobTitle} onChange={handleProfileChange} className="w-full p-2 border rounded" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Company</label>
                  <input type="text" name="company" value={profileForm.company} onChange={handleProfileChange} className="w-full p-2 border rounded" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Location</label>
                  <input type="text" name="location" value={profileForm.location} onChange={handleProfileChange} className="w-full p-2 border rounded" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">LinkedIn</label>
                  <input type="url" name="linkedin" value={profileForm.linkedin} onChange={handleProfileChange} className="w-full p-2 border rounded" placeholder="https://" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">GitHub</label>
                  <input type="url" name="github" value={profileForm.github} onChange={handleProfileChange} className="w-full p-2 border rounded" placeholder="https://" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Bio</label>
                <textarea name="bio" value={profileForm.bio} onChange={handleProfileChange} rows="4" className="w-full p-2 border rounded"></textarea>
              </div>
              <button
                type="submit"
                className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700"
                disabled={formLoading}
              >
                {formLoading ? 'Saving...' : 'Save Profile'}
              </button>
              {formError && <div className="text-red-500 text-sm text-center">{formError}</div>}
            </form>
          </div>
        </div>
      )}

      {loading ? (
        <div>Loading alumni profiles...</div>
      ) : error ? (
        <div className="text-red-600">{error}</div>
      ) : !Array.isArray(filteredProfiles) || filteredProfiles.length === 0 ? (
        <div>No alumni found.</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 align-center">
          {filteredProfiles.map(profile => (
            <div key={profile?._id || `profile-${Math.random().toString(36).substr(2, 9)}`} className="border rounded-lg p-6 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between">
                <div>
                  {/* Profile review */}
                  {console.log(profile)
                  }
                  {/*profile image */}
                  <img
                    src={profile?.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(profile?.name || 'User')}&background=random`}
                    alt={profile?.name || 'Profile'}
                    className="w-16 h-16 rounded-full"
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(profile?.name || 'User')}&background=random`;
                    }}
                  />
                  <h3 className="text-xl font-semibold">{profile?.name}</h3>
                  <p className="text-gray-600">{profile?.graduationYear} • {profile?.degree}</p>
                  {profile?.company && (
                    <p className="mt-2">
                      <span className="font-medium">{profile?.company}</span>
                    </p>
                  )}
                  {profile?.location && <p className="text-gray-600 text-sm">{profile?.location}</p>}
                  {profile?.skills && <p className="text-gray-600 text-sm">Skills: {profile?.skills.join(', ')}</p>}
                </div>
                {user?._id === profile?._id && (
                  <button
                    onClick={() => loadProfileForEdit(profile)}
                    className="text-blue-600 hover:underline text-sm"
                  >
                    Edit
                  </button>
                )}
              </div>

              {profile?.bio && <p className="mt-3 text-gray-700">{profile?.bio}</p>}

              {(profile?.linkedin || profile?.github) && (
                <div className="mt-4 flex gap-3">
                  {profile?.linkedin && (
                    <a
                      href={profile?.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#0077b5] hover:opacity-80 transition-opacity"
                      aria-label="LinkedIn Profile"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="24"
                        height="24"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        className="w-5 h-5"
                      >
                        <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
                      </svg>
                    </a>
                  )}
                  {profile?.github && (
                    <a
                      href={profile?.github}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-gray-800 hover:opacity-80 transition-opacity dark:text-gray-200"
                      aria-label="GitHub Profile"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="24"
                        height="24"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        className="w-5 h-5"
                      >
                        <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61-.546-1.386-1.332-1.755-1.332-1.755-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222 0 1.604-.015 2.896-.015 3.286 0 .315.21.69.825.574 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
                      </svg>
                    </a>
                  )}
                  {profile?.twitter && (
                    <a
                      href={profile?.twitter}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#1DA1F2] hover:opacity-80 transition-opacity"
                      aria-label="Twitter Profile"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="24"
                        height="24"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        className="w-5 h-5"
                      >
                        <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.96-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z" />
                      </svg>
                    </a>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
