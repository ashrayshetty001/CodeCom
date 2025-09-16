const express = require('express');
const Discussion = require('../models/Discussion');
const auth = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/discussion
// @desc    Get all discussions with pagination
// @access  Public
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 10, category, search } = req.query;
    
    const filter = {};
    if (category && category !== 'all') filter.category = category;
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { content: { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search, 'i')] } }
      ];
    }

    const discussions = await Discussion.find(filter)
      .populate('author', 'username')
      .sort({ isPinned: -1, createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .select('-comments');

    const total = await Discussion.countDocuments(filter);

    res.json({
      discussions,
      totalPages: Math.ceil(total / limit),
      currentPage: parseInt(page),
      total
    });
  } catch (error) {
    console.error('Get discussions error:', error);
    res.status(500).json({ message: 'Server error while fetching discussions' });
  }
});

// @route   GET /api/discussion/:id
// @desc    Get single discussion with comments
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const discussion = await Discussion.findById(req.params.id)
      .populate('author', 'username')
      .populate('comments.author', 'username')
      .populate('likes', 'username');

    if (!discussion) {
      return res.status(404).json({ message: 'Discussion not found' });
    }

    // Increment views
    discussion.views += 1;
    await discussion.save();

    res.json({ discussion });
  } catch (error) {
    console.error('Get discussion error:', error);
    res.status(500).json({ message: 'Server error while fetching discussion' });
  }
});

// @route   POST /api/discussion
// @desc    Create new discussion
// @access  Private
router.post('/', auth, async (req, res) => {
  try {
    const { title, content, category, tags } = req.body;

    if (!title || !content) {
      return res.status(400).json({ message: 'Title and content are required' });
    }

    const discussion = new Discussion({
      title,
      content,
      author: req.user._id,
      category: category || 'general',
      tags: tags || []
    });

    await discussion.save();
    await discussion.populate('author', 'username');

    res.status(201).json({
      message: 'Discussion created successfully',
      discussion
    });
  } catch (error) {
    console.error('Create discussion error:', error);
    res.status(500).json({ message: 'Server error while creating discussion' });
  }
});

// @route   POST /api/discussion/:id/comment
// @desc    Add comment to discussion
// @access  Private
router.post('/:id/comment', auth, async (req, res) => {
  try {
    const { content } = req.body;

    if (!content) {
      return res.status(400).json({ message: 'Comment content is required' });
    }

    const discussion = await Discussion.findById(req.params.id);
    if (!discussion) {
      return res.status(404).json({ message: 'Discussion not found' });
    }

    if (discussion.isLocked) {
      return res.status(403).json({ message: 'Discussion is locked' });
    }

    const comment = {
      content,
      author: req.user._id,
      createdAt: new Date()
    };

    discussion.comments.push(comment);
    await discussion.save();
    await discussion.populate('comments.author', 'username');

    res.status(201).json({
      message: 'Comment added successfully',
      comment: discussion.comments[discussion.comments.length - 1]
    });
  } catch (error) {
    console.error('Add comment error:', error);
    res.status(500).json({ message: 'Server error while adding comment' });
  }
});

// @route   POST /api/discussion/:id/like
// @desc    Toggle like on discussion
// @access  Private
router.post('/:id/like', auth, async (req, res) => {
  try {
    const discussion = await Discussion.findById(req.params.id);
    if (!discussion) {
      return res.status(404).json({ message: 'Discussion not found' });
    }

    const userId = req.user._id;
    const likeIndex = discussion.likes.indexOf(userId);

    if (likeIndex > -1) {
      // Unlike
      discussion.likes.splice(likeIndex, 1);
    } else {
      // Like
      discussion.likes.push(userId);
    }

    await discussion.save();

    res.json({
      message: likeIndex > -1 ? 'Discussion unliked' : 'Discussion liked',
      likes: discussion.likes.length,
      isLiked: likeIndex === -1
    });
  } catch (error) {
    console.error('Toggle like error:', error);
    res.status(500).json({ message: 'Server error while toggling like' });
  }
});

// @route   PUT /api/discussion/:id
// @desc    Update discussion (author only)
// @access  Private
router.put('/:id', auth, async (req, res) => {
  try {
    const { title, content, category, tags } = req.body;
    
    const discussion = await Discussion.findById(req.params.id);
    if (!discussion) {
      return res.status(404).json({ message: 'Discussion not found' });
    }

    if (discussion.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to update this discussion' });
    }

    if (discussion.isLocked) {
      return res.status(403).json({ message: 'Discussion is locked and cannot be edited' });
    }

    discussion.title = title || discussion.title;
    discussion.content = content || discussion.content;
    discussion.category = category || discussion.category;
    discussion.tags = tags || discussion.tags;

    await discussion.save();
    await discussion.populate('author', 'username');

    res.json({
      message: 'Discussion updated successfully',
      discussion
    });
  } catch (error) {
    console.error('Update discussion error:', error);
    res.status(500).json({ message: 'Server error while updating discussion' });
  }
});

// @route   DELETE /api/discussion/:id
// @desc    Delete discussion (author only)
// @access  Private
router.delete('/:id', auth, async (req, res) => {
  try {
    const discussion = await Discussion.findById(req.params.id);
    if (!discussion) {
      return res.status(404).json({ message: 'Discussion not found' });
    }

    if (discussion.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to delete this discussion' });
    }

    await Discussion.findByIdAndDelete(req.params.id);

    res.json({ message: 'Discussion deleted successfully' });
  } catch (error) {
    console.error('Delete discussion error:', error);
    res.status(500).json({ message: 'Server error while deleting discussion' });
  }
});

module.exports = router;
