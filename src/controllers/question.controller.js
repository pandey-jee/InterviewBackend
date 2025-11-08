import questionService from '../services/question.service.js';
import Question from '../models/Question.model.js';

/**
 * @desc    Get questions by filter
 * @route   GET /api/questions
 * @access  Private
 */
export const getQuestions = async (req, res) => {
  try {
    const { subject, difficulty, page = 1, limit = 50 } = req.query;

    const filter = {};
    if (subject) filter.subject = subject;
    if (difficulty) filter.difficulty = difficulty;

    const result = await questionService.getQuestionsByFilter(
      filter,
      parseInt(limit),
      (parseInt(page) - 1) * parseInt(limit)
    );

    res.status(200).json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('Get questions error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching questions',
      error: error.message
    });
  }
};

/**
 * @desc    Get question statistics
 * @route   GET /api/questions/stats
 * @access  Private
 */
export const getQuestionStats = async (req, res) => {
  try {
    const stats = await questionService.getQuestionStats();

    res.status(200).json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Get question stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching question statistics',
      error: error.message
    });
  }
};

/**
 * @desc    Get single question by ID
 * @route   GET /api/questions/:id
 * @access  Private
 */
export const getQuestionById = async (req, res) => {
  try {
    const question = await Question.findById(req.params.id);

    if (!question) {
      return res.status(404).json({
        success: false,
        message: 'Question not found'
      });
    }

    res.status(200).json({
      success: true,
      data: { question }
    });
  } catch (error) {
    console.error('Get question by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching question',
      error: error.message
    });
  }
};
