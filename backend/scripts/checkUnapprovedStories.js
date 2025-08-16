import mongoose from 'mongoose';
import dotenv from 'dotenv';
import '../src/models/User.js'; // Import User model first to register it
import Story from '../src/models/Story.js';

dotenv.config();

const MONGODB_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/alumni_platform';

async function checkUnapprovedStories() {
  try {
    await mongoose.connect(MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log('Connected to MongoDB');

    console.log('Searching for unapproved stories...');
    const unapprovedStories = await Story.find({ isApproved: false })
      .populate('author', 'name email')
      .lean();
      
    console.log('Raw query result:', await Story.find({ isApproved: false }).lean());

    console.log(`Found ${unapprovedStories.length} unapproved stories:`);
    console.log(JSON.stringify(unapprovedStories, null, 2));

    process.exit(0);
  } catch (error) {
    console.error('Error checking unapproved stories:', error);
    process.exit(1);
  }
}

checkUnapprovedStories();
