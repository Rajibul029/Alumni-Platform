import express from 'express';
import { protect } from '../auth/middleware.js';
import {
  createDonation,
  getDonations,
  getMyDonations,
  getDonation,
  updateDonationStatus,
  deleteDonation,
  getDonationStats
} from '../controllers/donationController.js';

const router = express.Router();

// Apply authentication middleware to all routes
router.use(protect);

// User routes
router.post('/', createDonation);
router.get('/my-donations', getMyDonations);

// Admin routes
router.get('/', getDonations);
router.get('/stats', getDonationStats);
router.route('/:id')
  .get(getDonation)
  .put(updateDonationStatus)
  .delete(deleteDonation);

export default router;
