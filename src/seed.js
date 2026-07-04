import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import connectDB from './config/db.js';
import User from './models/User.js';
import Complaint from './models/Complaint.js';
import Notice from './models/Notice.js';
import Setting from './models/Setting.js';
import SentEmailLog from './models/SentEmailLog.js';

async function seed() {
  try {
    // 1. Connect to MongoDB
    await connectDB();
    console.log('--- START SEEDING ---');

    // 2. Clear existing collections
    console.log('Clearing old collections...');
    await User.deleteMany({});
    await Complaint.deleteMany({});
    await Notice.deleteMany({});
    await Setting.deleteMany({});
    await SentEmailLog.deleteMany({});

    // 3. Hash passwords
    const adminPasswordHash = await bcrypt.hash('admin123', 10);
    const residentPasswordHash = await bcrypt.hash('resident123', 10);

    // 4. Create Admin User
    const admin = await User.create({
      name: 'Super Admin',
      email: 'admin@society.com',
      password: adminPasswordHash,
      role: 'ADMIN'
    });
    console.log('Created Admin user: admin@society.com / admin123');

    // 5. Create Resident User
    const resident = await User.create({
      name: 'John Doe (Block B-402)',
      email: 'resident@society.com',
      password: residentPasswordHash,
      role: 'RESIDENT'
    });
    console.log('Created Resident user: resident@society.com / resident123');

    // 6. Create Default Configurations
    await Setting.create({
      key: 'overdue_threshold_days',
      value: '3'
    });
    console.log('Set default overdue threshold settings to: 3 days');

    // 7. Create Notices
    await Notice.create({
      title: '🚨 Annual Water Tank Cleaning Schedule',
      content: 'Please note that the main water tanks will be cleaned on Saturday, 10th July from 9:00 AM to 5:00 PM. Water supply will be unavailable during this period. Please store sufficient water.',
      isImportant: true,
      author: admin._id
    });
    
    await Notice.create({
      title: 'Clubhouse Gym Timings Updated',
      content: 'The Clubhouse Gym timings have been revised. The gym will now be open from 6:00 AM to 10:00 PM daily. Please follow safety guidelines and carry a towel.',
      isImportant: false,
      author: admin._id
    });
    console.log('Created demo notices (one pinned important notice).');

    // 8. Create Demo Complaints
    // Complaint 1: OPEN (filed 4 days ago - will trigger overdue if threshold is 3 days!)
    await Complaint.create({
      title: 'Water Seepage in Bathroom ceiling',
      description: 'There is water continuously dripping from the bathroom ceiling. It looks like seepage from the flat above ours (B-502). Please check and resolve.',
      category: 'Plumbing',
      status: 'OPEN',
      priority: 'MEDIUM',
      resident: resident._id,
      statusHistory: [{
        status: 'OPEN',
        note: 'Complaint submitted by resident.',
        actorName: resident.name,
        createdAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000)
      }],
      createdAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
      updatedAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000)
    });

    // Complaint 2: IN_PROGRESS
    await Complaint.create({
      title: 'Flickering corridor lights in Block B',
      description: 'The lights near the elevators on the 4th floor of Block B have been flickering constantly since yesterday. It is creating visibility issues at night.',
      category: 'Electrical',
      status: 'IN_PROGRESS',
      priority: 'LOW',
      resident: resident._id,
      statusHistory: [
        {
          status: 'OPEN',
          note: 'Complaint filed by resident.',
          actorName: resident.name,
          createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000)
        },
        {
          status: 'IN_PROGRESS',
          note: 'Electrician has been assigned. Scheduled to inspect today afternoon.',
          actorName: admin.name,
          createdAt: new Date()
        }
      ]
    });
    
    console.log('Created demo complaints in different lifecycle stages with history logs.');
    console.log('--- SEEDING COMPLETED SUCCESSFULLY ---');
    process.exit(0);
  } catch (error) {
    console.error('Seeding process failed:', error);
    process.exit(1);
  }
}

seed();
