import express from 'express';
import { Notice } from '../models/Notice.js';
import { User } from '../models/User.js';
import { authenticateUser } from '../middleware/auth.js';
import { sendEmail } from '../utils/email.js';

const router = express.Router();

// GET: Fetch all notices (accessible to authenticated users)
router.get('/', authenticateUser, async (req, res) => {
  try {
    const notices = await Notice.find()
      .populate('author', 'name')
      .sort({ isImportant: -1, createdAt: -1 });

    return res.json(notices);
  } catch (error) {
    console.error('Fetch notices error:', error);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

// POST: Create a new notice (Admin only)
router.post('/', authenticateUser, async (req, res) => {
  try {
    const { role, id, name } = req.user;
    
    if (role !== 'ADMIN') {
      return res.status(403).json({ error: 'Only administrators can post notices.' });
    }

    const { title, content, isImportant } = req.body;

    if (!title || !content) {
      return res.status(400).json({ error: 'Title and content are required.' });
    }

    const notice = await Notice.create({
      title: title.trim(),
      content: content.trim(),
      isImportant: !!isImportant,
      author: id
    });

    // Broadcast email notification to all residents if flagged as important
    if (isImportant) {
      const residents = await User.find({ role: 'RESIDENT' }, 'email name');
      
      for (const resident of residents) {
        await sendEmail({
          to: resident.email,
          subject: `📢 IMPORTANT NOTICE: ${title}`,
          body: `Hello ${resident.name},\n\nAn important notice has been posted on the Society Notice Board by the administration:\n\n---\n\nTitle: ${title}\n\n${content}\n\n---\n\nPlease check the notice board in your dashboard for details.\n\nBest regards,\nSociety Management Team`
        });
      }
    }

    return res.status(201).json(notice);
  } catch (error) {
    console.error('Create notice error:', error);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

export default router;
