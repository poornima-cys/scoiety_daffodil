import express from 'express';
import { User } from '../models/User.js';
import { hashPassword, comparePassword, setAuthCookie, clearAuthCookie, verifyToken, COOKIE_NAME } from '../utils/auth.js';

const router = express.Router();

// POST: Register a new Resident
router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }

    const cleanEmail = email.toLowerCase().trim();

    // Check if user already exists
    const existingUser = await User.findOne({ email: cleanEmail });
    if (existingUser) {
      return res.status(400).json({ error: 'An account with this email already exists.' });
    }

    // Create resident
    const hashedPassword = await hashPassword(password);
    const user = await User.create({
      name: name.trim(),
      email: cleanEmail,
      password: hashedPassword,
      role: 'RESIDENT' // Default role
    });

    // Auto-login
    setAuthCookie(res, user);

    return res.status(201).json({
      success: true,
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        role: user.role
      }
    });
  } catch (error) {
    console.error('Registration API error:', error);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

// POST: Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    const isMatch = await comparePassword(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    // Set JWT Cookie
    setAuthCookie(res, user);

    return res.json({
      success: true,
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        role: user.role
      }
    });
  } catch (error) {
    console.error('Login API error:', error);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

// POST: Logout
router.post('/logout', (req, res) => {
  try {
    clearAuthCookie(res);
    return res.json({ success: true, message: 'Logged out successfully.' });
  } catch (error) {
    console.error('Logout API error:', error);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

// GET: Check session status (Me)
router.get('/me', (req, res) => {
  try {
    const token = req.cookies[COOKIE_NAME];
    if (!token) {
      return res.json({ authenticated: false });
    }

    const user = verifyToken(token);
    if (!user) {
      return res.json({ authenticated: false });
    }

    return res.json({ authenticated: true, user });
  } catch (error) {
    console.error('Me check API error:', error);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

export default router;
