import Event from '../events/Event.js';
import { NotFoundError, BadRequestError, ForbiddenError } from '../utils/errors.js';

// @desc    Create a new event
// @route   POST /api/events
// @access  Private (Admin/Organizer)
export const createEvent = async (req, res, next) => {
  try {
    // Only admins and organizers can create events
    if (req.user.role !== 'admin' && req.user.role !== 'organizer') {
      throw new ForbiddenError('Not authorized to create events');
    }

    const eventData = {
      ...req.body,
      createdBy: req.user.id,
    };

    const event = await Event.create(eventData);
    await event.populate('createdBy', 'name email');
    
    res.status(201).json(event);
  } catch (error) {
    next(error);
  }
};

// @desc    Get all events
// @route   GET /api/events
// @access  Public
export const getEvents = async (req, res, next) => {
  try {
    const { type, status, page = 1, limit = 10, sort = '-startDate' } = req.query;
    const query = {};

    // Build query
    if (type) query.type = type;
    if (status) query.status = status;

    // Temporarily showing all events regardless of date
    // TODO: Re-enable date filtering for non-authenticated users later
    // if (!req.user) {
    //   query.startDate = { $gte: new Date() };
    // }

    const events = await Event.find(query)
      .populate('createdBy', 'name email')
      .populate('attendees.user', 'name email')
      .sort(sort)
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .exec();

    const count = await Event.countDocuments(query);

    res.json({
      events,
      totalPages: Math.ceil(count / limit),
      currentPage: page,
      totalEvents: count
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single event
// @route   GET /api/events/:id
// @access  Public
export const getEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id)
      .populate('createdBy', 'name email')
      .populate('attendees.user', 'name email');
    
    if (!event) {
      throw new NotFoundError('Event not found');
    }

    res.json(event);
  } catch (error) {
    next(error);
  }
};

// @desc    Update event
// @route   PUT /api/events/:id
// @access  Private (Event Creator/Admin)
export const updateEvent = async (req, res, next) => {
  try {
    let event = await Event.findById(req.params.id);
    
    if (!event) {
      throw new NotFoundError('Event not found');
    }

    // Check if user is the event creator or admin
    if (event.createdBy.toString() !== req.user.id && req.user.role !== 'admin') {
      throw new ForbiddenError('Not authorized to update this event');
    }

    // Prevent changing event type if there are attendees
    if (req.body.type && event.attendees.length > 0) {
      throw new BadRequestError('Cannot change event type with existing attendees');
    }

    event = await Event.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    })
    .populate('createdBy', 'name email')
    .populate('attendees.user', 'name email');

    res.json(event);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete event
// @route   DELETE /api/events/:id
// @access  Private (Event Creator/Admin)
export const deleteEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    
    if (!event) {
      throw new NotFoundError('Event not found');
    }

    // Check if user is the event creator or admin
    if (event.createdBy.toString() !== req.user.id && req.user.role !== 'admin') {
      throw new ForbiddenError('Not authorized to delete this event');
    }

    await event.remove();
    res.json({ success: true, message: 'Event deleted successfully' });
  } catch (error) {
    next(error);
  }
};

// @desc    Register for an event
// @route   POST /api/events/:id/register
// @access  Private
export const registerForEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    
    if (!event) {
      throw new NotFoundError('Event not found');
    }

    // Check if registration is open
    if (event.registrationDeadline && new Date() > new Date(event.registrationDeadline)) {
      throw new BadRequestError('Registration for this event has closed');
    }

    // Check if event is at capacity
    if (event.maxAttendees && event.attendees.length >= event.maxAttendees) {
      throw new BadRequestError('This event has reached maximum capacity');
    }

    // Check if already registered
    const alreadyRegistered = event.attendees.some(
      attendee => attendee.user.toString() === req.user.id
    );

    if (alreadyRegistered) {
      throw new BadRequestError('Already registered for this event');
    }

    // Add attendee
    event.attendees.push({
      user: req.user.id,
      registrationDate: new Date(),
      status: 'registered'
    });

    await event.save();
    
    // Populate the user details in the response
    await event.populate('attendees.user', 'name email');
    
    res.status(200).json({ 
      success: true, 
      message: 'Successfully registered for the event',
      event
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get events statistics
// @route   GET /api/events/stats
// @access  Private (Admin)
export const getEventStats = async (req, res, next) => {
  try {
    // Only admins can view event statistics
    if (req.user.role !== 'admin') {
      throw new ForbiddenError('Not authorized to view event statistics');
    }

    const stats = await Event.aggregate([
      {
        $group: {
          _id: '$type', // Group by event type
          totalEvents: { $sum: 1 },
          totalAttendees: { $sum: { $size: '$attendees' } },
          upcomingEvents: {
            $sum: {
              $cond: [{ $gte: ['$startDate', new Date()] }, 1, 0]
            }
          },
          pastEvents: {
            $sum: {
              $cond: [{ $lt: ['$endDate', new Date()] }, 1, 0]
            }
          }
        }
      },
      {
        $project: {
          _id: 0,
          eventType: '$_id',
          totalEvents: 1,
          totalAttendees: 1,
          upcomingEvents: 1,
          pastEvents: 1,
          averageAttendees: { $divide: ['$totalAttendees', '$totalEvents'] }
        }
      }
    ]);

    res.json(stats);
  } catch (error) {
    next(error);
  }
};
