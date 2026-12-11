const express = require('express');
const router = express.Router();
const { getPool, isMySQLConnected, inMemoryStore } = require('../config/db');
const authMiddleware = require('../middleware/auth');

// Get Logged Meals for User (by date)
router.get('/', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const dateStr = req.query.date || new Date().toISOString().split('T')[0];

    if (isMySQLConnected()) {
      const pool = getPool();
      const [rows] = await pool.query(
        'SELECT * FROM meals WHERE user_id = ? AND logged_at = ? ORDER BY id DESC',
        [userId, dateStr]
      );
      return res.json({ success: true, date: dateStr, meals: rows });
    } else {
      const meals = inMemoryStore.meals.filter(
        m => m.user_id === userId && m.logged_at === dateStr
      );
      return res.json({ success: true, date: dateStr, meals });
    }
  } catch (err) {
    console.error('Fetch meals error:', err);
    res.status(500).json({ success: false, message: 'Server error fetching meals.' });
  }
});

// Log a new Meal
router.post('/', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const { meal_type, food_name, calories, protein_g, carbs_g, fat_g, servings, date } = req.body;

    if (!meal_type || !food_name || calories === undefined) {
      return res.status(400).json({ success: false, message: 'Meal type, food name, and calories are required.' });
    }

    const logged_at = date || new Date().toISOString().split('T')[0];
    const servingsCount = Number(servings || 1);
    const totalCal = Number(calories) * servingsCount;
    const totalProtein = Number(protein_g || 0) * servingsCount;
    const totalCarbs = Number(carbs_g || 0) * servingsCount;
    const totalFat = Number(fat_g || 0) * servingsCount;

    if (isMySQLConnected()) {
      const pool = getPool();
      const [result] = await pool.query(
        'INSERT INTO meals (user_id, meal_type, food_name, calories, protein_g, carbs_g, fat_g, servings, logged_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [userId, meal_type, food_name, totalCal, totalProtein, totalCarbs, totalFat, servingsCount, logged_at]
      );
      return res.status(201).json({
        success: true,
        meal: {
          id: result.insertId,
          user_id: userId,
          meal_type,
          food_name,
          calories: totalCal,
          protein_g: totalProtein,
          carbs_g: totalCarbs,
          fat_g: totalFat,
          servings: servingsCount,
          logged_at
        }
      });
    } else {
      const newMeal = {
        id: inMemoryStore.meals.length + 1,
        user_id: userId,
        meal_type,
        food_name,
        calories: totalCal,
        protein_g: totalProtein,
        carbs_g: totalCarbs,
        fat_g: totalFat,
        servings: servingsCount,
        logged_at,
        created_at: new Date()
      };
      inMemoryStore.meals.push(newMeal);
      return res.status(201).json({ success: true, meal: newMeal });
    }
  } catch (err) {
    console.error('Log meal error:', err);
    res.status(500).json({ success: false, message: 'Server error logging meal.' });
  }
});

// Delete a Logged Meal
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const mealId = parseInt(req.params.id, 10);

    if (isMySQLConnected()) {
      const pool = getPool();
      const [result] = await pool.query('DELETE FROM meals WHERE id = ? AND user_id = ?', [mealId, userId]);
      if (result.affectedRows === 0) {
        return res.status(404).json({ success: false, message: 'Meal not found or access denied.' });
      }
      return res.json({ success: true, message: 'Meal deleted successfully.' });
    } else {
      const index = inMemoryStore.meals.findIndex(m => m.id === mealId && m.user_id === userId);
      if (index === -1) {
        return res.status(404).json({ success: false, message: 'Meal not found or access denied.' });
      }
      inMemoryStore.meals.splice(index, 1);
      return res.json({ success: true, message: 'Meal deleted successfully.' });
    }
  } catch (err) {
    console.error('Delete meal error:', err);
    res.status(500).json({ success: false, message: 'Server error deleting meal.' });
  }
});

module.exports = router;
