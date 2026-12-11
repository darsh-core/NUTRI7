const express = require('express');
const router = express.Router();
const { getPool, isMySQLConnected, inMemoryStore } = require('../config/db');
const authMiddleware = require('../middleware/auth');

// Get total water intake for a specific date
router.get('/', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const dateStr = req.query.date || new Date().toISOString().split('T')[0];

    if (isMySQLConnected()) {
      const pool = getPool();
      const [rows] = await pool.query(
        'SELECT SUM(amount_ml) AS total_water_ml FROM water_logs WHERE user_id = ? AND logged_at = ?',
        [userId, dateStr]
      );
      const total = rows[0].total_water_ml || 0;
      return res.json({ success: true, date: dateStr, total_water_ml: total });
    } else {
      const logs = inMemoryStore.water_logs.filter(w => w.user_id === userId && w.logged_at === dateStr);
      const total = logs.reduce((sum, w) => sum + w.amount_ml, 0);
      return res.json({ success: true, date: dateStr, total_water_ml: total });
    }
  } catch (err) {
    console.error('Water fetch error:', err);
    res.status(500).json({ success: false, message: 'Server error fetching water log.' });
  }
});

// Add water log entry
router.post('/', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const { amount_ml, date } = req.body;
    if (!amount_ml) {
      return res.status(400).json({ success: false, message: 'Amount in ml is required.' });
    }

    const dateStr = date || new Date().toISOString().split('T')[0];

    if (isMySQLConnected()) {
      const pool = getPool();
      await pool.query(
        'INSERT INTO water_logs (user_id, amount_ml, logged_at) VALUES (?, ?, ?)',
        [userId, amount_ml, dateStr]
      );
    } else {
      inMemoryStore.water_logs.push({
        id: inMemoryStore.water_logs.length + 1,
        user_id: userId,
        amount_ml: Number(amount_ml),
        logged_at: dateStr,
        created_at: new Date()
      });
    }

    return res.status(201).json({ success: true, message: `Added ${amount_ml}ml water.` });
  } catch (err) {
    console.error('Water log error:', err);
    res.status(500).json({ success: false, message: 'Server error logging water.' });
  }
});

module.exports = router;
