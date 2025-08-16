import AlumniProfile from '../alumni/AlumniProfile.js';
import { NotFoundError, BadRequestError } from '../utils/errors.js';

// @desc    Create or update alumni profile
// @route   POST /api/alumni
// @access  Private
export const createAlumnus = async (req, res, next) => {
  try {
    const { user, ...profileData } = req.body;
    
    // Ensure user is updating their own profile
    if (user !== req.user.id && req.user.role !== 'admin') {
      throw new BadRequestError('Not authorized to update this profile');
    }

    const profile = await AlumniProfile.findOneAndUpdate(
      { user },
      { $set: profileData },
      { new: true, upsert: true, runValidators: true }
    ).populate('user', 'name email');

    res.json(profile);
  } catch (error) {
    next(error);
  }
};

// @desc    Get all alumni profiles
// @route   GET /api/alumni
// @access  Private
export const getAlumni = async (req, res, next) => {
  try {
    console.log('Fetching alumni profiles...');
    
    // Allow all authenticated users to view alumni profiles
    const profiles = await AlumniProfile.find()
      .populate('user', 'name email')
      .sort({ createdAt: -1 });

    console.log(`Found ${profiles.length} alumni profiles`);
    res.json(profiles);
  } catch (error) {
    console.error('Error in getAlumni:', error);
    next(error);
  }
};

// @desc    Get alumni profile by user ID
// @route   GET /api/alumni/:userId
// @access  Private
export const getAlumnus = async (req, res, next) => {
  try {
    const profile = await AlumniProfile.findOne({ user: req.params.userId })
      .populate('user', 'name email');

    if (!profile) {
      throw new NotFoundError('Profile not found');
    }

    // Users can only view their own profile unless they're an admin
    if (profile.user._id.toString() !== req.user.id && req.user.role !== 'admin') {
      throw new BadRequestError('Not authorized to view this profile');
    }

    res.json(profile);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete alumni profile
// @route   DELETE /api/alumni/:userId
// @access  Private
export const deleteAlumnus = async (req, res, next) => {
  try {
    // Only admins can delete profiles
    if (req.user.role !== 'admin') {
      throw new BadRequestError('Not authorized to delete profiles');
    }

    const profile = await AlumniProfile.findOneAndDelete({ 
      user: req.params.userId 
    });

    if (!profile) {
      throw new NotFoundError('Profile not found');
    }

    res.json({ message: 'Profile deleted successfully' });
  } catch (error) {
    next(error);
  }
};

// @desc    Update alumni profile
// @route   PUT /api/alumni/:id
// @access  Private
export const updateAlumnus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { ...updateData } = req.body;

    // Ensure user is updating their own profile or is an admin
    if (id !== req.user.id && req.user.role !== 'admin') {
      throw new BadRequestError('Not authorized to update this profile');
    }

    const profile = await AlumniProfile.findOneAndUpdate(
      { user: id },
      { $set: updateData },
      { new: true, runValidators: true }
    ).populate('user', 'name email');

    if (!profile) {
      throw new NotFoundError('Profile not found');
    }

    res.json(profile);
  } catch (error) {
    next(error);
  }
};

// @desc    Search alumni profiles
// @route   GET /api/alumni/search
// @access  Private
export const searchAlumni = async (req, res, next) => {
  try {
    const { q, batch, company, skills } = req.query;
    const query = {};

    // Text search
    if (q) {
      query.$text = { $search: q };
    }

    // Filter by batch
    if (batch) {
      query.graduationYear = batch;
    }

    // Filter by company
    if (company) {
      query['experience.company'] = { $regex: company, $options: 'i' };
    }

    // Filter by skills
    if (skills) {
      const skillsArray = skills.split(',').map(skill => skill.trim());
      query.skills = { $in: skillsArray };
    }

    const profiles = await AlumniProfile.find(query)
      .populate('user', 'name email')
      .sort({ createdAt: -1 });

    res.json(profiles);
  } catch (error) {
    next(error);
  }
};
