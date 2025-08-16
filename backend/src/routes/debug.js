import express from 'express';
import Job from '../jobs/Job.js';

const router = express.Router();

// Debug endpoint to check job count and data
router.get('/jobs-count', async (req, res) => {
  try {
    const count = await Job.countDocuments({});
    const jobs = await Job.find({}).limit(10).lean();
    
    res.json({
      success: true,
      count,
      sampleJobs: jobs.map(job => ({
        _id: job._id,
        title: job.title,
        company: job.company,
        status: job.status,
        createdAt: job.createdAt
      }))
    });
  } catch (error) {
    console.error('Debug error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching job count',
      error: error.message
    });
  }
});

export default router;
