import express from 'express';
import { Setting } from '../models/Setting.js';
import { authenticateUser } from '../middleware/auth.js';

const router = express.Router();

// GET: Fetch all settings
router.get('/', authenticateUser, async (req, res) => {
  try {
    const settings = await Setting.find();
    
    // Parse to key-value object
    const config = {};
    settings.forEach(s => {
      config[s.key] = s.value;
    });

    // Provide default if not set
    if (!config['overdue_threshold_days']) {
      config['overdue_threshold_days'] = '3';
    }

    return res.json(config);
  } catch (error) {
    console.error('Fetch settings error:', error);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

// POST: Update settings (Admin only)
router.post('/', authenticateUser, async (req, res) => {
  try {
    const { role } = req.user;
    if (role !== 'ADMIN') {
      return res.status(403).json({ error: 'Only administrators can update settings.' });
    }

    const updates = req.body; // Expected format: { key: value, ... }

    const results = [];
    for (const [key, value] of Object.entries(updates)) {
      const stringValue = String(value).trim();
      
      const setting = await Setting.findOneAndUpdate(
        { key },
        { value: stringValue },
        { new: true, upsert: true }
      );
      results.push(setting);
    }

    return res.json({ success: true, settings: results });
  } catch (error) {
    console.error('Update settings error:', error);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

export default router;
