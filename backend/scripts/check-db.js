import mongoose from 'mongoose';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Connect to MongoDB
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/alumni_platform', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('MongoDB connected successfully');
    return true;
  } catch (error) {
    console.error('MongoDB connection error:', error.message);
    return false;
  }
};

// List all collections
const listCollections = async () => {
  try {
    const collections = await mongoose.connection.db.listCollections().toArray();
    console.log('\nCollections in database:');
    collections.forEach((collection, index) => {
      console.log(`${index + 1}. ${collection.name}`);
    });
    return collections;
  } catch (error) {
    console.error('Error listing collections:', error.message);
    return [];
  }
};

// Check if stories collection exists and count documents
const checkStoriesCollection = async () => {
  try {
    const collections = await mongoose.connection.db.listCollections({ name: 'stories' }).toArray();
    if (collections.length === 0) {
      console.log('\n❌ Stories collection does not exist');
      return false;
    }
    
    const storyCount = await mongoose.connection.db.collection('stories').countDocuments();
    console.log(`\n✅ Stories collection exists with ${storyCount} documents`);
    
    if (storyCount > 0) {
      const sample = await mongoose.connection.db.collection('stories').findOne();
      console.log('\nSample story document:');
      console.log(JSON.stringify(sample, null, 2));
    }
    
    return true;
  } catch (error) {
    console.error('Error checking stories collection:', error.message);
    return false;
  }
};

// Main function
const main = async () => {
  console.log('=== Checking Database ===');
  
  const isConnected = await connectDB();
  if (!isConnected) {
    console.log('Failed to connect to MongoDB');
    process.exit(1);
  }
  
  await listCollections();
  await checkStoriesCollection();
  
  // Close connection
  await mongoose.connection.close();
  console.log('\nDatabase check completed');};

// Run the script
main().catch(console.error);
