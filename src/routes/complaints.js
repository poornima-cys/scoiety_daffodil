import express from 'express';
import { Complaint } from '../models/Complaint.js';
import { User } from '../models/User.js';
import { authenticateUser } from '../middleware/auth.js';
import { sendEmail } from '../utils/email.js';

const router = express.Router();

// Apply session verification middleware to all routes in this router
router.use(authenticateUser);

// GET: Fetch complaints list
router.get('/', async (req, res) => {
  try {
    const { role, id } = req.user;
    let complaints;

    if (role === 'ADMIN') {
      complaints = await Complaint.find()
        .populate('resident', 'name email')
        .sort({ createdAt: -1 });
    } else {
      complaints = await Complaint.find({ resident: id })
        .sort({ createdAt: -1 });
    }

    return res.json(complaints);
  } catch (error) {
    console.error('Fetch complaints error:', error);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

// POST: Create a new complaint (Resident only)
router.post('/', async (req, res) => {
  try {
    const { role, id, name, email } = req.user;
    
    if (role !== 'RESIDENT') {
      return res.status(403).json({ error: 'Only residents can file complaints.' });
    }

    const { title, description, category, photo } = req.body;

    if (!title || !description || !category) {
      return res.status(400).json({ error: 'Title, description, and category are required.' });
    }

    // Build the complaint with initial history log nested inside
    const complaint = new Complaint({
      title: title.trim(),
      description: description.trim(),
      category,
      photo: photo || null,
      resident: id,
      status: 'OPEN',
      priority: 'LOW',
      statusHistory: [{
        status: 'OPEN',
        note: 'Complaint submitted.',
        actorName: name
      }]
    });

    await complaint.save();

    // Trigger emails
    await sendEmail({
      to: email,
      subject: `Complaint Submitted: #${complaint._id.toString().substring(18)} - ${complaint.title}`,
      body: `Hello ${name},\n\nYour complaint has been successfully registered under Category: ${category}.\n\nComplaint Details:\n${description}\n\nWe will update you as soon as the administrator reviews it.\n\nBest regards,\nSociety Management Team`
    });

    await sendEmail({
      to: 'admin@society.com',
      subject: `🚨 New Maintenance Complaint Registered: #${complaint._id.toString().substring(18)}`,
      body: `A new complaint has been submitted by resident ${name}.\n\nTitle: ${complaint.title}\nCategory: ${category}\nDescription:\n${description}\n\nPlease log in to the admin panel to assign a priority and review this complaint.\n\nBest regards,\nAutomated System`
    });

    return res.status(201).json(complaint);
  } catch (error) {
    console.error('Create complaint error:', error);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

// GET: Fetch a single complaint details with populating and logs
router.get('/:id', async (req, res) => {
  try {
    const { id: userId, role } = req.user;
    const complaintId = req.params.id;

    const complaint = await Complaint.findById(complaintId)
      .populate('resident', 'name email');

    if (!complaint) {
      return res.status(404).json({ error: 'Complaint not found.' });
    }

    // Residents can only fetch their own complaints
    if (role === 'RESIDENT' && complaint.resident._id.toString() !== userId) {
      return res.status(403).json({ error: 'Forbidden.' });
    }

    // Mongoose history log should be sorted newest first in the client presentation
    const sortedHistory = [...complaint.statusHistory].sort((a, b) => b.createdAt - a.createdAt);
    
    // Create a plain object to customize history output order
    const result = complaint.toObject();
    result.statusHistory = sortedHistory;

    return res.json(result);
  } catch (error) {
    console.error('Get complaint detail error:', error);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

// PATCH: Update complaint workflow (Admin only)
router.patch('/:id', async (req, res) => {
  try {
    const { role, name } = req.user;

    if (role !== 'ADMIN') {
      return res.status(403).json({ error: 'Only administrators can update complaints.' });
    }

    const complaintId = req.params.id;
    const { status, priority, note } = req.body;

    const complaint = await Complaint.findById(complaintId)
      .populate('resident', 'name email');

    if (!complaint) {
      return res.status(404).json({ error: 'Complaint not found.' });
    }

    const previousStatus = complaint.status;
    const isStatusChanged = status && status !== previousStatus;

    if (status) complaint.status = status;
    if (priority) complaint.priority = priority;

    if (isStatusChanged) {
      complaint.statusHistory.push({
        status,
        note: note || `Status updated from ${previousStatus} to ${status}.`,
        actorName: name
      });
    } else if (note) {
      // If priority changed or comment was just added without status shift
      complaint.statusHistory.push({
        status: complaint.status,
        note,
        actorName: name
      });
    }

    await complaint.save();

    // Trigger update alert email to resident
    if (isStatusChanged) {
      await sendEmail({
        to: complaint.resident.email,
        subject: `Update on Complaint #${complaint._id.toString().substring(18)}: Status is now ${status}`,
        body: `Hello ${complaint.resident.name},\n\nYour complaint "${complaint.title}" (ID: #${complaint._id.toString().substring(18)}) has been updated by the administrator.\n\nNew Status: ${status}\nUpdate Note:\n${note || 'Status updated.'}\n\nYou can log in to your dashboard to view the full tracking log.\n\nBest regards,\nSociety Management Team`
      });
    }

    return res.json(complaint);
  } catch (error) {
    console.error('Update complaint error:', error);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

export default router;
