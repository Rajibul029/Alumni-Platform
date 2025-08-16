import mongoose from 'mongoose';

const applicationSchema = new mongoose.Schema({
  user: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User',
    required: true 
  },
  fullName: { type: String, required: true },
  email: { type: String, required: true },
  phone: { type: String, required: true },
  resume: { type: String, required: true },
  coverLetter: { type: String },
  linkedinUrl: { type: String },
  githubUrl: { type: String },
  portfolioUrl: { type: String },
  status: {
    type: String,
    enum: ['pending', 'reviewing', 'rejected', 'hired'],
    default: 'pending'
  },
  appliedAt: { 
    type: Date, 
    default: Date.now,
    required: true 
  },
  notes: [{
    content: String,
    createdBy: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'User' 
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }]
}, { timestamps: true });

const jobSchema = new mongoose.Schema({
  title: { 
    type: String, 
    required: [true, 'Job title is required'] 
  },
  company: { 
    type: String, 
    required: [true, 'Company name is required'] 
  },
  location: { 
    type: String, 
    required: [true, 'Location is required'] 
  },
  description: { 
    type: String, 
    required: [true, 'Job description is required'] 
  },
  requirements: {
    type: [String],
    required: [true, 'At least one requirement is required'],
    validate: {
      validator: function(v) {
        return v.length > 0;
      },
      message: 'At least one requirement is required'
    }
  },
  skills: [{
    type: String,
    trim: true
  }],
  employmentType: {
    type: String,
    enum: ['Full-time', 'Part-time', 'Contract', 'Temporary', 'Internship', 'Volunteer'],
    required: [true, 'Employment type is required']
  },
  experienceLevel: {
    type: String,
    enum: ['Entry Level', 'Mid Level', 'Senior Level', 'Executive'],
    required: [true, 'Experience level is required']
  },
  salary: {
    min: { type: Number },
    max: { type: Number },
    currency: { 
      type: String, 
      default: 'USD',
      enum: ['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD']
    },
    period: {
      type: String,
      enum: ['hour', 'day', 'week', 'month', 'year'],
      default: 'year'
    },
    isPublic: {
      type: Boolean,
      default: true
    }
  },
  isRemote: {
    type: Boolean,
    default: false
  },
  postedBy: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  status: {
    type: String,
    enum: ['draft', 'published', 'closed', 'archived'],
    default: 'draft'
  },
  applicationDeadline: {
    type: Date,
    validate: {
      validator: function(v) {
        // Allow null/undefined or a future date
        return !v || v > Date.now();
      },
      message: 'Application deadline must be in the future'
    }
  },
  applications: [applicationSchema],
  views: {
    type: Number,
    default: 0
  },
  expiresAt: {
    type: Date,
    index: { expires: 0 } // Document will be removed when expiresAt is reached
  }
}, { 
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for better query performance
jobSchema.index({ title: 'text', description: 'text', company: 'text', 'skills': 'text' });
jobSchema.index({ 'location': 'text' });
jobSchema.index({ employmentType: 1 });
jobSchema.index({ experienceLevel: 1 });
jobSchema.index({ isRemote: 1 });
jobSchema.index({ status: 1 });
jobSchema.index({ 'salary.min': 1, 'salary.max': 1 });
jobSchema.index({ postedBy: 1 });

// Virtual for application count
jobSchema.virtual('applicationCount').get(function() {
  return this.applications.length;
});

// Add text search index for full-text search
jobSchema.index(
  { 
    title: 'text', 
    description: 'text', 
    company: 'text',
    'requirements': 'text',
    'skills': 'text'
  },
  {
    weights: {
      title: 10,
      company: 8,
      skills: 5,
      requirements: 3,
      description: 1
    },
    name: 'job_search_index'
  }
);

// Pre-save hook to set default expiration (90 days from creation)
jobSchema.pre('save', function(next) {
  if (this.isNew && !this.expiresAt) {
    const ninetyDays = 90 * 24 * 60 * 60 * 1000; // 90 days in milliseconds
    this.expiresAt = new Date(Date.now() + ninetyDays);
  }
  
  // If status is published and there's no publishedAt date, set it
  if (this.isModified('status') && this.status === 'published' && !this.publishedAt) {
    this.publishedAt = new Date();
  }
  
  next();
});

// Static method to search jobs with filters and pagination
jobSchema.statics.searchJobs = async function(filters = {}, page = 1, limit = 1000, sort = {}) {
  const query = {};
  
  // Text search
  if (filters.search) {
    query.$text = { $search: filters.search };
  }
  
  // Filter by company
  if (filters.company) {
    query.company = { $regex: filters.company, $options: 'i' };
  }
  
  // Filter by location
  if (filters.location) {
    query.location = { $regex: filters.location, $options: 'i' };
  }
  
  // Filter by employment type
  if (filters.employmentType) {
    query.employmentType = filters.employmentType;
  }
  
  // Filter by experience level
  if (filters.experienceLevel) {
    query.experienceLevel = filters.experienceLevel;
  }
  
  // Filter by remote
  if (filters.isRemote !== undefined) {
    query.isRemote = filters.isRemote === 'true' || filters.isRemote === true;
  }
  
  // Filter by status (default to published if not specified)
  query.status = filters.status || 'published';
  
  // Filter by skills (all skills must match)
  if (filters.skills && filters.skills.length > 0) {
    query.skills = { $all: filters.skills };
  }
  
  // Filter by salary range
  if (filters.minSalary) {
    query['salary.max'] = { $gte: Number(filters.minSalary) };
  }
  
  // Default sort by newest first if no sort specified
  const sortOptions = {};
  if (sort.field) {
    sortOptions[sort.field] = sort.order === 'asc' ? 1 : -1;
  } else {
    sortOptions.createdAt = -1; // Default sort by newest
  }
  
  const skip = (page - 1) * limit;
  
  const [jobs, total] = await Promise.all([
    this.find(query)
      .populate('postedBy', 'name email')
      .sort(sortOptions)
      .skip(skip)
      .limit(Number(limit)),
    this.countDocuments(query)
  ]);
  
  return {
    data: jobs,
    total,
    totalPages: Math.ceil(total / limit),
    currentPage: page,
    limit: Number(limit)
  };
};

// Instance method to add an application
jobSchema.methods.addApplication = async function(applicationData) {
  // Check if already applied
  const alreadyApplied = this.applications.some(
    app => app.user.toString() === applicationData.user.toString()
  );
  
  if (alreadyApplied) {
    throw new Error('You have already applied to this job');
  }
  
  this.applications.push(applicationData);
  return this.save();
};

const Job = mongoose.model('Job', jobSchema);

export default Job;
