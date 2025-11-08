import express from 'express';
import {
  getSessionFeedback,
  getPerformanceTrends
} from '../controllers/feedback.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = express.Router();

// All routes are protected
router.use(protect);

router.get('/trends', getPerformanceTrends);
router.get('/:sessionId', getSessionFeedback);

export default router;
