import User from '../models/User.model.js';
import InterviewSession from '../models/InterviewSession.model.js';

/**
 * @desc    Get user statistics
 * @route   GET /api/users/stats
 * @access  Private
 */
export const getUserStats = async (req, res) => {
  try {
    const stats = await InterviewSession.getUserStats(req.user._id);

    res.status(200).json({
      success: true,
      data: { stats }
    });
  } catch (error) {
    console.error('Get user stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching user statistics',
      error: error.message
    });
  }
};

/**
 * @desc    Get user dashboard data
 * @route   GET /api/users/dashboard
 * @access  Private
 */
export const getDashboard = async (req, res) => {
  try {
    // Get user stats
    const stats = await InterviewSession.getUserStats(req.user._id);

    // Get recent sessions
    const recentSessions = await InterviewSession.find({
      userId: req.user._id,
      status: 'completed'
    })
    .sort({ completedAt: -1 })
    .limit(5)
    .select('interviewType subjects overallScore completedAt duration');

    // Get subject-wise performance
    const subjectPerformance = await InterviewSession.aggregate([
      { $match: { userId: req.user._id, status: 'completed' } },
      { $unwind: '$scoresBySubject' },
      {
        $group: {
          _id: '$scoresBySubject.subject',
          averageScore: { $avg: '$scoresBySubject.score' },
          totalQuestions: { $sum: '$scoresBySubject.questionsAnswered' }
        }
      },
      { $sort: { averageScore: -1 } }
    ]);

    res.status(200).json({
      success: true,
      data: {
        stats,
        recentSessions,
        subjectPerformance
      }
    });
  } catch (error) {
    console.error('Get dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching dashboard data',
      error: error.message
    });
  }
};

/**
 * @desc    Update user preferences
 * @route   PUT /api/users/preferences
 * @access  Private
 */
export const updatePreferences = async (req, res) => {
  try {
    const { preferredSubjects, difficultyLevel, notificationsEnabled } = req.body;

    const updates = {};
    if (preferredSubjects) updates['preferences.preferredSubjects'] = preferredSubjects;
    if (difficultyLevel) updates['preferences.difficultyLevel'] = difficultyLevel;
    if (notificationsEnabled !== undefined) updates['preferences.notificationsEnabled'] = notificationsEnabled;

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    res.status(200).json({
      success: true,
      message: 'Preferences updated successfully',
      data: { preferences: user.preferences }
    });
  } catch (error) {
    console.error('Update preferences error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating preferences',
      error: error.message
    });
  }
};
