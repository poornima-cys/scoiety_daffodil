import { verifyToken, COOKIE_NAME } from '../utils/auth.js';

export function authenticateUser(req, res, next) {
  const token = req.cookies[COOKIE_NAME];
  
  if (!token) {
    return res.status(401).json({ error: 'Unauthorized. Please sign in.' });
  }

  const user = verifyToken(token);
  if (!user) {
    return res.status(401).json({ error: 'Unauthorized. Invalid or expired session.' });
  }

  req.user = user;
  next();
}

export function authorizeAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Forbidden. Administrative clearance required.' });
  }
  next();
}
