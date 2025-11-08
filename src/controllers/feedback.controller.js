import InterviewSession from '../models/InterviewSession.model.js';

/**
 * @desc    Get detailed feedback for a session
 * @route   GET /api/feedback/:sessionId
 * @access  Private
 */
export const getSessionFeedback = async (req, res) => {
  try {
    const { sessionId } = req.params;

    const session = await InterviewSession.findOne({
      _id: sessionId,
      userId: req.user._id,
      status: 'completed'
    }).populate('answers.questionId', 'subject difficulty questionText expectedAnswerPoints');

    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Completed session not found'
      });
    }

    // Structure detailed feedback
    const detailedFeedback = {
      sessionId: session._id,
      overallScore: session.overallScore,
      subjects: session.subjects,
      scoresBySubject: session.scoresBySubject,
      scoresByDifficulty: session.scoresByDifficulty,
      duration: session.duration,
      completedAt: session.completedAt,
      finalFeedback: session.finalFeedback,
      questionFeedback: session.answers.map((ans, index) => ({
        questionNumber: index + 1,
        subject: ans.questionId?.subject,
        difficulty: ans.questionId?.difficulty,
        questionText: ans.questionText,
        answerText: ans.answerText,
        timeTaken: ans.timeTaken,
        score: ans.aiFeedback?.score,
        technicalAccuracy: ans.aiFeedback?.technicalAccuracy,
        communication: ans.aiFeedback?.communication,
        confidence: ans.aiFeedback?.confidence,
        strengths: ans.aiFeedback?.strengths,
        weaknesses: ans.aiFeedback?.weaknesses,
        suggestions: ans.aiFeedback?.suggestions,
        keyPointsCovered: ans.aiFeedback?.keyPointsCovered,
        missedPoints: ans.aiFeedback?.missedPoints,
        overallComment: ans.aiFeedback?.overallComment
      }))
    };

    res.status(200).json({
      success: true,
      data: detailedFeedback
    });
  } catch (error) {
    console.error('Get session feedback error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching session feedback',
      error: error.message
    });
  }
};

/**
 * @desc    Get performance trends
 * @route   GET /api/feedback/trends
 * @access  Private
 */
export const getPerformanceTrends = async (req, res) => {
  try {
    const { days = 30 } = req.query;

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - parseInt(days));

    const sessions = await InterviewSession.find({
      userId: req.user._id,
      status: 'completed',
      completedAt: { $gte: cutoffDate }
    })
    .sort({ completedAt: 1 })
    .select('overallScore scoresBySubject completedAt');

    // Calculate trends
    const scoresTrend = sessions.map(s => ({
      date: s.completedAt,
      score: s.overallScore
    }));

    // Subject-wise trends
    const subjectTrends = {};
    sessions.forEach(session => {
      session.scoresBySubject.forEach(({ subject, score }) => {
        if (!subjectTrends[subject]) {
          subjectTrends[subject] = [];
        }
        subjectTrends[subject].push({
          date: session.completedAt,
          score
        });
      });
    });

    res.status(200).json({
      success: true,
      data: {
        overallTrend: scoresTrend,
        subjectTrends,
        totalSessions: sessions.length
      }
    });
  } catch (error) {
    console.error('Get performance trends error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching performance trends',
      error: error.message
    });
  }
};
