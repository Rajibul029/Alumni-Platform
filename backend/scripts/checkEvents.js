import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Event from '../src/events/Event.js';

// Load environment variables
dotenv.config();

// MongoDB connection string - use the same as in your main application
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/alumni-platform';

async function checkEvents() {
  try {
    // Connect to MongoDB
    console.log('Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('Connected to MongoDB');

    // Count total events
    const totalEvents = await Event.countDocuments({});
    console.log(`Total events in database: ${totalEvents}`);

    if (totalEvents > 0) {
      // Get sample events
      const sampleEvents = await Event.find({}).limit(5);
      console.log('Sample events:', JSON.stringify(sampleEvents, null, 2));
    } else {
      console.log('No events found in the database.');
    }

    // Check if there are any future events
    const futureEvents = await Event.find({
      startDate: { $gte: new Date() }
    });
    console.log(`\nFuture events: ${futureEvents.length}`);

    // Check if there are any past events
    const pastEvents = await Event.find({
      startDate: { $lt: new Date() }
    });
    console.log(`Past events: ${pastEvents.length}`);

    process.exit(0);
  } catch (error) {
    console.error('Error checking events:', error);
    process.exit(1);
  }
}

checkEvents();
