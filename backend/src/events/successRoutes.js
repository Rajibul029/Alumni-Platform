const express = require('express');
const SuccessStory = require('./SuccessStory');
const authenticateJWT = require('../auth/middleware');
const { requireRole } = require('../auth/roles');
const router = express.Router();

router.use(authenticateJWT);

// Create success story
router.post('/', async (req, res) => {
  try {
    const story = new SuccessStory(req.body);
    await story.save();
    res.status(201).json(story);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Get all stories
router.get('/', async (req, res) => {
  try {
    const stories = await SuccessStory.find().populate('alumni', 'name email');
    res.json(stories);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Get story by ID
router.get('/:id', async (req, res) => {
  try {
    const story = await SuccessStory.findById(req.params.id).populate('alumni', 'name email');
    if (!story) return res.status(404).json({ message: 'Story not found' });
    res.json(story);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Update story (e.g., approve)
router.put('/:id', requireRole('admin'), async (req, res) => {
  try {
    const story = await SuccessStory.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!story) return res.status(404).json({ message: 'Story not found' });
    res.json(story);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Delete story
router.delete('/:id', async (req, res) => {
  try {
    await SuccessStory.findByIdAndDelete(req.params.id);
    res.json({ message: 'Story deleted' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
