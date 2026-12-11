const express = require('express');
const router = express.Router();
const { getPool, isMySQLConnected, inMemoryStore } = require('../config/db');
const authMiddleware = require('../middleware/auth');

// Get weight history
router.get('/', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;

    if (isMySQLConnected()) {
      const pool = getPool();
      const [rows] = await pool.query(
        'SELECT * FROM weight_logs WHERE user_id = ? ORDER BY logged_at ASC',
        [userId]
      );
      return res.json({ success: true, weight_logs: rows });
    } else {
      const logs = inMemoryStore.weight_logs
        .filter(w => w.user_id === userId)
        .sort((a, b) => new Date(a.logged_at) - new Date(b.logged_at));
      return res.json({ success: true, weight_logs: logs });
    }
  } catch (err) {
    console.error('Weight fetch error:', err);
    res.status(500).json({ success: false, message: 'Server error fetching weight history.' });
  }
});

// Log weight entry
router.post('/', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const { weight_kg, date } = req.body;
    if (!weight_kg) {
      return res.status(400).json({ success: false, message: 'Weight in kg is required.' });
    }

    const dateStr = date || new Date().toISOString().split('T')[0];

    if (isMySQLConnected()) {
      const pool = getPool();
      await pool.query(
        'INSERT INTO weight_logs (user_id, weight_kg, logged_at) VALUES (?, ?, ?)',
        [userId, weight_kg, dateStr]
      );
      await pool.query('UPDATE users SET weight_kg = ? WHERE id = ?', [weight_kg, userId]);
    } else {
      inMemoryStore.weight_logs.push({
        id: inMemoryStore.weight_logs.length + 1,
        user_id: userId,
        weight_kg: Number(weight_kg),
        logged_at: dateStr,
        created_at: new Date()
      });
      const user = inMemoryStore.users.find(u => u.id === userId);
      if (user) user.weight_kg = Number(weight_kg);
    }

    return res.status(201).json({ success: true, message: `Logged weight ${weight_kg}kg.` });
  } catch (err) {
    console.error('Weight log error:', err);
    res.status(500).json({ success: false, message: 'Server error logging weight.' });
  }
});

module.exports = router;
