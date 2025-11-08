import express from 'express';
import {
  getQuestions,
  getQuestionStats,
  getQuestionById
} from '../controllers/question.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = express.Router();

// All routes are protected
router.use(protect);

router.get('/stats', getQuestionStats);
router.get('/:id', getQuestionById);
router.get('/', getQuestions);

export default router;
