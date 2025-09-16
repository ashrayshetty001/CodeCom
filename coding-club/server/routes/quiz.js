const express = require('express');
const Quiz = require('../models/Quiz');
const User = require('../models/User');
const auth = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/quiz/today
// @desc    Get today's quiz
// @access  Public
router.get('/today', async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    let todayQuiz = await Quiz.findOne({
      dateAssigned: today,
      isActive: true
    });

    // If no quiz assigned for today, assign a random one
    if (!todayQuiz) {
      const unassignedQuizzes = await Quiz.find({
        dateAssigned: null,
        isActive: true
      });

      if (unassignedQuizzes.length > 0) {
        const randomIndex = Math.floor(Math.random() * unassignedQuizzes.length);
        todayQuiz = unassignedQuizzes[randomIndex];
        
        // Assign this quiz to today
        todayQuiz.dateAssigned = today;
        await todayQuiz.save();
      } else {
        return res.status(404).json({ message: 'No quiz available for today' });
      }
    }

    // Return quiz without correct answer
    const { correctAnswer, ...quizData } = todayQuiz.toObject();
    
    res.json({
      quiz: quizData,
      message: 'Today\'s quiz retrieved successfully'
    });
  } catch (error) {
    console.error('Get today quiz error:', error);
    res.status(500).json({ message: 'Server error while fetching today\'s quiz' });
  }
});

// @route   POST /api/quiz/submit
// @desc    Submit quiz answer and update score
// @access  Private
router.post('/submit', auth, async (req, res) => {
  try {
    const { quizId, selectedAnswer } = req.body;
    const userId = req.user._id;

    // Validation
    if (!quizId || selectedAnswer === undefined) {
      return res.status(400).json({ message: 'Quiz ID and selected answer are required' });
    }

    // Find the quiz
    const quiz = await Quiz.findById(quizId);
    if (!quiz) {
      return res.status(404).json({ message: 'Quiz not found' });
    }

    // Check if user already attempted this quiz today
    const user = await User.findById(userId);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const alreadyAttempted = user.quizzesAttempted.some(attempt => 
      attempt.quizId.toString() === quizId && 
      attempt.attemptedAt >= today
    );

    if (alreadyAttempted) {
      return res.status(400).json({ message: 'You have already attempted today\'s quiz' });
    }

    // Check if answer is correct
    const isCorrect = parseInt(selectedAnswer) === quiz.correctAnswer;
    const scoreEarned = isCorrect ? quiz.points : 0;

    // Update user's quiz attempts and score
    user.quizzesAttempted.push({
      quizId: quiz._id,
      attemptedAt: new Date(),
      score: scoreEarned,
      answers: [selectedAnswer.toString()]
    });

    if (isCorrect) {
      user.score += scoreEarned;
    }

    await user.save();

    res.json({
      message: isCorrect ? 'Correct answer! Points earned.' : 'Incorrect answer. Better luck next time!',
      isCorrect,
      correctAnswer: quiz.correctAnswer,
      explanation: quiz.explanation,
      scoreEarned,
      totalScore: user.score
    });
  } catch (error) {
    console.error('Submit quiz error:', error);
    res.status(500).json({ message: 'Server error while submitting quiz' });
  }
});

// @route   GET /api/quiz/history
// @desc    Get user's quiz history
// @access  Private
router.get('/history', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .populate('quizzesAttempted.quizId', 'question difficulty category points')
      .select('quizzesAttempted');

    const history = user.quizzesAttempted
      .sort((a, b) => new Date(b.attemptedAt) - new Date(a.attemptedAt))
      .slice(0, 20); // Last 20 attempts

    res.json({
      history,
      message: 'Quiz history retrieved successfully'
    });
  } catch (error) {
    console.error('Get quiz history error:', error);
    res.status(500).json({ message: 'Server error while fetching quiz history' });
  }
});

// @route   POST /api/quiz/create
// @desc    Create a new quiz (admin functionality)
// @access  Private
router.post('/create', auth, async (req, res) => {
  try {
    const { question, options, correctAnswer, difficulty, category, points, explanation } = req.body;

    // Validation
    if (!question || !options || options.length !== 4 || correctAnswer === undefined) {
      return res.status(400).json({ 
        message: 'Question, 4 options, and correct answer are required' 
      });
    }

    if (correctAnswer < 0 || correctAnswer > 3) {
      return res.status(400).json({ message: 'Correct answer must be between 0 and 3' });
    }

    const quiz = new Quiz({
      question,
      options,
      correctAnswer,
      difficulty: difficulty || 'medium',
      category: category || 'general',
      points: points || 10,
      explanation: explanation || '',
      createdBy: req.user._id
    });

    await quiz.save();

    res.status(201).json({
      message: 'Quiz created successfully',
      quiz
    });
  } catch (error) {
    console.error('Create quiz error:', error);
    res.status(500).json({ message: 'Server error while creating quiz' });
  }
});

// @route   GET /api/quiz/all
// @desc    Get all quizzes (for admin)
// @access  Private
router.get('/all', auth, async (req, res) => {
  try {
    const { page = 1, limit = 10, category, difficulty } = req.query;
    
    const filter = { isActive: true };
    if (category) filter.category = category;
    if (difficulty) filter.difficulty = difficulty;

    const quizzes = await Quiz.find(filter)
      .populate('createdBy', 'username')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Quiz.countDocuments(filter);

    res.json({
      quizzes,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    console.error('Get all quizzes error:', error);
    res.status(500).json({ message: 'Server error while fetching quizzes' });
  }
});

module.exports = router;
