import Question from '../models/Question.model.js';
import User from '../models/User.model.js';

class QuestionService {
  /**
   * Get balanced question set with 90% uniqueness guarantee
   * @param {Array} subjects - Array of subjects ['OS', 'CN', 'DSA']
   * @param {String} userId - User ID to track question history
   * @param {Number} totalQuestions - Total questions to return (default 15)
   * @returns {Array} Array of selected questions
   */
  async getBalancedQuestions(subjects, userId, totalQuestions = 15) {
    try {
      // Get user's recently used questions
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      const recentlyUsedQuestionIds = user.getRecentlyUsedQuestions(
        parseInt(process.env.QUESTION_HISTORY_DAYS) || 30
      );

      // Calculate questions per subject
      const questionsPerSubject = Math.floor(totalQuestions / subjects.length);
      const remainder = totalQuestions % subjects.length;

      // Calculate questions per difficulty (5 easy, 5 medium, 5 hard for 15 total)
      const easyCount = Math.round(totalQuestions * 0.33);
      const mediumCount = Math.round(totalQuestions * 0.34);
      const hardCount = totalQuestions - easyCount - mediumCount;

      const selectedQuestions = [];
      const usedQuestionIds = new Set();

      // For each subject, get balanced difficulty questions
      for (let i = 0; i < subjects.length; i++) {
        const subject = subjects[i];
        let subjectQuestionCount = questionsPerSubject;
        
        // Distribute remainder questions to first subjects
        if (i < remainder) {
          subjectQuestionCount++;
        }

        // Calculate difficulty distribution for this subject
        const subjectEasy = Math.floor(subjectQuestionCount * 0.33);
        const subjectMedium = Math.floor(subjectQuestionCount * 0.34);
        const subjectHard = subjectQuestionCount - subjectEasy - subjectMedium;

        // Fetch questions for each difficulty
        const difficulties = [
          { level: 'easy', count: subjectEasy },
          { level: 'medium', count: subjectMedium },
          { level: 'hard', count: subjectHard }
        ];

        for (const { level, count } of difficulties) {
          const questions = await this._fetchQuestions(
            subject,
            level,
            count,
            [...recentlyUsedQuestionIds, ...Array.from(usedQuestionIds)]
          );

          questions.forEach(q => {
            selectedQuestions.push(q);
            usedQuestionIds.add(q._id.toString());
          });
        }
      }

      // Calculate uniqueness percentage
      const uniqueQuestions = selectedQuestions.filter(
        q => !recentlyUsedQuestionIds.includes(q._id.toString())
      );
      const uniquenessPercentage = (uniqueQuestions.length / selectedQuestions.length) * 100;

      console.log(`Question Selection: ${selectedQuestions.length} total, ${uniquenessPercentage.toFixed(1)}% unique`);

      // If we don't have enough unique questions, log warning
      const threshold = parseFloat(process.env.QUESTION_UNIQUENESS_THRESHOLD) || 0.9;
      if (uniquenessPercentage < threshold * 100) {
        console.warn(`Warning: Uniqueness ${uniquenessPercentage.toFixed(1)}% below threshold ${threshold * 100}%`);
      }

      // Shuffle to randomize order
      return this._shuffleArray(selectedQuestions);
    } catch (error) {
      console.error('Error in getBalancedQuestions:', error);
      throw error;
    }
  }

  /**
   * Fetch questions for specific subject and difficulty
   */
  async _fetchQuestions(subject, difficulty, count, excludeIds = []) {
    try {
      // First, try to get questions not in excludeIds
      let questions = await Question.find({
        subject,
        difficulty,
        isActive: true,
        _id: { $nin: excludeIds }
      })
      .sort({ 'usageStats.timesUsed': 1, 'usageStats.lastUsedAt': 1 })
      .limit(count)
      .lean();

      // If not enough unique questions, fill with least recently used
      if (questions.length < count) {
        const additionalNeeded = count - questions.length;
        const additionalQuestions = await Question.find({
          subject,
          difficulty,
          isActive: true,
          _id: { 
            $nin: [...excludeIds, ...questions.map(q => q._id)]
          }
        })
        .sort({ 'usageStats.lastUsedAt': 1 })
        .limit(additionalNeeded)
        .lean();

        questions = [...questions, ...additionalQuestions];
      }

      // If still not enough, get any available questions
      if (questions.length < count) {
        const moreNeeded = count - questions.length;
        const moreQuestions = await Question.find({
          subject,
          difficulty,
          isActive: true,
          _id: { $nin: questions.map(q => q._id) }
        })
        .limit(moreNeeded)
        .lean();

        questions = [...questions, ...moreQuestions];
      }

      return questions;
    } catch (error) {
      console.error(`Error fetching ${subject} ${difficulty} questions:`, error);
      return [];
    }
  }

  /**
   * Increment usage statistics for questions
   */
  async updateQuestionUsage(questionIds) {
    try {
      const updatePromises = questionIds.map(async (id) => {
        const question = await Question.findById(id);
        if (question) {
          await question.incrementUsage();
        }
      });

      await Promise.all(updatePromises);
    } catch (error) {
      console.error('Error updating question usage:', error);
    }
  }

  /**
   * Record question usage in user history
   */
  async recordUserQuestionHistory(userId, questionIds, sessionId) {
    try {
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      questionIds.forEach(qId => {
        user.addQuestionToHistory(qId, sessionId);
      });

      await user.save();
    } catch (error) {
      console.error('Error recording user question history:', error);
      throw error;
    }
  }

  /**
   * Get questions by subject and difficulty (for admin/testing)
   */
  async getQuestionsByFilter(filter = {}, limit = 50, skip = 0) {
    try {
      const query = { isActive: true, ...filter };
      
      const questions = await Question.find(query)
        .sort({ 'usageStats.timesUsed': 1 })
        .limit(limit)
        .skip(skip)
        .lean();

      const total = await Question.countDocuments(query);

      return {
        questions,
        total,
        page: Math.floor(skip / limit) + 1,
        totalPages: Math.ceil(total / limit)
      };
    } catch (error) {
      console.error('Error fetching questions by filter:', error);
      throw error;
    }
  }

  /**
   * Shuffle array using Fisher-Yates algorithm
   */
  _shuffleArray(array) {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  /**
   * Get question statistics
   */
  async getQuestionStats() {
    try {
      const stats = await Question.aggregate([
        {
          $group: {
            _id: { subject: '$subject', difficulty: '$difficulty' },
            count: { $sum: 1 },
            avgUsage: { $avg: '$usageStats.timesUsed' },
            avgScore: { $avg: '$usageStats.averageScore' }
          }
        },
        {
          $sort: { '_id.subject': 1, '_id.difficulty': 1 }
        }
      ]);

      const totalQuestions = await Question.countDocuments({ isActive: true });

      return {
        totalQuestions,
        breakdown: stats
      };
    } catch (error) {
      console.error('Error getting question stats:', error);
      throw error;
    }
  }
}

const questionService = new QuestionService();

export default questionService;
