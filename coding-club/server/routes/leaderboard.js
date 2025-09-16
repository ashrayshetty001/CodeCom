const express = require('express');
const User = require('../models/User');

const router = express.Router();

// @route   GET /api/leaderboard
// @desc    Get top users by score
// @access  Public
router.get('/', async (req, res) => {
  try {
    const { limit = 50 } = req.query;
    
    const topUsers = await User.find({})
      .select('username score joinedAt quizzesAttempted')
      .sort({ score: -1, joinedAt: 1 }) // Sort by score desc, then by join date asc for ties
      .limit(parseInt(limit));

    // Add rank and additional stats
    const leaderboard = topUsers.map((user, index) => ({
      rank: index + 1,
      username: user.username,
      score: user.score,
      quizzesAttempted: user.quizzesAttempted.length,
      joinedAt: user.joinedAt,
      averageScore: user.quizzesAttempted.length > 0 
        ? (user.score / user.quizzesAttempted.length).toFixed(1)
        : 0
    }));

    res.json({
      leaderboard,
      message: 'Leaderboard retrieved successfully'
    });
  } catch (error) {
    console.error('Get leaderboard error:', error);
    res.status(500).json({ message: 'Server error while fetching leaderboard' });
  }
});

// @route   GET /api/leaderboard/stats
// @desc    Get overall platform statistics
// @access  Public
router.get('/stats', async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalQuizzes = await User.aggregate([
      { $unwind: '$quizzesAttempted' },
      { $count: 'total' }
    ]);
    
    const topScorer = await User.findOne({})
      .select('username score')
      .sort({ score: -1 });

    const averageScore = await User.aggregate([
      { $match: { score: { $gt: 0 } } },
      { $group: { _id: null, avgScore: { $avg: '$score' } } }
    ]);

    res.json({
      stats: {
        totalUsers,
        totalQuizzesAttempted: totalQuizzes[0]?.total || 0,
        topScorer: topScorer ? {
          username: topScorer.username,
          score: topScorer.score
        } : null,
        averageScore: averageScore[0]?.avgScore ? Math.round(averageScore[0].avgScore) : 0
      },
      message: 'Platform statistics retrieved successfully'
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ message: 'Server error while fetching statistics' });
  }
});

// @route   GET /api/leaderboard/user/:userId
// @desc    Get user's rank and nearby users
// @access  Public
router.get('/user/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    
    // Get user's current score
    const user = await User.findById(userId).select('username score');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Count users with higher scores to determine rank
    const higherScoreCount = await User.countDocuments({
      $or: [
        { score: { $gt: user.score } },
        { score: user.score, joinedAt: { $lt: user.joinedAt } }
      ]
    });
    
    const userRank = higherScoreCount + 1;

    // Get nearby users (5 above and 5 below)
    const nearbyUsers = await User.find({})
      .select('username score joinedAt')
      .sort({ score: -1, joinedAt: 1 })
      .skip(Math.max(0, userRank - 6))
      .limit(11);

    const nearbyLeaderboard = nearbyUsers.map((u, index) => ({
      rank: Math.max(1, userRank - 5) + index,
      username: u.username,
      score: u.score,
      isCurrentUser: u._id.toString() === userId
    }));

    res.json({
      userRank,
      userScore: user.score,
      nearbyUsers: nearbyLeaderboard,
      message: 'User leaderboard position retrieved successfully'
    });
  } catch (error) {
    console.error('Get user rank error:', error);
    res.status(500).json({ message: 'Server error while fetching user rank' });
  }
});

module.exports = router;
