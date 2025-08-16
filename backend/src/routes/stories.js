import express from 'express';
import { protect } from '../middleware/auth.js';
import {
  isAuthorOrAdmin,
  isAdmin,
  isAuthenticated,
  isCommentAuthorOrAdmin
} from '../middleware/storyAuth.js';
import {
  getStories,
  getStory,
  createStory,
  updateStory,
  deleteStory,
  likeStory,
  addComment,
  deleteComment
} from '../controllers/stories.js';

const router = express.Router();

// Apply protect middleware to all routes
router.use(protect);

// @route   GET /api/stories/debug
// @desc    Debug route to check all stories and their approval status
// @access  Private/Admin
router.get('/debug', protect, isAdmin, async (req, res) => {
  try {
    const stories = await Story.find({})
      .populate('author', 'name email')
      .lean();
    
    console.log(`Found ${stories.length} stories in database`);
    
    // Log approval stats
    const approvedCount = stories.filter(s => s.isApproved).length;
    console.log(`Approved: ${approvedCount}, Pending: ${stories.length - approvedCount}`);
    
    // Log each story's status
    stories.forEach(story => {
      console.log(`- ${story.title} (ID: ${story._id}): ${story.isApproved ? 'Approved' : 'Pending'}`);
    });
    
    res.status(200).json({
      success: true,
      total: stories.length,
      approved: approvedCount,
      pending: stories.length - approvedCount,
      data: stories
    });
  } catch (error) {
    console.error('Debug route error:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// Get stories (protected, but controller handles public access)
router.get('/', getStories);

// Get a specific story (protected to check ownership)
router.get('/:id', getStory);

// Story CRUD routes (all protected)
router.post('/', createStory);
router.put('/:id', isAuthorOrAdmin, updateStory);
router.delete('/:id', isAuthorOrAdmin, deleteStory);

// Like/Unlike story (protected)
router.post('/:id/like', likeStory);

// Comments routes (protected)
router.post('/:id/comments', addComment);
router.delete('/:storyId/comments/:commentId', isCommentAuthorOrAdmin, deleteComment);

// Admin routes (protected + admin role required)
router.use(isAdmin);
// Add any admin-specific routes here

export default router;
