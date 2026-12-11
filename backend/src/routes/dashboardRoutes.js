const express = require('express');
const router = express.Router();
const { getPool, isMySQLConnected, inMemoryStore } = require('../config/db');
const authMiddleware = require('../middleware/auth');

router.get('/', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const dateStr = req.query.date || new Date().toISOString().split('T')[0];

    let userTarget = 2000;
    let meals = [];
    let waterMl = 0;

    if (isMySQLConnected()) {
      const pool = getPool();

      // Get user target
      const [uRows] = await pool.query('SELECT calorie_target, name, weight_kg FROM users WHERE id = ?', [userId]);
      if (uRows.length > 0) {
        userTarget = uRows[0].calorie_target || 2000;
      }

      // Get meals
      const [mRows] = await pool.query('SELECT * FROM meals WHERE user_id = ? AND logged_at = ?', [userId, dateStr]);
      meals = mRows;

      // Get water
      const [wRows] = await pool.query('SELECT SUM(amount_ml) as total FROM water_logs WHERE user_id = ? AND logged_at = ?', [userId, dateStr]);
      waterMl = wRows[0].total || 0;
    } else {
      const user = inMemoryStore.users.find(u => u.id === userId);
      if (user) {
        userTarget = user.calorie_target || 2000;
      }
      meals = inMemoryStore.meals.filter(m => m.user_id === userId && m.logged_at === dateStr);
      waterMl = inMemoryStore.water_logs
        .filter(w => w.user_id === userId && w.logged_at === dateStr)
        .reduce((sum, w) => sum + w.amount_ml, 0);
    }

    const caloriesConsumed = meals.reduce((sum, m) => sum + Number(m.calories || 0), 0);
    const proteinConsumed = meals.reduce((sum, m) => sum + Number(m.protein_g || 0), 0);
    const carbsConsumed = meals.reduce((sum, m) => sum + Number(m.carbs_g || 0), 0);
    const fatConsumed = meals.reduce((sum, m) => sum + Number(m.fat_g || 0), 0);

    return res.json({
      success: true,
      date: dateStr,
      summary: {
        calorie_target: userTarget,
        calories_consumed: Math.round(caloriesConsumed),
        calories_remaining: Math.max(0, Math.round(userTarget - caloriesConsumed)),
        protein_g: Math.round(proteinConsumed),
        carbs_g: Math.round(carbsConsumed),
        fat_g: Math.round(fatConsumed),
        water_ml: waterMl,
        water_target_ml: 2500,
        logged_meals_count: meals.length,
      },
      meals
    });
  } catch (err) {
    console.error('Dashboard error:', err);
    res.status(500).json({ success: false, message: 'Server error loading dashboard.' });
  }
});

module.exports = router;
