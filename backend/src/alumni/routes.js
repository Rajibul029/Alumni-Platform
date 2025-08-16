import express from 'express';
import { protect } from '../auth/middleware.js';
import {
  getAlumni,
  getAlumnus,
  updateAlumnus,
  deleteAlumnus,
  searchAlumni,
  createAlumnus
} from '../controllers/alumniController.js';

const router = express.Router();

// Apply authentication middleware to all routes
router.use(protect);

// Create or update profile
router.route('/')
  .get(getAlumni)
  .post(createAlumnus);

// Get, update, or delete a specific alumnus
router.route('/:id')
  .get(getAlumnus)
  .put(updateAlumnus)
  .delete(deleteAlumnus);

// Search alumni
router.get('/search', searchAlumni);

export default router;
