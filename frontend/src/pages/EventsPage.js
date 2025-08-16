import React, { useEffect, useState } from 'react';
import api from '../api/api';
import { useUser } from '../context/UserContext';

export default function EventsPage() {
  const { user } = useUser();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [eventForm, setEventForm] = useState({ title: '', date: '', location: '', description: '' });
  const [eventLoading, setEventLoading] = useState(false);
  const [eventError, setEventError] = useState('');
  const [editingEvent, setEditingEvent] = useState(null);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    api.get('/events')
      .then(response => {
        console.log('Events API Response:', response);
        // The backend returns an object with events in the 'events' property
        let eventsData = [];
        if (response && response.events) {
          // Handle case where data is in response.events
          console.log('Response has events property');
          eventsData = Array.isArray(response.events) ? response.events : [];
        } else if (response && response.data) {
          // Fallback to response.data if response.events doesn't exist
          console.log('Response has data property');
          eventsData = Array.isArray(response.data) ? response.data : [];
        } else if (response && response.docs) {
          // Fallback to response.docs if it exists (pagination)
          console.log('Response has docs property');
          eventsData = Array.isArray(response.docs) ? response.docs : [];
        } else if (Array.isArray(response)) {
          // Handle case where response is directly the array
          console.log('Response is an array');
          eventsData = response;
        } else {
          console.log('Unexpected response format:', response);
        }
        console.log('Processed events data:', eventsData);
        setEvents(eventsData);
      })
      .catch(err => {
        console.error('Error fetching events:', err);
        setError(err.response?.data?.message || 'Failed to load events');
        setEvents([]); // Ensure events is always an array
      })
      .finally(() => setLoading(false));
  }, [user]);

  const handleChange = e => {
    setEventForm({ ...eventForm, [e.target.name]: e.target.value });
  };

  const handleSubmit = async e => {
    e.preventDefault();
    setEventLoading(true);
    setEventError('');
    try {
      if (editingEvent) {
        const res = await api.put(`/events/${editingEvent._id}`, eventForm);
        setEvents(events.map(ev => (ev._id === editingEvent._id ? res.data : ev)));
      } else {
        const res = await api.post('/events', eventForm);
        setEvents([res.data, ...events]);
      }
      setShowModal(false);
      setEventForm({ title: '', date: '', location: '', description: '' });
      setEditingEvent(null);
    } catch (err) {
      setEventError(err.response?.data?.message || 'Failed to save event');
    } finally {
      setEventLoading(false);
    }
  };

  const handleEdit = event => {
    setEditingEvent(event);
    setEventForm({ title: event.title, date: event.date?.slice(0,10) || '', location: event.location, description: event.description });
    setShowModal(true);
  };

  const handleDelete = async eventId => {
    if (!window.confirm('Are you sure you want to delete this event?')) return;
    try {
      await api.delete(`/events/${eventId}`);
      setEvents(events.filter(ev => ev._id !== eventId));
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete event');
    }
  };

  if (!user) {
    return (
      <div className="p-8">
        <h1 className="text-2xl font-bold mb-4">Events & Reunions</h1>
        <div className="text-red-600">You must be logged in to view events.</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-8">
      <h1 className="text-2xl font-bold mb-4">Events & Reunions</h1>
      {user && (user.role === 'admin' || user.role === 'employer') && (
        <>
          <button
            className="mb-4 bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
            onClick={() => { setShowModal(true); setEditingEvent(null); setEventForm({ title: '', date: '', location: '', description: '' }); }}
          >
            + Add Event
          </button>
          {showModal && (
            <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-40 z-50">
              <div className="bg-white p-6 rounded shadow-md w-full max-w-md relative">
                <button className="absolute top-2 right-2 text-gray-500" onClick={() => setShowModal(false)}>✕</button>
                <h2 className="text-xl font-bold mb-4">{editingEvent ? 'Edit Event' : 'Add Event'}</h2>
                <form onSubmit={handleSubmit} className="space-y-3">
                  <input type="text" name="title" placeholder="Event Title" value={eventForm.title} onChange={handleChange} className="w-full px-3 py-2 border rounded" required />
                  <input type="date" name="date" placeholder="Date" value={eventForm.date} onChange={handleChange} className="w-full px-3 py-2 border rounded" required />
                  <input type="text" name="location" placeholder="Location" value={eventForm.location} onChange={handleChange} className="w-full px-3 py-2 border rounded" required />
                  <textarea name="description" placeholder="Description" value={eventForm.description} onChange={handleChange} className="w-full px-3 py-2 border rounded" required />
                  <button type="submit" className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700" disabled={eventLoading}>
                    {eventLoading ? (editingEvent ? 'Saving...' : 'Posting...') : (editingEvent ? 'Save Changes' : 'Post Event')}
                  </button>
                  {eventError && <div className="text-red-500 text-sm text-center">{eventError}</div>}
                </form>
              </div>
            </div>
          )}
        </>
      )}
      {loading ? (
        <div>Loading events...</div>
      ) : error ? (
        <div className="text-red-600">{error}</div>
      ) : events.length === 0 ? (
        <div>No events found.</div>
      ) : (
        <ul className="space-y-4">
          {events.map(event => (
            <li key={event._id} className="border rounded p-4 relative">
              <div className="font-semibold text-lg">{event.title}</div>
              <div className="text-gray-600">{event.location}</div>
              <div className="text-gray-500 text-sm">{event.date ? new Date(event.date).toLocaleDateString() : ''}</div>
              <div className="mt-2">{event.description}</div>
              {user && (user.role === 'admin' || user.role === 'employer') && (
                <div className="absolute top-2 right-2 flex gap-2">
                  <button
                    className="text-blue-600 hover:underline text-sm"
                    onClick={() => handleEdit(event)}
                  >Edit</button>
                  <button
                    className="text-red-600 hover:underline text-sm"
                    onClick={() => handleDelete(event._id)}
                  >Delete</button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
