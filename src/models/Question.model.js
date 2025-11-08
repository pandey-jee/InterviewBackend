import mongoose from 'mongoose';

const questionSchema = new mongoose.Schema({
  subject: {
    type: String,
    required: [true, 'Subject is required'],
    enum: ['OS', 'CN', 'OOPS', 'DBMS', 'SQL', 'DSA'],
    index: true
  },
  difficulty: {
    type: String,
    required: [true, 'Difficulty is required'],
    enum: ['easy', 'medium', 'hard'],
    index: true
  },
  questionText: {
    type: String,
    required: [true, 'Question text is required'],
    trim: true,
    minlength: [10, 'Question must be at least 10 characters']
  },
  questionType: {
    type: String,
    enum: ['conceptual', 'practical', 'scenario-based', 'coding'],
    default: 'conceptual'
  },
  tags: [{
    type: String,
    trim: true,
    lowercase: true
  }],
  expectedAnswerPoints: [{
    type: String,
    trim: true
  }],
  hints: [{
    type: String,
    trim: true
  }],
  followUpQuestions: [{
    type: String,
    trim: true
  }],
  usageStats: {
    timesUsed: {
      type: Number,
      default: 0,
      index: true
    },
    lastUsedAt: {
      type: Date,
      default: null,
      index: true
    },
    averageScore: {
      type: Number,
      default: 0
    },
    totalAttempts: {
      type: Number,
      default: 0
    }
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdBy: {
    type: String,
    enum: ['admin', 'ai-generated', 'community'],
    default: 'admin'
  },
  metadata: {
    estimatedTimeMinutes: {
      type: Number,
      default: 3
    },
    topicArea: String,
    prerequisiteKnowledge: [String]
  }
}, {
  timestamps: true
});

// Compound indexes for efficient queries
questionSchema.index({ subject: 1, difficulty: 1, 'usageStats.timesUsed': 1 });
questionSchema.index({ subject: 1, difficulty: 1, 'usageStats.lastUsedAt': 1 });
questionSchema.index({ tags: 1 });
questionSchema.index({ isActive: 1, subject: 1 });

// Method to increment usage
questionSchema.methods.incrementUsage = function() {
  this.usageStats.timesUsed += 1;
  this.usageStats.lastUsedAt = new Date();
  return this.save();
};

// Method to update score statistics
questionSchema.methods.updateScoreStats = function(score) {
  const { averageScore, totalAttempts } = this.usageStats;
  const newTotal = totalAttempts + 1;
  const newAverage = ((averageScore * totalAttempts) + score) / newTotal;
  
  this.usageStats.averageScore = newAverage;
  this.usageStats.totalAttempts = newTotal;
  
  return this.save();
};

// Static method to get questions with balanced selection
questionSchema.statics.getBalancedQuestions = async function(subjects, excludeIds = [], count = 15) {
  const questionsPerSubject = Math.ceil(count / subjects.length);
  const questionsPerDifficulty = Math.ceil(questionsPerSubject / 3);
  
  const allQuestions = [];
  
  for (const subject of subjects) {
    for (const difficulty of ['easy', 'medium', 'hard']) {
      const questions = await this.find({
        subject,
        difficulty,
        isActive: true,
        _id: { $nin: excludeIds }
      })
      .sort({ 'usageStats.timesUsed': 1, 'usageStats.lastUsedAt': 1 })
      .limit(questionsPerDifficulty)
      .lean();
      
      allQuestions.push(...questions);
    }
  }
  
  // Shuffle and return exactly 'count' questions
  const shuffled = allQuestions.sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
};

const Question = mongoose.model('Question', questionSchema);

export default Question;
