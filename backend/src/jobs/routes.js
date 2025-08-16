import express from 'express';
import { protect } from '../auth/middleware.js';
import {
  createJob,
  getJobs,
  getJob,
  updateJob,
  deleteJob,
  applyForJob,
  getJobFilterOptions,
  getJobApplications
} from '../controllers/jobController.js';

const router = express.Router();

// Public routes
router.get('/', getJobs);
router.get('/filter-options', getJobFilterOptions);
router.get('/:id', getJob);

// Protected routes
router.use(protect);
router.post('/', createJob);
router.put('/:id', updateJob);
router.delete('/:id', deleteJob);
router.post('/:id/apply', applyForJob);
router.get('/:id/applications', getJobApplications);

export default router;
