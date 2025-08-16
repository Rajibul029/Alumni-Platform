import mongoose from 'mongoose';

const alumniProfileSchema = new mongoose.Schema({
  user: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true, 
    unique: true 
  },
  name: { 
    type: String, 
    required: true 
  },
  avatar: { 
    type: String 
  },
  email: { 
    type: String, 
    required: true,
    unique: true
  },
  graduationYear: { 
    type: Number,
    required: true
  },
  degree: { 
    type: String,
    required: true
  },
  company: { 
    type: String 
  },
  jobTitle: { 
    type: String,
    required: true
  },
  location: { 
    type: String 
  },
  skills: [{ 
    type: String 
  }],
  bio: { 
    type: String 
  },
  github: { 
    type: String 
  },
  linkedin: { 
    type: String 
  },
  twitter: { 
    type: String 
  },
  isProfilePublic: { 
    type: Boolean, 
    default: true 
  },
  createdAt: { 
    type: Date, 
    default: Date.now 
  },
  updatedAt: { 
    type: Date, 
    default: Date.now 
  }
}, {
  timestamps: true
});

// Update the updatedAt field on save
alumniProfileSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

const AlumniProfile = mongoose.model('AlumniProfile', alumniProfileSchema);

export default AlumniProfile;
