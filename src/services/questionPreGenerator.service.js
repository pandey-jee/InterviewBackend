import questionGeneratorService from './questionGenerator.service.js';
import User from '../models/User.model.js';

/**
 * Service for pre-generating questions during user cooldown
 * Questions are generated in background and stored in user profile
 */
class QuestionPreGeneratorService {
  /**
   * Pre-generate questions for a user's next interview
   * Called after an interview ends during cooldown period
   */
  async preGenerateQuestionsForUser(userId, subjects, totalQuestions = 15) {
    try {
      console.log(`\n🔮 Pre-generating ${totalQuestions} questions for user ${userId}`);
      console.log(`📚 Subjects: ${subjects.join(', ')}`);

      // Generate fresh questions using AI
      const questions = await questionGeneratorService.generateFreshQuestionsForInterview(
        subjects,
        totalQuestions
      );

      if (questions.length < totalQuestions) {
        console.warn(`⚠️  Only generated ${questions.length}/${totalQuestions} questions`);
      }

      // Update user with pre-generated questions
      await User.findByIdAndUpdate(userId, {
        'preGeneratedQuestions.questions': questions.map(q => q._id),
        'preGeneratedQuestions.generatedAt': new Date(),
        'preGeneratedQuestions.forSubjects': subjects,
        'preGeneratedQuestions.isReady': true
      });

      console.log(`✅ Pre-generated ${questions.length} questions stored for user`);
      console.log(`⏰ These questions will be used in the next interview\n`);

      return questions;
    } catch (error) {
      console.error('❌ Error pre-generating questions:', error.message);
      throw error;
    }
  }

  /**
   * Get pre-generated questions for immediate interview start
   */
  async getPreGeneratedQuestions(userId) {
    try {
      const user = await User.findById(userId).populate('preGeneratedQuestions.questions');

      if (!user) {
        throw new Error('User not found');
      }

      if (!user.hasPreGeneratedQuestions()) {
        return null;
      }

      const questions = user.preGeneratedQuestions.questions;
      console.log(`✨ Using ${questions.length} pre-generated questions (ready instantly!)`);

      // Clear the pre-generated questions after use
      user.clearPreGeneratedQuestions();
      await user.save();

      return questions;
    } catch (error) {
      console.error('Error fetching pre-generated questions:', error.message);
      return null;
    }
  }

  /**
   * Schedule background question generation after interview
   * This runs during the cooldown period
   */
  scheduleQuestionGeneration(userId, subjects, delayMinutes = 1) {
    console.log(`⏲️  Scheduling question generation in ${delayMinutes} minute(s)...`);
    
    setTimeout(async () => {
      try {
        await this.preGenerateQuestionsForUser(userId, subjects);
      } catch (error) {
        console.error('Background generation error:', error.message);
      }
    }, delayMinutes * 60 * 1000);
  }

  /**
   * Check if user needs fresh questions generated
   * Called periodically or on-demand
   */
  async ensureQuestionsReady(userId, subjects) {
    try {
      const user = await User.findById(userId);

      if (!user) {
        throw new Error('User not found');
      }

      // If questions already ready, no action needed
      if (user.hasPreGeneratedQuestions()) {
        console.log('✅ Questions already pre-generated and ready');
        return true;
      }

      // Check if cooldown has passed
      const cooldownCheck = user.canStartInterview();
      
      if (cooldownCheck.canStart) {
        // User can interview, but no questions ready - generate immediately
        console.log('⚡ Generating questions immediately (no cooldown)');
        await this.preGenerateQuestionsForUser(user._id, subjects);
        return true;
      } else {
        // Still in cooldown - schedule generation
        console.log(`⏳ User in cooldown (${cooldownCheck.waitTime} min remaining)`);
        this.scheduleQuestionGeneration(user._id, subjects, cooldownCheck.waitTime);
        return false;
      }
    } catch (error) {
      console.error('Error ensuring questions ready:', error.message);
      return false;
    }
  }
}

export default new QuestionPreGeneratorService();
