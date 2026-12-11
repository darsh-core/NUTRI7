const express = require('express');
const router = express.Router();
const { getPool, isMySQLConnected, inMemoryStore } = require('../config/db');
const authMiddleware = require('../middleware/auth');

// Get 7-Day Meal Plans
router.get('/', async (req, res) => {
  try {
    const dayNumber = req.query.day ? parseInt(req.query.day, 10) : null;

    if (isMySQLConnected()) {
      const pool = getPool();
      let sql = 'SELECT * FROM meal_plans';
      let params = [];
      if (dayNumber) {
        sql += ' WHERE day_number = ?';
        params = [dayNumber];
      }
      sql += ' ORDER BY day_number ASC, FIELD(meal_type, "Breakfast", "Lunch", "Dinner", "Snack")';
      const [rows] = await pool.query(sql, params);
      return res.json({ success: true, meal_plans: rows });
    } else {
      let result = inMemoryStore.meal_plans;
      if (dayNumber) {
        result = result.filter(m => m.day_number === dayNumber);
      }
      return res.json({ success: true, meal_plans: result });
    }
  } catch (err) {
    console.error('Fetch meal plans error:', err);
    res.status(500).json({ success: false, message: 'Server error fetching 7-day meal plans.' });
  }
});

// Import entire Plan Day to Today's User Meal Log
router.post('/log-day', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const { day_number, date } = req.body;
    if (!day_number) {
      return res.status(400).json({ success: false, message: 'Day number is required.' });
    }

    const targetDate = date || new Date().toISOString().split('T')[0];

    if (isMySQLConnected()) {
      const pool = getPool();
      const [plans] = await pool.query('SELECT * FROM meal_plans WHERE day_number = ?', [day_number]);
      if (plans.length === 0) {
        return res.status(404).json({ success: false, message: 'Meal plan day not found.' });
      }

      for (const p of plans) {
        await pool.query(
          'INSERT INTO meals (user_id, meal_type, food_name, calories, protein_g, carbs_g, fat_g, servings, logged_at) VALUES (?, ?, ?, ?, ?, ?, ?, 1.0, ?)',
          [userId, p.meal_type, p.food_name, p.calories, p.protein_g, p.carbs_g, p.fat_g, targetDate]
        );
      }
      return res.json({ success: true, message: `Successfully logged ${plans.length} meals from Day ${day_number} to ${targetDate}.` });
    } else {
      const plans = inMemoryStore.meal_plans.filter(m => m.day_number === parseInt(day_number, 10));
      if (plans.length === 0) {
        return res.status(404).json({ success: false, message: 'Meal plan day not found.' });
      }

      plans.forEach(p => {
        inMemoryStore.meals.push({
          id: inMemoryStore.meals.length + 1,
          user_id: userId,
          meal_type: p.meal_type,
          food_name: p.food_name,
          calories: p.calories,
          protein_g: p.protein_g,
          carbs_g: p.carbs_g,
          fat_g: p.fat_g,
          servings: 1.0,
          logged_at: targetDate,
          created_at: new Date()
        });
      });

      return res.json({ success: true, message: `Successfully logged ${plans.length} meals from Day ${day_number} to ${targetDate}.` });
    }
  } catch (err) {
    console.error('Log plan day error:', err);
    res.status(500).json({ success: false, message: 'Server error logging meal plan day.' });
  }
});

module.exports = router;
