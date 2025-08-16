import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Story from '../src/models/Story.js';
import User from '../src/models/User.js';

// Load environment variables
dotenv.config();

// MongoDB connection string - use the same as in your main application
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/alumni-platform';

// Connect to MongoDB
const connectDB = async () => {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('MongoDB Connected...');
  } catch (err) {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  }
};

const checkAndFixStories = async () => {
  try {
    await connectDB();
    
    // Get all stories without populating first to check counts
    const stories = await Story.find({}).lean();
    console.log(`Found ${stories.length} stories in database`);
    
    // Now get with population for detailed logging
    const storiesWithAuthors = await Story.find({})
      .populate({
        path: 'author',
        select: 'name email',
        model: 'User'
      })
      .lean();
    
    // Check approval status
    const approvedCount = stories.filter(s => s.isApproved).length;
    console.log(`Approved: ${approvedCount}, Pending: ${stories.length - approvedCount}`);
    
    // Log each story's status with author info
    console.log('\n=== Stories Status ===');
    storiesWithAuthors.forEach(story => {
      const authorInfo = story.author ? 
        `${story.author.name} (${story.author.email})` : 
        `[User ID: ${story.author}]`;
      
      console.log(`- ${story.title} (ID: ${story._id})`);
      console.log(`  Status: ${story.isApproved ? 'Approved' : 'Pending'}`);
      console.log(`  Author: ${authorInfo}`);
      console.log(`  Created: ${new Date(story.createdAt).toISOString()}`);
    });
    
    // Check for any inconsistencies
    const storiesNeedingUpdate = stories.filter(story => story.isApproved === undefined);
    if (storiesNeedingUpdate.length > 0) {
      console.log('\n=== Stories needing approval status update ===');
      storiesNeedingUpdate.forEach(story => {
        console.log(`- ${story.title} (ID: ${story._id})`);
      });
      
      // Uncomment to automatically fix missing approval status
      /*
      console.log('\nUpdating stories with missing approval status...');
      await Story.updateMany(
        { isApproved: { $exists: false } },
        { $set: { isApproved: false } }
      );
      console.log('Update complete!');
      */
    }
    
    process.exit(0);
  } catch (error) {
    console.error('Error checking stories:', error);
    process.exit(1);
  }
};

checkAndFixStories();
