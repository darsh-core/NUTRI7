const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { getPool, isMySQLConnected, inMemoryStore } = require('../config/db');
const authMiddleware = require('../middleware/auth');

const JWT_SECRET = process.env.JWT_SECRET || 'nutri7_super_secret_jwt_key_2026';

// Register User
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, height_cm, weight_kg, calorie_target, goal } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Name, email, and password are required.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    if (isMySQLConnected()) {
      const pool = getPool();
      const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
      if (existing.length > 0) {
        return res.status(400).json({ success: false, message: 'User with this email already exists.' });
      }

      const [result] = await pool.query(
        'INSERT INTO users (name, email, password, height_cm, weight_kg, calorie_target, goal) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [name, email, hashedPassword, height_cm || 170, weight_kg || 70, calorie_target || 2000, goal || 'Weight Maintenance']
      );

      const userId = result.insertId;
      const token = jwt.sign({ id: userId, email, name }, JWT_SECRET, { expiresIn: '7d' });

      return res.status(201).json({
        success: true,
        token,
        user: { id: userId, name, email, height_cm: height_cm || 170, weight_kg: weight_kg || 70, calorie_target: calorie_target || 2000, goal: goal || 'Weight Maintenance' }
      });
    } else {
      // In-Memory Fallback
      const existingUser = inMemoryStore.users.find(u => u.email === email);
      if (existingUser) {
        return res.status(400).json({ success: false, message: 'User with this email already exists.' });
      }

      const newUser = {
        id: inMemoryStore.users.length + 1,
        name,
        email,
        password: hashedPassword,
        height_cm: height_cm || 170,
        weight_kg: weight_kg || 70,
        calorie_target: calorie_target || 2000,
        goal: goal || 'Weight Maintenance',
        created_at: new Date()
      };

      inMemoryStore.users.push(newUser);
      const token = jwt.sign({ id: newUser.id, email: newUser.email, name: newUser.name }, JWT_SECRET, { expiresIn: '7d' });

      return res.status(201).json({
        success: true,
        token,
        user: { id: newUser.id, name: newUser.name, email: newUser.email, height_cm: newUser.height_cm, weight_kg: newUser.weight_kg, calorie_target: newUser.calorie_target, goal: newUser.goal }
      });
    }
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ success: false, message: 'Server error during registration.' });
  }
});

// Login User
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    if (isMySQLConnected()) {
      const pool = getPool();
      const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
      if (rows.length === 0) {
        return res.status(400).json({ success: false, message: 'Invalid credentials.' });
      }

      const user = rows[0];
      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return res.status(400).json({ success: false, message: 'Invalid credentials.' });
      }

      const token = jwt.sign({ id: user.id, email: user.email, name: user.name }, JWT_SECRET, { expiresIn: '7d' });
      return res.json({
        success: true,
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          height_cm: user.height_cm,
          weight_kg: user.weight_kg,
          calorie_target: user.calorie_target,
          goal: user.goal
        }
      });
    } else {
      // In-Memory Fallback
      const user = inMemoryStore.users.find(u => u.email === email);
      if (!user) {
        return res.status(400).json({ success: false, message: 'Invalid credentials.' });
      }

      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return res.status(400).json({ success: false, message: 'Invalid credentials.' });
      }

      const token = jwt.sign({ id: user.id, email: user.email, name: user.name }, JWT_SECRET, { expiresIn: '7d' });
      return res.json({
        success: true,
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          height_cm: user.height_cm,
          weight_kg: user.weight_kg,
          calorie_target: user.calorie_target,
          goal: user.goal
        }
      });
    }
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ success: false, message: 'Server error during login.' });
  }
});

// Get Current User Profile
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    if (isMySQLConnected()) {
      const pool = getPool();
      const [rows] = await pool.query('SELECT id, name, email, height_cm, weight_kg, calorie_target, goal, created_at FROM users WHERE id = ?', [userId]);
      if (rows.length === 0) {
        return res.status(404).json({ success: false, message: 'User not found.' });
      }
      return res.json({ success: true, user: rows[0] });
    } else {
      const user = inMemoryStore.users.find(u => u.id === userId);
      if (!user) {
        return res.status(404).json({ success: false, message: 'User not found.' });
      }
      const { password, ...userWithoutPassword } = user;
      return res.json({ success: true, user: userWithoutPassword });
    }
  } catch (err) {
    console.error('Profile fetch error:', err);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// Update Profile
router.put('/profile', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const { height_cm, weight_kg, calorie_target, goal } = req.body;

    if (isMySQLConnected()) {
      const pool = getPool();
      await pool.query(
        'UPDATE users SET height_cm = ?, weight_kg = ?, calorie_target = ?, goal = ? WHERE id = ?',
        [height_cm, weight_kg, calorie_target, goal, userId]
      );
      const [rows] = await pool.query('SELECT id, name, email, height_cm, weight_kg, calorie_target, goal FROM users WHERE id = ?', [userId]);
      return res.json({ success: true, user: rows[0] });
    } else {
      const userIndex = inMemoryStore.users.findIndex(u => u.id === userId);
      if (userIndex === -1) {
        return res.status(404).json({ success: false, message: 'User not found.' });
      }
      inMemoryStore.users[userIndex] = {
        ...inMemoryStore.users[userIndex],
        height_cm: height_cm ?? inMemoryStore.users[userIndex].height_cm,
        weight_kg: weight_kg ?? inMemoryStore.users[userIndex].weight_kg,
        calorie_target: calorie_target ?? inMemoryStore.users[userIndex].calorie_target,
        goal: goal ?? inMemoryStore.users[userIndex].goal,
      };
      const { password, ...userWithoutPassword } = inMemoryStore.users[userIndex];
      return res.json({ success: true, user: userWithoutPassword });
    }
  } catch (err) {
    console.error('Update profile error:', err);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

module.exports = router;
