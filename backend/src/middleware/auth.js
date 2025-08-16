import jwt from 'jsonwebtoken';
import { UnauthorizedError } from '../utils/errors.js';
import User from '../models/User.js';

// Protect routes
const protect = async (req, res, next) => {
  let token;

  // Get token from header
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    try {
      // Get token from header
      token = req.headers.authorization.split(' ')[1];

      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      // Get user from the token
      const user = await User.findById(decoded.id).select('-password');
      
      if (!user) {
        throw new UnauthorizedError('Not authorized, user not found');
      }
      
      // Attach user to request object
      req.user = user;
      
      return next();
    } catch (error) {
      console.error('Auth error:', error);
      throw new UnauthorizedError('Not authorized, token failed');
    }
  }

  console.log('No valid token found in request');
  throw new UnauthorizedError('Not authorized, no token');
};

// Grant access to specific roles
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      throw new UnauthorizedError(
        `User role ${req.user.role} is not authorized to access this route`
      );
    }
    next();
  };
};

export { protect, authorize };
