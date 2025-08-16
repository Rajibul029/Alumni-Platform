import mongoose from 'mongoose';
import Story from '../models/Story.js';
import { NotFoundError, BadRequestError, ForbiddenError } from '../utils/errors.js';

// @desc    Get all stories (public with auth awareness)
// @route   GET /api/stories
// @access  Public (with enhanced filtering for authenticated users)
export const getStories = async (req, res, next) => {
  try {
    const { search, tag, author, approved, limit = 10, page = 1 } = req.query;
    const query = {};
    
    try {
      // Build query
      if (search) {
        query.$text = { $search: search };
      }
      
      if (tag) {
        query.tags = tag;
      }
      
      if (author) {
        query.author = author;
      }
      
      // Handle story visibility based on authentication and role
      if (!req.user) {
        // For unauthenticated requests, only show approved stories
        query.isApproved = true;
      } else if (req.user.role === 'admin') {
        // For admins, respect the approved query parameter
        if (approved === 'false') {
          query.isApproved = false;
        } else if (approved === 'true') {
          query.isApproved = true;
        } else {
          // No isApproved filter when admin doesn't specify
        }
      } else {
        // For authenticated non-admin users, show approved stories or their own unapproved stories
        query.$or = [
          { isApproved: true },
          { author: req.user.id, isApproved: false }
        ];
      }
    } catch (error) {
      console.error('Error building query:', error);
      throw error; // Re-throw to be caught by the outer try-catch
    }
    
    // Check MongoDB connection
    const dbState = mongoose.connection.readyState;
    if (dbState !== 1) {
      throw new Error('MongoDB not connected');
    }
    
    // Verify Story model
    if (!Story || !Story.schema) {
      throw new Error('Story model not properly initialized');
    }
    
    const options = {
      page: parseInt(page, 10),
      limit: parseInt(limit, 10),
      sort: { createdAt: -1 },
      populate: [
        { path: 'author', select: 'name email avatar' },
        { path: 'comments.author', select: 'name email avatar' },
        { path: 'likes', select: 'name email avatar' }
      ]
    };
    
    const stories = await Story.paginate(query, options);
    
    res.status(200).json({
      success: true,
      count: stories.totalDocs,
      totalPages: stories.totalPages,
      currentPage: stories.page,
      data: stories.docs
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single story
// @route   GET /api/stories/:id
// @access  Public
export const getStory = async (req, res, next) => {
  try {
    const story = await Story.findById(req.params.id)
      .populate('author', 'name email avatar')
      .populate('comments.author', 'name email avatar')
      .populate('likes', 'name email avatar');
      
    if (!story) {
      throw new NotFoundError('Story not found');
    }
    
    // Only show unapproved stories to admins or the author
    if (!story.isApproved && 
        req.user?.role !== 'admin' && 
        story.author._id.toString() !== req.user?.id) {
      throw new NotFoundError('Story not found');
    }
    
    res.json(story);
  } catch (error) {
    next(error);
  }
};

// @desc    Create a story
// @route   POST /api/stories
// @access  Private
export const createStory = async (req, res, next) => {
  try {
    const { title, content, tags } = req.body;
    
    const story = new Story({
      title,
      content,
      tags: tags ? tags.split(',').map(tag => tag.trim()) : [],
      author: req.user.id,
      isApproved: req.user.role === 'admin' // Auto-approve for admins
    });
    
    await story.save();
    
    await story.populate('author', 'name email avatar');
    
    res.status(201).json(story);
  } catch (error) {
    next(error);
  }
};

// @desc    Update a story
// @route   PUT /api/stories/:id
// @access  Private (Author or Admin)
export const updateStory = async (req, res, next) => {
  try {
    const { title, content, tags, isApproved } = req.body;
    const updates = {};
    
    if (title) updates.title = title;
    if (content) updates.content = content;
    if (tags) updates.tags = tags.split(',').map(tag => tag.trim());
    
    // Only allow admins to update approval status
    if (req.user.role === 'admin' && isApproved !== undefined) {
      updates.isApproved = isApproved;
    }
    
    const story = await Story.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    )
    .populate('author', 'name email avatar')
    .populate('comments.author', 'name email avatar')
    .populate('likes', 'name email avatar');
    
    if (!story) {
      throw new NotFoundError('Story not found');
    }
    
    res.json(story);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a story
// @route   DELETE /api/stories/:id
// @access  Private (Author or Admin)
export const deleteStory = async (req, res, next) => {
  try {
    const story = await Story.findByIdAndDelete(req.params.id);
    
    if (!story) {
      throw new NotFoundError('Story not found');
    }
    
    res.json({ message: 'Story removed' });
  } catch (error) {
    next(error);
  }
};

// @desc    Like/Unlike a story
// @route   POST /api/stories/:id/like
// @access  Private
export const likeStory = async (req, res, next) => {
  try {
    const story = await Story.findById(req.params.id);
    
    if (!story) {
      throw new NotFoundError('Story not found');
    }
    
    // Check if the story has already been liked
    const alreadyLiked = story.likes.some(likeId => 
      likeId.toString() === req.user.id
    );
    
    if (alreadyLiked) {
      // Unlike - remove the user's ID from likes array
      story.likes = story.likes.filter(
        likeId => likeId.toString() !== req.user.id
      );
    } else {
      // Like - add the user's ID to likes array
      if (!story.likes.some(likeId => likeId.toString() === req.user.id)) {
        story.likes.push(req.user.id);
      }
    }
    
    // Save and populate the updated story
    const updatedStory = await story.save();
    await updatedStory.populate([
      { path: 'author', select: 'name email avatar' },
      { path: 'comments.author', select: 'name email avatar' },
      { path: 'likes', select: 'name email avatar' }
    ]);
    
    res.json(updatedStory);
  } catch (error) {
    next(error);
  }
};

// @desc    Add comment to story
// @route   POST /api/stories/:id/comments
// @access  Private
export const addComment = async (req, res, next) => {
  try {
    const { text } = req.body;
    
    if (!text || !text.trim()) {
      throw new BadRequestError('Comment text is required');
    }
    
    const story = await Story.findById(req.params.id);
    
    if (!story) {
      throw new NotFoundError('Story not found');
    }
    
    // Add the new comment
    story.comments.unshift({
      text: text.trim(),
      author: req.user.id
    });
    
    // Save the updated story
    const updatedStory = await story.save();
    
    // Populate all necessary fields
    await updatedStory.populate([
      { path: 'author', select: 'name email avatar' },
      { path: 'comments.author', select: 'name email avatar' },
      { path: 'likes', select: 'name email avatar' }
    ]);
    
    res.status(201).json(updatedStory);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete comment
// @route   DELETE /api/stories/:storyId/comments/:commentId
// @access  Private (Comment Author or Admin)
export const deleteComment = async (req, res, next) => {
  try {
    const story = await Story.findById(req.params.storyId);
    
    if (!story) {
      throw new NotFoundError('Story not found');
    }
    
    // Find comment index
    const commentIndex = story.comments.findIndex(
      comment => comment._id.toString() === req.params.commentId
    );
    
    if (commentIndex === -1) {
      throw new NotFoundError('Comment not found');
    }
    
    // Remove comment
    story.comments.splice(commentIndex, 1);
    await story.save();
    
    res.json({ message: 'Comment removed' });
  } catch (error) {
    next(error);
  }
};
