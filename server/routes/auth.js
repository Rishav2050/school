const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');
const { verifyToken } = require('../middleware/auth');

// Register Admin (open registration for setup or for seeding)
router.post('/register', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ message: 'Username and password are required' });
  }

  try {
    // Check if admin already exists
    const checkSql = 'SELECT username FROM admins WHERE username = :username';
    const checkRes = await db.execute(checkSql, { username });
    if (checkRes.rows.length > 0) {
      return res.status(400).json({ message: 'Admin username already exists' });
    }

    const id = uuidv4();
    const passwordHash = await bcrypt.hash(password, 10);
    const createdAt = new Date().toISOString();

    const insertSql = `
      INSERT INTO admins (id, username, password_hash, created_at)
      VALUES (:id, :username, :password_hash, :created_at)
    `;
    
    await db.execute(insertSql, {
      id,
      username,
      password_hash: passwordHash,
      created_at: createdAt
    }, { autoCommit: true });

    return res.status(201).json({ message: 'Admin registered successfully', adminId: id });
  } catch (err) {
    console.error('Error during admin registration:', err);
    return res.status(500).json({ message: 'Internal server error during registration' });
  }
});

// Login for Admin, Teacher, and Student
router.post('/login', async (req, res) => {
  const { usernameOrEmail, password, role } = req.body;
  if (!usernameOrEmail || !password || !role) {
    return res.status(400).json({ message: 'All credentials (username/email, password, and role) are required' });
  }

  try {
    let user = null;
    let sql = '';
    let binds = {};

    if (role === 'admin') {
      sql = 'SELECT id, username, password_hash FROM admins WHERE username = :username';
      binds = { username: usernameOrEmail };
    } else if (role === 'teacher') {
      sql = 'SELECT id, name, email, password_hash FROM teachers WHERE email = :email';
      binds = { email: usernameOrEmail };
    } else if (role === 'student') {
      sql = 'SELECT id, name, email, password_hash FROM students WHERE email = :email';
      binds = { email: usernameOrEmail };
    } else {
      return res.status(400).json({ message: 'Invalid role' });
    }

    const result = await db.execute(sql, binds);
    if (result.rows.length === 0) {
      return res.status(401).json({ message: 'User not found' });
    }

    user = result.rows[0];
    
    // Compare password
    const isMatch = await bcrypt.compare(password, user.PASSWORD_HASH);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Generate JWT
    const payload = {
      id: user.ID,
      role: role,
      name: role === 'admin' ? user.USERNAME : user.NAME,
      email: role === 'admin' ? user.USERNAME : user.EMAIL
    };

    const token = jwt.sign(
      payload,
      process.env.JWT_SECRET || 'supersecretwabisabikey123',
      { expiresIn: '24h' }
    );

    return res.json({
      token,
      user: {
        id: user.ID,
        name: role === 'admin' ? user.USERNAME : user.NAME,
        email: role === 'admin' ? user.USERNAME : user.EMAIL,
        role: role
      }
    });
  } catch (err) {
    console.error('Error during login:', err);
    return res.status(500).json({ message: 'Internal server error during login' });
  }
});

// Get user profile
router.get('/me', verifyToken, async (req, res) => {
  const { id, role } = req.user;
  try {
    let sql = '';
    let binds = { id };
    
    if (role === 'admin') {
      sql = 'SELECT id, username FROM admins WHERE id = :id';
    } else if (role === 'teacher') {
      sql = 'SELECT id, name, email, phone, qualification, join_date, subjects FROM teachers WHERE id = :id';
    } else if (role === 'student') {
      sql = 'SELECT id, name, email, phone, grade, address, parent_contact, enrollment_date FROM students WHERE id = :id';
    } else {
      return res.status(400).json({ message: 'Invalid role' });
    }

    const result = await db.execute(sql, binds);
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'User profile not found' });
    }

    const profile = result.rows[0];
    return res.json({
      id: profile.ID,
      name: role === 'admin' ? profile.USERNAME : profile.NAME,
      email: role === 'admin' ? profile.USERNAME : profile.EMAIL,
      role: role,
      details: profile
    });
  } catch (err) {
    console.error('Error fetching user profile:', err);
    return res.status(500).json({ message: 'Internal server error fetching profile' });
  }
});

module.exports = router;
