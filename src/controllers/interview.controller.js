import InterviewSession from '../models/InterviewSession.model.js';
import Question from '../models/Question.model.js';
import questionService from '../services/question.service.js';
import questionGeneratorService from '../services/questionGenerator.service.js';
import freeQuestionService from '../services/freeQuestionService.js';
import questionPreGeneratorService from '../services/questionPreGenerator.service.js';
import aiService from '../services/ai.service.js';
import User from '../models/User.model.js';

/**
 * @desc    Create new interview session
 * @route   POST /api/interviews/start
 * @access  Private
 */
export const startInterview = async (req, res) => {
  try {
    const { subjects, interviewType, totalQuestions = 15 } = req.body;

    // Validation
    if (!subjects || !Array.isArray(subjects) || subjects.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide at least one subject'
      });
    }

    const validSubjects = ['OS', 'CN', 'OOPS', 'DBMS', 'SQL', 'DSA'];
    const invalidSubjects = subjects.filter(s => !validSubjects.includes(s));
    
    if (invalidSubjects.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Invalid subjects: ${invalidSubjects.join(', ')}`
      });
    }

    // Check cooldown status
    const user = await User.findById(req.user._id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Initialize cooldown fields if they don't exist (for existing users)
    if (!user.interviewCooldown) {
      user.interviewCooldown = {
        nextAvailableAt: null,
        cooldownMinutes: 30,
        lastInterviewEndedAt: null
      };
      await user.save();
    }

    // Initialize pre-generated questions field if it doesn't exist
    if (!user.preGeneratedQuestions) {
      user.preGeneratedQuestions = {
        questions: [],
        generatedAt: null,
        forSubjects: [],
        isReady: false
      };
      await user.save();
    }
    
    const cooldownCheck = user.canStartInterview();
    
    if (!cooldownCheck.canStart) {
      return res.status(429).json({
        success: false,
        message: `Please wait ${cooldownCheck.waitTime} minutes before starting another interview`,
        data: {
          waitTime: cooldownCheck.waitTime,
          nextAvailableAt: cooldownCheck.nextAvailableAt
        }
      });
    }

    let questions;
    const questionMode = process.env.QUESTION_MODE || 'free';

    if (questionMode === 'free') {
      // FREE MODE: Use static question bank (no AI API costs)
      console.log(`💰 FREE MODE: Getting questions from static bank for subjects: ${subjects.join(', ')}`);
      questions = await freeQuestionService.getFreeQuestionsForInterview(
        subjects,
        totalQuestions,
        req.user._id
      );

      if (questions.length < totalQuestions) {
        return res.status(400).json({
          success: false,
          message: `Not enough questions in the bank. Found ${questions.length}/${totalQuestions}. Please run: npm run expand-questions`
        });
      }
    } else {
      // AI MODE with PRE-GENERATION: Try to use pre-generated questions first
      console.log(`🤖 AI MODE: Checking for pre-generated questions...`);
      
      // Try to get pre-generated questions (instant!)
      const preGenerated = await questionPreGeneratorService.getPreGeneratedQuestions(req.user._id);
      
      if (preGenerated && preGenerated.length >= totalQuestions) {
        // ✨ INSTANT START - Questions were pre-generated during cooldown!
        questions = preGenerated.slice(0, totalQuestions);
        console.log(`⚡ INSTANT START: Using ${questions.length} pre-generated questions!`);
      } else {
        // Fallback: Generate fresh questions now (slower, but first time only)
        console.log(`🔄 Generating fresh questions (first interview or pre-gen failed)...`);
        questions = await questionGeneratorService.generateFreshQuestionsForInterview(
          subjects,
          totalQuestions
        );

        if (questions.length < totalQuestions) {
          return res.status(500).json({
            success: false,
            message: `AI generation failed. Generated ${questions.length}/${totalQuestions} questions. Please try again.`
          });
        }
      }
    }

    // Create interview session
    const session = await InterviewSession.create({
      userId: req.user._id,
      interviewType: interviewType || (subjects.length > 1 ? 'mixed-subjects' : 'single-subject'),
      subjects,
      totalQuestions,
      status: 'pending',
      metadata: {
        aiProvider: process.env.AI_PROVIDER,
        interviewMode: req.body.interviewMode || 'text'
      }
    });

    // Update question usage statistics
    const questionIds = questions.map(q => q._id);
    await questionService.updateQuestionUsage(questionIds);
    await questionService.recordUserQuestionHistory(req.user._id, questionIds, session._id);

    res.status(201).json({
      success: true,
      message: 'Interview session started',
      data: {
        sessionId: session._id,
        subjects: session.subjects,
        totalQuestions: session.totalQuestions,
        questions: questions.map(q => ({
          id: q._id,
          subject: q.subject,
          difficulty: q.difficulty,
          questionText: q.questionText,
          questionType: q.questionType,
          hints: q.hints,
          estimatedTime: q.metadata?.estimatedTimeMinutes || 3
        }))
      }
    });
  } catch (error) {
    console.error('❌ Start interview error:', error);
    console.error('Error stack:', error.stack);
    console.error('User ID:', req.user?._id);
    console.error('Request body:', req.body);
    
    res.status(500).json({
      success: false,
      message: 'Error starting interview',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

/**
 * @desc    Submit answer to a question
 * @route   POST /api/interviews/:sessionId/answer
 * @access  Private
 */
export const submitAnswer = async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { questionId, answerText, timeTaken, audioUrl, videoUrl } = req.body;

    // Validation
    if (!questionId || !answerText) {
      return res.status(400).json({
        success: false,
        message: 'Question ID and answer text are required'
      });
    }

    // Find session
    const session = await InterviewSession.findOne({
      _id: sessionId,
      userId: req.user._id
    });

    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Interview session not found'
      });
    }

    if (session.status === 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Interview session already completed'
      });
    }

    // Get question details
    const question = await Question.findById(questionId);
    if (!question) {
      return res.status(404).json({
        success: false,
        message: 'Question not found'
      });
    }

    // Evaluate answer using AI
    const evaluation = await aiService.evaluateAnswer(
      question.questionText,
      answerText,
      question.subject,
      question.difficulty
    );

    // Add answer to session
    await session.addAnswer({
      questionId: question._id,
      questionText: question.questionText,
      answerText,
      audioUrl,
      videoUrl,
      aiFeedback: evaluation,
      timeTaken: timeTaken || 0,
      attemptNumber: 1
    });

    // Update question score statistics
    await question.updateScoreStats(evaluation.score);

    // Check if interview is complete
    const isComplete = session.status === 'completed';
    let finalFeedback = null;

    if (isComplete) {
      // Calculate final scores
      session.calculateScores();
      
      // Generate final AI feedback
      finalFeedback = await aiService.generateFinalFeedback(session);
      session.finalFeedback = finalFeedback;
      await session.save();

      // Update user stats
      const userStats = await InterviewSession.getUserStats(req.user._id);
      const user = await User.findById(req.user._id);
      user.stats = {
        totalInterviews: userStats.totalInterviews,
        averageScore: userStats.averageScore,
        totalPracticeTime: userStats.totalPracticeTime
      };
      
      // Set cooldown for next interview
      user.setCooldown();
      await user.save();

      console.log(`⏰ Cooldown set: Next interview available in ${user.interviewCooldown.cooldownMinutes} minutes`);

      // 🔮 PRE-GENERATE questions for next interview in background
      if (process.env.QUESTION_MODE === 'ai') {
        console.log(`🎯 Scheduling question pre-generation for next interview...`);
        
        // Schedule generation 1 minute from now (gives backend time to breathe)
        questionPreGeneratorService.scheduleQuestionGeneration(
          user._id,
          session.subjects, // Use same subjects for convenience
          1 // Start generating in 1 minute
        );
      }
    }

    res.status(200).json({
      success: true,
      message: isComplete ? 'Interview completed!' : 'Answer submitted successfully',
      data: {
        evaluation,
        progress: {
          completed: session.completedQuestions,
          total: session.totalQuestions,
          percentage: Math.round((session.completedQuestions / session.totalQuestions) * 100)
        },
        isComplete,
        ...(isComplete && { 
          finalScore: session.overallScore,
          finalFeedback 
        })
      }
    });
  } catch (error) {
    console.error('Submit answer error:', error);
    res.status(500).json({
      success: false,
      message: 'Error submitting answer',
      error: error.message
    });
  }
};

/**
 * @desc    Get interview session details
 * @route   GET /api/interviews/:sessionId
 * @access  Private
 */
export const getSession = async (req, res) => {
  try {
    const { sessionId } = req.params;

    const session = await InterviewSession.findOne({
      _id: sessionId,
      userId: req.user._id
    }).populate('answers.questionId', 'subject difficulty questionText');

    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Interview session not found'
      });
    }

    res.status(200).json({
      success: true,
      data: { session }
    });
  } catch (error) {
    console.error('Get session error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching session',
      error: error.message
    });
  }
};

/**
 * @desc    Get user's interview history
 * @route   GET /api/interviews/history
 * @access  Private
 */
export const getHistory = async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;

    const query = { userId: req.user._id };
    if (status) {
      query.status = status;
    }

    const sessions = await InterviewSession.find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit))
      .select('-answers.answerText -answers.transcription');

    const total = await InterviewSession.countDocuments(query);

    res.status(200).json({
      success: true,
      data: {
        sessions,
        pagination: {
          total,
          page: parseInt(page),
          pages: Math.ceil(total / parseInt(limit))
        }
      }
    });
  } catch (error) {
    console.error('Get history error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching history',
      error: error.message
    });
  }
};

/**
 * @desc    Check cooldown status
 * @route   GET /api/interviews/cooldown-status
 * @access  Private
 */
export const getCooldownStatus = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    const cooldownCheck = user.canStartInterview();

    res.status(200).json({
      success: true,
      data: {
        canStart: cooldownCheck.canStart,
        waitTime: cooldownCheck.waitTime,
        nextAvailableAt: cooldownCheck.nextAvailableAt,
        cooldownMinutes: user.interviewCooldown.cooldownMinutes,
        lastInterviewEndedAt: user.interviewCooldown.lastInterviewEndedAt,
        hasPreGeneratedQuestions: user.hasPreGeneratedQuestions(),
        preGeneratedQuestionCount: user.preGeneratedQuestions.questions.length
      }
    });
  } catch (error) {
    console.error('Error checking cooldown:', error);
    res.status(500).json({
      success: false,
      message: 'Error checking cooldown status'
    });
  }
};

/**
 * @desc    Abandon interview session
 * @route   PATCH /api/interviews/:sessionId/abandon
 * @access  Private
 */
export const abandonSession = async (req, res) => {
  try {
    const { sessionId } = req.params;

    const session = await InterviewSession.findOneAndUpdate(
      { _id: sessionId, userId: req.user._id, status: { $in: ['pending', 'in-progress'] } },
      { status: 'abandoned' },
      { new: true }
    );

    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Active session not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Session abandoned',
      data: { session }
    });
  } catch (error) {
    console.error('Abandon session error:', error);
    res.status(500).json({
      success: false,
      message: 'Error abandoning session',
      error: error.message
    });
  }
};
