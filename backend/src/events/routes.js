import express from 'express';
import { protect } from '../auth/middleware.js';
import {
  createEvent,
  getEvents,
  getEvent,
  updateEvent,
  deleteEvent,
  registerForEvent,
  getEventStats
} from '../controllers/eventController.js';

const router = express.Router();

// Public routes
router.get('/', getEvents);
router.get('/:id', getEvent);

// Protected routes
router.use(protect);

// Organizer & Admin routes
router.post('/', createEvent);
router.put('/:id', updateEvent);
router.delete('/:id', deleteEvent);

// Event registration
router.post('/:id/register', registerForEvent);

// Admin only routes
router.get('/stats', getEventStats);

export default router;
