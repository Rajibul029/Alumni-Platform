import Story from '../models/Story.js';
import { ForbiddenError, NotFoundError } from '../utils/errors.js';

// Check if user is the author of the story or an admin
const isAuthorOrAdmin = async (req, res, next) => {
  try {
    const story = await Story.findById(req.params.id);
    if (!story) {
      throw new NotFoundError('Story not found');
    }

    if (story.author.toString() !== req.user.id && req.user.role !== 'admin') {
      throw new ForbiddenError('Not authorized to perform this action');
    }

    req.story = story;
    next();
  } catch (error) {
    next(error);
  }
};

// Check if user is admin
const isAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return next(new ForbiddenError('Admin access required'));
  }
  next();
};

// Check if user is authenticated
const isAuthenticated = (req, res, next) => {
  if (!req.user) {
    return next(new ForbiddenError('Authentication required'));
  }
  next();
};

// Check if user is comment author or admin
const isCommentAuthorOrAdmin = async (req, res, next) => {
  try {
    const story = await Story.findOne({
      _id: req.params.storyId,
      'comments._id': req.params.commentId
    });

    if (!story) {
      throw new NotFoundError('Comment not found');
    }

    const comment = story.comments.id(req.params.commentId);
    if (!comment) {
      throw new NotFoundError('Comment not found');
    }

    if (comment.author.toString() !== req.user.id && req.user.role !== 'admin') {
      throw new ForbiddenError('Not authorized to perform this action');
    }

    req.comment = comment;
    next();
  } catch (error) {
    next(error);
  }
};

export {
  isAuthorOrAdmin,
  isAdmin,
  isAuthenticated,
  isCommentAuthorOrAdmin
};
