import express from 'express';
import cookieParser from 'cookie-parser';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import connectDB from './config/db.js';
import { verifyToken, COOKIE_NAME } from './utils/auth.js';

// Import routers
import authRouter from './routes/auth.js';
import complaintsRouter from './routes/complaints.js';
import noticesRouter from './routes/notices.js';
import settingsRouter from './routes/settings.js';
import emailsRouter from './routes/emails.js';

// Load environmental variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Resolve ESM directory paths
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Middleware configurations
app.use(express.json({ limit: '12mb' })); // Support base64 compressed uploads
app.use(express.urlencoded({ extended: true, limit: '12mb' }));
app.use(cookieParser());

// Connect to MongoDB database
connectDB();

// Mount API endpoints
app.use('/api/auth', authRouter);
app.use('/api/complaints', complaintsRouter);
app.use('/api/notices', noticesRouter);
app.use('/api/settings', settingsRouter);
app.use('/api/dev/emails', emailsRouter);

// Set up server-side redirects for clean URL routing
app.get('/', (req, res) => {
  const token = req.cookies[COOKIE_NAME];
  if (!token) return res.redirect('/login');
  
  const user = verifyToken(token);
  if (!user) return res.redirect('/login');
  
  if (user.role === 'ADMIN') {
    return res.redirect('/admin');
  } else {
    return res.redirect('/resident');
  }
});

app.get('/login', (req, res) => {
  const token = req.cookies[COOKIE_NAME];
  if (token && verifyToken(token)) {
    return res.redirect('/');
  }
  res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

app.get('/register', (req, res) => {
  const token = req.cookies[COOKIE_NAME];
  if (token && verifyToken(token)) {
    return res.redirect('/');
  }
  res.sendFile(path.join(__dirname, 'public', 'register.html'));
});

app.get('/resident', (req, res) => {
  const token = req.cookies[COOKIE_NAME];
  if (!token) return res.redirect('/login');
  
  const user = verifyToken(token);
  if (!user || user.role !== 'RESIDENT') {
    return res.redirect('/login');
  }
  
  res.sendFile(path.join(__dirname, 'public', 'resident.html'));
});

app.get('/admin', (req, res) => {
  const token = req.cookies[COOKIE_NAME];
  if (!token) return res.redirect('/login');
  
  const user = verifyToken(token);
  if (!user || user.role !== 'ADMIN') {
    return res.redirect('/login');
  }
  
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

app.get('/notices', (req, res) => {
  const token = req.cookies[COOKIE_NAME];
  if (!token) return res.redirect('/login');
  
  res.sendFile(path.join(__dirname, 'public', 'notices.html'));
});

app.get('/dev/emails', (req, res) => {
  const token = req.cookies[COOKIE_NAME];
  if (!token) return res.redirect('/login');
  
  res.sendFile(path.join(__dirname, 'public', 'emails.html'));
});

// Boot Express server
app.listen(PORT, () => {
  console.log(`Server launched successfully at http://localhost:${PORT}`);
});
