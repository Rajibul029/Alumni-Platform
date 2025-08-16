import express from 'express';
import { protect } from './middleware.js';
import { register, login, getMe, updateProfile, refreshToken } from '../controllers/authController.js';

const router = express.Router();

// Public routes
router.post('/register', register);
router.post('/login', login);
router.post('/refresh-token', refreshToken);

// Protected routes
router.use(protect);
router.get('/me', getMe);
router.put('/update-profile', updateProfile);

export default router;
