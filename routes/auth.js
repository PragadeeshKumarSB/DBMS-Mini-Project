const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../database');

const JWT_SECRET = process.env.JWT_SECRET || 'sims_secret_key_2024_pragadeesh';

// Register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'All fields are required' });
    }

    const existing = db.get('users').find({ email }).value();
    if (existing) {
      return res.status(409).json({ success: false, message: 'Email already registered' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const newUser = {
      id: Date.now(),
      name,
      email,
      password: hashedPassword,
      role: role || 'admin',
      created_at: new Date().toISOString()
    };

    db.get('users').push(newUser).write();

    const token = jwt.sign({ id: newUser.id, email, role: newUser.role }, JWT_SECRET, { expiresIn: '7d' });

    // Log activity
    db.get('activity_log').push({
      id: Date.now() + 1,
      user_id: newUser.id,
      user_name: newUser.name,
      action: 'REGISTER',
      target: 'User',
      details: `New admin registered: ${name}`,
      timestamp: new Date().toISOString()
    }).write();

    res.json({ success: true, token, user: { id: newUser.id, name, email, role: newUser.role } });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password required' });
    }

    const user = db.get('users').find({ email }).value();
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    // Update last login
    db.get('users').find({ id: user.id }).assign({ last_login: new Date().toISOString() }).write();

    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });

    // Log
    db.get('activity_log').push({
      id: Date.now(),
      user_id: user.id,
      user_name: user.name,
      action: 'LOGIN',
      target: 'User',
      details: `Login: ${user.name}`,
      timestamp: new Date().toISOString()
    }).write();

    res.json({
      success: true,
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
});

// Get profile
router.get('/profile', require('../middleware/auth'), (req, res) => {
  const user = db.get('users').find({ id: req.user.id }).value();
  if (!user) return res.status(404).json({ success: false, message: 'User not found' });
  const { password, ...safeUser } = user;
  res.json({ success: true, user: safeUser });
});

module.exports = router;
