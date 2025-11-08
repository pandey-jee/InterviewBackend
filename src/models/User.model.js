import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema({
  fullName: {
    type: String,
    required: [true, 'Full name is required'],
    trim: true,
    minlength: [2, 'Name must be at least 2 characters'],
    maxlength: [100, 'Name cannot exceed 100 characters']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email']
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [6, 'Password must be at least 6 characters'],
    select: false // Don't include password in queries by default
  },
  profileImage: {
    type: String,
    default: null
  },
  preferences: {
    preferredSubjects: [{
      type: String,
      enum: ['OS', 'CN', 'OOPS', 'DBMS', 'SQL', 'DSA']
    }],
    difficultyLevel: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced'],
      default: 'intermediate'
    },
    notificationsEnabled: {
      type: Boolean,
      default: true
    }
  },
  stats: {
    totalInterviews: {
      type: Number,
      default: 0
    },
    averageScore: {
      type: Number,
      default: 0
    },
    totalPracticeTime: {
      type: Number,
      default: 0 // in minutes
    },
    skillsMastered: [{
      subject: String,
      masteryLevel: Number // 0-100
    }]
  },
  questionHistory: [{
    questionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Question'
    },
    usedAt: {
      type: Date,
      default: Date.now
    },
    sessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'InterviewSession'
    }
  }],
  // Interview cooldown and pre-generated questions
  interviewCooldown: {
    nextAvailableAt: {
      type: Date,
      default: null // null = can interview now
    },
    cooldownMinutes: {
      type: Number,
      default: 30 // 30 minutes cooldown between interviews
    },
    lastInterviewEndedAt: {
      type: Date,
      default: null
    }
  },
  preGeneratedQuestions: {
    questions: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Question'
    }],
    generatedAt: {
      type: Date,
      default: null
    },
    forSubjects: [{
      type: String,
      enum: ['OS', 'CN', 'OOPS', 'DBMS', 'SQL', 'DSA']
    }],
    isReady: {
      type: Boolean,
      default: false
    }
  },
  isActive: {
    type: Boolean,
    default: true
  },
  lastLogin: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Index for faster queries
userSchema.index({ email: 1 });
userSchema.index({ 'questionHistory.usedAt': 1 });

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) {
    return next();
  }
  
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Method to compare password
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Method to get questions used recently
userSchema.methods.getRecentlyUsedQuestions = function(days = 30) {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - days);
  
  return this.questionHistory
    .filter(item => item.usedAt >= cutoffDate)
    .map(item => item.questionId);
};

// Method to add question to history
userSchema.methods.addQuestionToHistory = function(questionId, sessionId) {
  this.questionHistory.push({
    questionId,
    sessionId,
    usedAt: new Date()
  });
  
  // Keep only last 500 questions to prevent document from growing too large
  if (this.questionHistory.length > 500) {
    this.questionHistory = this.questionHistory.slice(-500);
  }
};

// Check if user can start a new interview
userSchema.methods.canStartInterview = function() {
  if (!this.interviewCooldown.nextAvailableAt) {
    return { canStart: true, waitTime: 0 };
  }
  
  const now = new Date();
  const nextAvailable = new Date(this.interviewCooldown.nextAvailableAt);
  
  if (now >= nextAvailable) {
    return { canStart: true, waitTime: 0 };
  }
  
  const waitTimeMs = nextAvailable - now;
  const waitTimeMinutes = Math.ceil(waitTimeMs / (1000 * 60));
  
  return { 
    canStart: false, 
    waitTime: waitTimeMinutes,
    nextAvailableAt: nextAvailable
  };
};

// Set cooldown after interview ends
userSchema.methods.setCooldown = function() {
  const now = new Date();
  const cooldownMs = this.interviewCooldown.cooldownMinutes * 60 * 1000;
  
  this.interviewCooldown.lastInterviewEndedAt = now;
  this.interviewCooldown.nextAvailableAt = new Date(now.getTime() + cooldownMs);
};

// Check if pre-generated questions are ready
userSchema.methods.hasPreGeneratedQuestions = function() {
  return this.preGeneratedQuestions.isReady && 
         this.preGeneratedQuestions.questions.length >= 15;
};

// Clear used pre-generated questions
userSchema.methods.clearPreGeneratedQuestions = function() {
  this.preGeneratedQuestions.questions = [];
  this.preGeneratedQuestions.isReady = false;
  this.preGeneratedQuestions.generatedAt = null;
  this.preGeneratedQuestions.forSubjects = [];
};

const User = mongoose.model('User', userSchema);

export default User;
