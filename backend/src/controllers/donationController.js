import Donation from '../donations/Donation.js';
import { NotFoundError, BadRequestError, ForbiddenError } from '../utils/errors.js';

// @desc    Create a new donation
// @route   POST /api/donations
// @access  Private
export const createDonation = async (req, res, next) => {
  try {
    const { amount, paymentProvider, currency = 'INR', receiptUrl } = req.body;
    
    const donation = await Donation.create({
      amount,
      paymentProvider,
      currency,
      alumni: req.user.id,
      ...(receiptUrl && { receiptUrl })
    });

    await donation.populate('alumni', 'name email');
    
    res.status(201).json(donation);
  } catch (error) {
    next(error);
  }
};

// @desc    Get all donations
// @route   GET /api/donations
// @access  Private (Admin)
export const getDonations = async (req, res, next) => {
  console.log('getDonations called with user:', {
    id: req.user?.id,
    role: req.user?.role,
    query: req.query
  });

  try {
    // Only admins can view all donations
    if (req.user.role !== 'admin') {
      console.log('Access denied: User is not an admin');
      throw new ForbiddenError('Not authorized to view all donations');
    }

    const { page = 1, limit = 10, sortBy = '-createdAt' } = req.query;
    const query = {};

    console.log('Fetching donations with query:', { query, page, limit, sortBy });

    const [donations, count] = await Promise.all([
      Donation.find(query)
        .populate('alumni', 'name email')
        .sort(sortBy)
        .limit(limit * 1)
        .skip((page - 1) * limit)
        .lean()
        .exec(),
      Donation.countDocuments(query)
    ]);

    console.log(`Found ${donations.length} donations out of ${count} total`);

    const response = {
      donations,
      totalPages: Math.ceil(count / limit),
      currentPage: parseInt(page, 10),
      totalDonations: count
    };

    console.log('Sending response with', response.donations.length, 'donations');
    res.json(response);
  } catch (error) {
    console.error('Error in getDonations:', error);
    next(error);
  }
};

// @desc    Get user's donations
// @route   GET /api/donations/my-donations
// @access  Private
export const getMyDonations = async (req, res, next) => {
  const userId = req.user?.id;
  console.log('getMyDonations called for user:', userId);

  if (!userId) {
    console.error('No user ID found in request');
    return res.status(400).json({ message: 'User ID is required' });
  }

  try {
    console.log(`Fetching donations for user ${userId}`);
    const donations = await Donation.find({ alumni: userId })
      .populate('alumni', 'name email')
      .sort('-createdAt')
      .lean()
      .exec();
    
    console.log(`Found ${donations.length} donations for user ${userId}`);
    res.json(donations);
  } catch (error) {
    console.error('Error in getMyDonations:', error);
    next(error);
  }
};

// @desc    Get single donation
// @route   GET /api/donations/:id
// @access  Private
export const getDonation = async (req, res, next) => {
  try {
    const donation = await Donation.findById(req.params.id)
      .populate('donor', 'name email');
    
    if (!donation) {
      throw new NotFoundError('Donation not found');
    }

    // Check if user is the donor or admin
    if (donation.donor._id.toString() !== req.user.id && req.user.role !== 'admin') {
      throw new ForbiddenError('Not authorized to view this donation');
    }

    res.json(donation);
  } catch (error) {
    next(error);
  }
};

// @desc    Update donation status
// @route   PUT /api/donations/:id/status
// @access  Private (Admin)
export const updateDonationStatus = async (req, res, next) => {
  try {
    // Only admins can update donation status
    if (req.user.role !== 'admin') {
      throw new ForbiddenError('Not authorized to update donation status');
    }

    const { status } = req.body;
    
    if (!['pending', 'completed', 'failed', 'refunded'].includes(status)) {
      throw new BadRequestError('Invalid status value');
    }

    const donation = await Donation.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true, runValidators: true }
    ).populate('alumni', 'name email');

    if (!donation) {
      throw new NotFoundError('Donation not found');
    }

    res.json(donation);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete donation
// @route   DELETE /api/donations/:id
// @access  Private (Admin)
export const deleteDonation = async (req, res, next) => {
  try {
    // Only admins can delete donations
    if (req.user.role !== 'admin') {
      throw new ForbiddenError('Not authorized to delete donations');
    }

    const donation = await Donation.findByIdAndDelete(req.params.id);
    
    if (!donation) {
      throw new NotFoundError('Donation not found');
    }

    res.json({ success: true, message: 'Donation deleted successfully' });
  } catch (error) {
    next(error);
  }
};

// @desc    Get donation statistics
// @route   GET /api/donations/stats
// @access  Private (Admin)
export const getDonationStats = async (req, res, next) => {
  try {
    // Only admins can view donation statistics
    if (req.user.role !== 'admin') {
      throw new ForbiddenError('Not authorized to view donation statistics');
    }

    const stats = await Donation.aggregate([
      {
        $group: {
          _id: null,
          totalDonations: { $sum: '$amount' },
          count: { $sum: 1 },
          avgDonation: { $avg: '$amount' },
          minDonation: { $min: '$amount' },
          maxDonation: { $max: '$amount' }
        }
      },
      {
        $project: {
          _id: 0,
          totalDonations: 1,
          count: 1,
          avgDonation: 1,
          minDonation: 1,
          maxDonation: 1
        }
      }
    ]);

    res.json(stats[0] || {
      totalDonations: 0,
      count: 0,
      avgDonation: 0,
      minDonation: 0,
      maxDonation: 0
    });
  } catch (error) {
    next(error);
  }
};
