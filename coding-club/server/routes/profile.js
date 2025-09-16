const express = require('express');
const axios = require('axios');
const User = require('../models/User');
const auth = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/profile
// @desc    Get user profile with LeetCode stats
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .select('-password')
      .populate('quizzesAttempted.quizId', 'question difficulty category points');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Calculate quiz statistics
    const quizStats = {
      totalAttempted: user.quizzesAttempted.length,
      totalScore: user.score,
      averageScore: user.quizzesAttempted.length > 0 
        ? (user.score / user.quizzesAttempted.length).toFixed(1) 
        : 0,
      recentQuizzes: user.quizzesAttempted
        .sort((a, b) => new Date(b.attemptedAt) - new Date(a.attemptedAt))
        .slice(0, 5)
    };

    // Get LeetCode stats if leetcodeId is provided
    let leetcodeStats = null;
    if (user.leetcodeId) {
      try {
        const response = await axios.get(`https://leetcode-stats-api.herokuapp.com/${user.leetcodeId}`, {
          timeout: 5000
        });
        leetcodeStats = response.data;
      } catch (error) {
        console.error('LeetCode API error:', error.message);
        leetcodeStats = { error: 'Unable to fetch LeetCode stats' };
      }
    }

    res.json({
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        leetcodeId: user.leetcodeId,
        score: user.score,
        joinedAt: user.joinedAt
      },
      quizStats,
      leetcodeStats
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ message: 'Server error while fetching profile' });
  }
});

// @route   PUT /api/profile/leetcode
// @desc    Update LeetCode ID
// @access  Private
router.put('/leetcode', auth, async (req, res) => {
  try {
    const { leetcodeId } = req.body;

    // Validate LeetCode ID by making API call
    if (leetcodeId) {
      try {
        await axios.get(`https://leetcode-stats-api.herokuapp.com/${leetcodeId}`, {
          timeout: 5000
        });
      } catch (error) {
        return res.status(400).json({ 
          message: 'Invalid LeetCode username or API unavailable' 
        });
      }
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { leetcodeId: leetcodeId || '' },
      { new: true, runValidators: true }
    ).select('-password');

    res.json({
      message: 'LeetCode ID updated successfully',
      user
    });
  } catch (error) {
    console.error('Update LeetCode ID error:', error);
    res.status(500).json({ message: 'Server error while updating LeetCode ID' });
  }
});

// @route   GET /api/profile/leetcode/:username
// @desc    Get LeetCode stats for any username
// @access  Public
router.get('/leetcode/:username', async (req, res) => {
  try {
    const { username } = req.params;
    
    const response = await axios.get(`https://leetcode-stats-api.herokuapp.com/${username}`, {
      timeout: 5000
    });

    res.json({
      leetcodeStats: response.data,
      message: 'LeetCode stats retrieved successfully'
    });
  } catch (error) {
    console.error('Get LeetCode stats error:', error);
    if (error.response?.status === 404) {
      res.status(404).json({ message: 'LeetCode user not found' });
    } else {
      res.status(500).json({ message: 'Error fetching LeetCode stats' });
    }
  }
});

// @route   GET /api/profile/activity
// @desc    Get user's recent activity
// @access  Private
router.get('/activity', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .populate('quizzesAttempted.quizId', 'question difficulty category points')
      .select('quizzesAttempted');

    // Get recent quiz attempts (last 10)
    const recentQuizzes = user.quizzesAttempted
      .sort((a, b) => new Date(b.attemptedAt) - new Date(a.attemptedAt))
      .slice(0, 10)
      .map(attempt => ({
        type: 'quiz',
        date: attempt.attemptedAt,
        quiz: attempt.quizId,
        score: attempt.score,
        answers: attempt.answers
      }));

    // Calculate streaks and achievements
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    let currentStreak = 0;
    let checkDate = new Date(today);
    
    while (true) {
      const dayAttempts = user.quizzesAttempted.filter(attempt => {
        const attemptDate = new Date(attempt.attemptedAt);
        attemptDate.setHours(0, 0, 0, 0);
        return attemptDate.getTime() === checkDate.getTime();
      });
      
      if (dayAttempts.length > 0) {
        currentStreak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        break;
      }
    }

    const achievements = [];
    if (user.quizzesAttempted.length >= 10) achievements.push('Quiz Master');
    if (user.score >= 100) achievements.push('Century Scorer');
    if (currentStreak >= 7) achievements.push('Week Warrior');
    if (currentStreak >= 30) achievements.push('Monthly Champion');

    res.json({
      recentActivity: recentQuizzes,
      stats: {
        currentStreak,
        totalQuizzes: user.quizzesAttempted.length,
        totalScore: user.score,
        achievements
      }
    });
  } catch (error) {
    console.error('Get activity error:', error);
    res.status(500).json({ message: 'Server error while fetching activity' });
  }
});

module.exports = router;
