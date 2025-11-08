import mongoose from 'mongoose';

const answerSchema = new mongoose.Schema({
  questionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Question',
    required: true
  },
  questionText: {
    type: String,
    required: true
  },
  answerText: {
    type: String,
    required: true
  },
  audioUrl: String,
  videoUrl: String,
  transcription: String,
  aiFeedback: {
    score: {
      type: Number,
      min: 0,
      max: 100
    },
    strengths: [String],
    weaknesses: [String],
    suggestions: [String],
    keyPointsCovered: [String],
    missedPoints: [String],
    overallComment: String,
    technicalAccuracy: Number, // 0-100
    communication: Number, // 0-100
    confidence: Number // 0-100
  },
  timeTaken: {
    type: Number, // seconds
    required: true
  },
  attemptNumber: {
    type: Number,
    default: 1
  },
  answeredAt: {
    type: Date,
    default: Date.now
  }
});

const interviewSessionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  interviewType: {
    type: String,
    enum: ['single-subject', 'mixed-subjects', 'full-technical', 'system-design', 'hr-behavioral'],
    required: true
  },
  subjects: [{
    type: String,
    enum: ['OS', 'CN', 'OOPS', 'DBMS', 'SQL', 'DSA'],
    required: true
  }],
  totalQuestions: {
    type: Number,
    default: 15
  },
  completedQuestions: {
    type: Number,
    default: 0
  },
  answers: [answerSchema],
  status: {
    type: String,
    enum: ['pending', 'in-progress', 'completed', 'abandoned'],
    default: 'pending',
    index: true
  },
  overallScore: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  scoresBySubject: [{
    subject: String,
    score: Number,
    questionsAnswered: Number
  }],
  scoresByDifficulty: {
    easy: { type: Number, default: 0 },
    medium: { type: Number, default: 0 },
    hard: { type: Number, default: 0 }
  },
  duration: {
    type: Number, // total duration in seconds
    default: 0
  },
  startedAt: {
    type: Date,
    default: null
  },
  completedAt: {
    type: Date,
    default: null
  },
  metadata: {
    aiProvider: String,
    browserInfo: String,
    deviceType: String,
    interviewMode: {
      type: String,
      enum: ['text', 'audio', 'video'],
      default: 'text'
    }
  },
  finalFeedback: {
    overallStrengths: [String],
    overallWeaknesses: [String],
    recommendedTopics: [String],
    nextSteps: [String],
    performanceComparison: String
  }
}, {
  timestamps: true
});

// Indexes for efficient queries
interviewSessionSchema.index({ userId: 1, status: 1 });
interviewSessionSchema.index({ userId: 1, createdAt: -1 });
interviewSessionSchema.index({ status: 1, createdAt: -1 });

// Virtual for progress percentage
interviewSessionSchema.virtual('progressPercentage').get(function() {
  return (this.completedQuestions / this.totalQuestions) * 100;
});

// Method to add an answer
interviewSessionSchema.methods.addAnswer = async function(answerData) {
  this.answers.push(answerData);
  this.completedQuestions = this.answers.length;
  
  if (this.status === 'pending') {
    this.status = 'in-progress';
    this.startedAt = new Date();
  }
  
  // Check if interview is complete
  if (this.completedQuestions >= this.totalQuestions) {
    this.status = 'completed';
    this.completedAt = new Date();
    this.duration = Math.floor((this.completedAt - this.startedAt) / 1000);
  }
  
  return this.save();
};

// Method to calculate overall score
interviewSessionSchema.methods.calculateScores = function() {
  if (this.answers.length === 0) {
    return;
  }
  
  // Overall score
  const totalScore = this.answers.reduce((sum, ans) => sum + (ans.aiFeedback?.score || 0), 0);
  this.overallScore = Math.round(totalScore / this.answers.length);
  
  // Scores by subject
  const subjectScores = {};
  this.answers.forEach(ans => {
    // We'll need to populate question to get subject - handle in controller
    const subject = ans.questionId.subject || 'Unknown';
    if (!subjectScores[subject]) {
      subjectScores[subject] = { total: 0, count: 0 };
    }
    subjectScores[subject].total += (ans.aiFeedback?.score || 0);
    subjectScores[subject].count += 1;
  });
  
  this.scoresBySubject = Object.entries(subjectScores).map(([subject, data]) => ({
    subject,
    score: Math.round(data.total / data.count),
    questionsAnswered: data.count
  }));
};

// Static method to get user statistics
interviewSessionSchema.statics.getUserStats = async function(userId) {
  const sessions = await this.find({ userId, status: 'completed' });
  
  if (sessions.length === 0) {
    return {
      totalInterviews: 0,
      averageScore: 0,
      totalPracticeTime: 0,
      completionRate: 0
    };
  }
  
  const totalScore = sessions.reduce((sum, s) => sum + s.overallScore, 0);
  const totalTime = sessions.reduce((sum, s) => sum + s.duration, 0);
  
  const allSessions = await this.countDocuments({ userId });
  const completedSessions = sessions.length;
  
  return {
    totalInterviews: completedSessions,
    averageScore: Math.round(totalScore / completedSessions),
    totalPracticeTime: Math.floor(totalTime / 60), // minutes
    completionRate: Math.round((completedSessions / allSessions) * 100)
  };
};

const InterviewSession = mongoose.model('InterviewSession', interviewSessionSchema);

export default InterviewSession;
