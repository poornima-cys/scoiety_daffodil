import express from 'express';
import { SentEmailLog } from '../models/SentEmailLog.js';
import { authenticateUser } from '../middleware/auth.js';

const router = express.Router();

// GET: Fetch simulated email outbox logs
router.get('/', authenticateUser, async (req, res) => {
  try {
    const emails = await SentEmailLog.find()
      .sort({ sentAt: -1 });

    return res.json(emails);
  } catch (error) {
    console.error('Fetch simulated emails error:', error);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

export default router;
