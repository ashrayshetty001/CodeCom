const mongoose = require('mongoose');

const quizSchema = new mongoose.Schema({
  question: {
    type: String,
    required: true,
    trim: true
  },
  options: [{
    type: String,
    required: true,
    trim: true
  }],
  correctAnswer: {
    type: Number,
    required: true,
    min: 0,
    max: 3
  },
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard'],
    default: 'medium'
  },
  category: {
    type: String,
    enum: ['javascript', 'python', 'java', 'cpp', 'algorithms', 'data-structures', 'web-development', 'general'],
    default: 'general'
  },
  points: {
    type: Number,
    default: 10
  },
  explanation: {
    type: String,
    trim: true,
    default: ''
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  dateAssigned: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
});

// Index for efficient daily quiz queries
quizSchema.index({ dateAssigned: 1, isActive: 1 });
quizSchema.index({ category: 1, difficulty: 1 });

module.exports = mongoose.model('Quiz', quizSchema);
