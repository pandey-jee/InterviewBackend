import express from 'express';
import {
  startInterview,
  submitAnswer,
  getSession,
  getHistory,
  abandonSession,
  getCooldownStatus
} from '../controllers/interview.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = express.Router();

// All routes are protected
router.use(protect);

router.post('/start', startInterview);
router.get('/cooldown-status', getCooldownStatus);
router.post('/:sessionId/answer', submitAnswer);
router.get('/:sessionId', getSession);
router.get('/', getHistory); // Note: This is GET /api/interviews (for history)
router.put('/:sessionId/abandon', abandonSession);

export default router;
