import Job from '../jobs/Job.js';
import { 
  NotFoundError, 
  BadRequestError, 
  ForbiddenError,
  ValidationError 
} from '../utils/errors.js';
import { uploadFile } from '../services/fileUpload.js';

// @desc    Create a new job
// @route   POST /api/jobs
// @access  Private (Employer/Admin)
export const createJob = async (req, res, next) => {
  try {
    // Only employers and admins can post jobs
    if (req.user.role !== 'employer' && req.user.role !== 'admin') {
      throw new ForbiddenError('Not authorized to post jobs');
    }

    const jobData = {
      ...req.body,
      postedBy: req.user.id,
      status: 'published' // Default status
    };

    // Handle skills array if it's a string (split by comma)
    if (typeof jobData.skills === 'string') {
      jobData.skills = jobData.skills.split(',').map(skill => skill.trim()).filter(Boolean);
    }

    // Handle requirements array if it's a string (split by newline)
    if (typeof jobData.requirements === 'string') {
      jobData.requirements = jobData.requirements
        .split('\n')
        .map(req => req.trim())
        .filter(Boolean);
    }

    const job = await Job.create(jobData);
    await job.populate('postedBy', 'name email avatar');
    
    res.status(201).json({
      success: true,
      data: job
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all jobs with filters, sorting, and pagination
// @route   GET /api/jobs
// @access  Public
export const getJobs = async (req, res, next) => {
  try {
    // Extract query parameters
    const { 
      search,
      company,
      location,
      employmentType,
      experienceLevel,
      isRemote,
      minSalary,
      skills,
      status = 'published',
      page = 1,
      limit = 1000, // Increased limit to return more jobs
      sortField = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    // Build filters object
    const filters = {
      ...(search && { search }),
      ...(company && { company }),
      ...(location && { location }),
      ...(employmentType && { employmentType }),
      ...(experienceLevel && { experienceLevel }),
      ...(isRemote !== undefined && { isRemote: isRemote === 'true' }),
      ...(minSalary && { minSalary: Number(minSalary) }),
      ...(status && { status }),
      ...(skills && { 
        skills: Array.isArray(skills) ? skills : [skills] 
      })
    };

    // Parse sort parameter if it's a JSON string
    let sort;
    if (req.query.sort) {
      try {
        const parsedSort = typeof req.query.sort === 'string' 
          ? JSON.parse(req.query.sort)
          : req.query.sort;
          
        sort = {
          field: parsedSort.field || 'createdAt',
          order: parsedSort.order === 'asc' ? 'asc' : 'desc'
        };
      } catch (error) {
        console.warn('Failed to parse sort parameter:', error);
        sort = {
          field: 'createdAt',
          order: 'desc'
        };
      }
    } else {
      // Default sort options
      sort = {
        field: sortField,
        order: sortOrder === 'asc' ? 'asc' : 'desc'
      };
    }

    // Debug: Log the exact query being made
    console.log('Searching jobs with params:', {
      filters,
      page: parseInt(page),
      limit: parseInt(limit),
      sort
    });

    // Debug: Log the total count of jobs in the database
    const totalJobs = await Job.countDocuments({});
    console.log(`[DEBUG] Total jobs in database: ${totalJobs}`);
    
    // Debug: Log all jobs in the database
    const allJobs = await Job.find({}).lean();
    console.log('[DEBUG] All jobs in database:', allJobs.map(job => ({
      _id: job._id,
      title: job.title,
      company: job.company,
      status: job.status,
      createdAt: job.createdAt
    })));

    const result = await Job.searchJobs(
      filters,
      parseInt(page),
      parseInt(limit),
      sort
    );
    
    console.log('[DEBUG] Search results count:', result.data?.length || 0);

    console.log('Jobs search result:', {
      jobsCount: result.data?.length,
      total: result.total,
      totalPages: result.totalPages,
      currentPage: result.currentPage,
      limit: result.limit
    });

    res.json({
      success: true,
      data: result.data,
      pagination: {
        total: result.total,
        totalPages: result.totalPages,
        currentPage: result.currentPage,
        limit: result.limit
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get job filter options
// @route   GET /api/jobs/filter-options
// @access  Public
export const getJobFilterOptions = async (req, res, next) => {
  try {
    const [
      companies,
      locations,
      employmentTypes,
      experienceLevels,
      skills
    ] = await Promise.all([
      Job.distinct('company').sort(),
      Job.distinct('location').sort(),
      Job.distinct('employmentType').sort(),
      Job.distinct('experienceLevel').sort(),
      Job.aggregate([
        { $unwind: '$skills' },
        { $group: { _id: '$skills', count: { $sum: 1 } } },
        { $sort: { count: -1, _id: 1 } },
        { $limit: 50 },
        { $project: { name: '$_id', count: 1, _id: 0 } }
      ])
    ]);

    res.json({
      success: true,
      data: {
        companies,
        locations,
        employmentTypes,
        experienceLevels,
        skills: skills.map(s => s.name)
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single job
// @route   GET /api/jobs/:id
// @access  Public
export const getJob = async (req, res, next) => {
  try {
    // Increment view count
    await Job.findByIdAndUpdate(
      req.params.id,
      { $inc: { views: 1 } },
      { new: true }
    );

    const job = await Job.findById(req.params.id)
      .populate('postedBy', 'name email avatar company')
      .populate('applications.user', 'name email avatar');
    
    if (!job) {
      throw new NotFoundError('Job not found');
    }

    // Check if the current user has already applied
    let hasApplied = false;
    if (req.user) {
      hasApplied = job.applications.some(
        app => app.user && app.user._id.toString() === req.user.id
      );
    }

    res.json({
      success: true,
      data: {
        ...job.toObject(),
        hasApplied
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update job
// @route   PUT /api/jobs/:id
// @access  Private (Job Poster/Admin)
export const updateJob = async (req, res, next) => {
  try {
    let job = await Job.findById(req.params.id);
    
    if (!job) {
      throw new NotFoundError('Job not found');
    }

    // Check if user is the job poster or admin
    if (job.postedBy.toString() !== req.user.id && req.user.role !== 'admin') {
      throw new ForbiddenError('Not authorized to update this job');
    }

    const updateData = { ...req.body };

    // Handle skills update
    if (updateData.skills && typeof updateData.skills === 'string') {
      updateData.skills = updateData.skills.split(',').map(skill => skill.trim()).filter(Boolean);
    }

    // Handle requirements update
    if (updateData.requirements && typeof updateData.requirements === 'string') {
      updateData.requirements = updateData.requirements
        .split('\n')
        .map(req => req.trim())
        .filter(Boolean);
    }

    job = await Job.findByIdAndUpdate(
      req.params.id, 
      updateData,
      { new: true, runValidators: true }
    ).populate('postedBy', 'name email avatar');

    res.json({
      success: true,
      data: job
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete job
// @route   DELETE /api/jobs/:id
// @access  Private (Job Poster/Admin)
export const deleteJob = async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.id);
    
    if (!job) {
      throw new NotFoundError('Job not found');
    }

    // Check if user is the job poster or admin
    if (job.postedBy.toString() !== req.user.id && req.user.role !== 'admin') {
      throw new ForbiddenError('Not authorized to delete this job');
    }

    // TODO: Delete associated files (resumes, etc.)
    
    await job.remove();
    
    res.json({ 
      success: true, 
      message: 'Job deleted successfully' 
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Apply for a job
// @route   POST /api/jobs/:id/apply
// @access  Private
export const applyForJob = async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.id);
    
    if (!job) {
      throw new NotFoundError('Job not found');
    }

    // Check if job is still open
    if (job.status !== 'published') {
      throw new BadRequestError('This job is no longer accepting applications');
    }

    // Check application deadline
    if (job.applicationDeadline && new Date(job.applicationDeadline) < new Date()) {
      throw new BadRequestError('The application deadline for this job has passed');
    }

    // Check if already applied
    const alreadyApplied = job.applications.some(
      app => app.user && app.user.toString() === req.user.id
    );

    if (alreadyApplied) {
      throw new BadRequestError('You have already applied to this job');
    }

    // Handle file upload if present
    let resumeUrl = '';
    if (req.files && req.files.resume) {
      const file = req.files.resume;
      // Validate file type and size
      if (!['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'].includes(file.mimetype)) {
        throw new ValidationError('Resume must be a PDF or Word document');
      }
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        throw new ValidationError('Resume file size must be less than 5MB');
      }
      // Upload file to storage (e.g., AWS S3, Google Cloud Storage)
      resumeUrl = await uploadFile(file, `resumes/${req.user.id}/${Date.now()}-${file.name}`);
    } else if (!req.body.resume) {
      throw new ValidationError('Resume is required');
    } else {
      resumeUrl = req.body.resume; // URL from external source (e.g., LinkedIn)
    }

    // Create application
    const application = {
      user: req.user.id,
      fullName: req.body.fullName || `${req.user.firstName} ${req.user.lastName}`.trim(),
      email: req.body.email || req.user.email,
      phone: req.body.phone || req.user.phone || '',
      resume: resumeUrl,
      coverLetter: req.body.coverLetter || '',
      linkedinUrl: req.body.linkedinUrl || '',
      githubUrl: req.body.githubUrl || '',
      portfolioUrl: req.body.portfolioUrl || ''
    };

    // Add application to job
    job.applications.push(application);
    await job.save();

    // TODO: Send email notification to job poster
    // await sendJobApplicationEmail(job, application, req.user);

    res.status(201).json({ 
      success: true, 
      message: 'Application submitted successfully',
      data: {
        application: {
          ...application,
          user: req.user.id,
          status: 'pending',
          appliedAt: new Date()
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get applications for a job (Job Poster/Admin only)
// @route   GET /api/jobs/:id/applications
// @access  Private
export const getJobApplications = async (req, res, next) => {
  try {
    // Validate job ID
    if (!req.params.id) {
      throw new BadRequestError('Job ID is required');
    }

    const job = await Job.findById(req.params.id)
      .populate('applications.user', 'name email avatar')
      .populate('postedBy', 'id')
      .select('applications postedBy');
    
    if (!job) {
      throw new NotFoundError('Job not found');
    }

    // Check if user is authenticated
    if (!req.user || !req.user.id) {
      throw new ForbiddenError('Authentication required');
    }

    // Check if user is the job poster or admin
    if (job.postedBy && 
        job.postedBy._id && 
        job.postedBy._id.toString() !== req.user.id && 
        req.user.role !== 'admin') {
      throw new ForbiddenError('Not authorized to view these applications');
    }

    // Ensure applications is an array
    const applications = Array.isArray(job.applications) ? job.applications : [];

    res.json({
      success: true,
      data: applications
    });
  } catch (error) {
    console.error('Error in getJobApplications:', error);
    next(error);
  }
};

// @desc    Update application status (Job Poster/Admin only)
// @route   PATCH /api/jobs/:jobId/applications/:applicationId
// @access  Private
export const updateApplicationStatus = async (req, res, next) => {
  try {
    const { status, notes } = req.body;
    
    if (!['pending', 'reviewing', 'rejected', 'hired'].includes(status)) {
      throw new ValidationError('Invalid status value');
    }

    const job = await Job.findOne({ 
      _id: req.params.jobId,
      'applications._id': req.params.applicationId
    });

    if (!job) {
      throw new NotFoundError('Job or application not found');
    }

    // Check if user is the job poster or admin
    if (job.postedBy.toString() !== req.user.id && req.user.role !== 'admin') {
      throw new ForbiddenError('Not authorized to update this application');
    }

    // Find the application and update its status
    const application = job.applications.id(req.params.applicationId);
    if (!application) {
      throw new NotFoundError('Application not found');
    }

    application.status = status;
    
    // Add note if provided
    if (notes) {
      application.notes.push({
        content: notes,
        createdBy: req.user.id
      });
    }

    await job.save();

    // Populate the updated application data
    await job.populate('applications.user', 'name email');
    const updatedApplication = job.applications.id(req.params.applicationId);

    // TODO: Send email notification to applicant about status change
    // await sendApplicationStatusUpdateEmail(updatedApplication, status, req.user);

    res.json({
      success: true,
      message: 'Application status updated',
      data: updatedApplication
    });
  } catch (error) {
    next(error);
  }
};
