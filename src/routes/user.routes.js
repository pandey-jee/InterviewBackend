import express from 'express';
import {
  getUserStats,
  getDashboard,
  updatePreferences
} from '../controllers/user.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = express.Router();

// All routes are protected
router.use(protect);

router.get('/stats', getUserStats);
router.get('/dashboard', getDashboard);
router.put('/preferences', updatePreferences);

export default router;
