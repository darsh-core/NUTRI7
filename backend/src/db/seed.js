const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

async function seed() {
  console.log('🌱 Starting DB seeding...');
  try {
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '3306', 10),
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      multipleStatements: true
    });

    const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
    await connection.query(schemaSql);
    console.log('✅ Tables created/verified successfully.');

    await connection.query('USE nutri7_db;');

    // Seed Food Items
    const foods = [
      ['Whole Wheat Chapati / Roti', 'Home / Traditional', 290, 9.5, 55, 3.5, 100, 'g', 'Indian Breads'],
      ['Multi-grain Roti', 'Home / Traditional', 275, 11, 52, 3, 100, 'g', 'Indian Breads'],
      ['Plain Paratha', 'Home / Traditional', 340, 8, 50, 12, 100, 'g', 'Indian Breads'],
      ['Aloo Paratha', 'Home / Traditional', 310, 7, 52, 9, 100, 'g', 'Indian Breads'],
      ['Plain Naan', 'Restaurant', 315, 9, 56, 6, 100, 'g', 'Indian Breads'],
      ['Idli (Steamed Rice Cake)', 'South Indian', 140, 4.5, 28, 0.8, 100, 'g', 'Breakfast'],
      ['Plain Dosa', 'South Indian', 220, 5, 38, 6, 100, 'g', 'Breakfast'],
      ['Masala Dosa', 'South Indian', 260, 6, 42, 8, 100, 'g', 'Breakfast'],
      ['Yellow Dal Tadka', 'Home / Cooked', 130, 7, 20, 3, 100, 'g', 'Lentils'],
      ['Dal Makhani', 'Home / Cooked', 175, 6.5, 18, 9, 100, 'g', 'Lentils'],
      ['Paneer Butter Masala', 'Home / Cooked', 240, 10, 8, 19, 100, 'g', 'Curry'],
      ['Fresh Cottage Cheese (Paneer)', 'Dairy', 265, 18, 3, 20, 100, 'g', 'Dairy'],
      ['Chicken Curry', 'Home / Cooked', 185, 22, 5, 9, 100, 'g', 'Curry'],
      ['Chicken Biryani', 'Classic', 210, 14, 28, 6, 100, 'g', 'Rice Dishes'],
      ['Oatmeal with Berries', 'Quaker', 250, 8, 45, 4, 100, 'g', 'Breakfast'],
      ['Grilled Chicken Breast', 'Fresh', 165, 31, 0, 3.6, 100, 'g', 'Poultry'],
      ['Steamed White Rice', 'Basmati', 130, 2.7, 28, 0.3, 100, 'g', 'Grains'],
      ['Steamed Brown Rice', 'Whole Grain', 112, 2.6, 24, 0.9, 100, 'g', 'Grains'],
      ['Avocado Salad', 'Homemade', 160, 2, 9, 15, 100, 'g', 'Salad'],
      ['Greek Yogurt', 'Plain Low Fat', 73, 10, 3.8, 1.9, 100, 'g', 'Dairy'],
      ['Salmon Fillet', 'Atlantic', 208, 20, 0, 13, 100, 'g', 'Fish'],
      ['Boiled Egg', 'Whole Large', 155, 13, 1.1, 11, 100, 'g', 'Eggs'],
      ['Banana', 'Fresh', 89, 1.1, 23, 0.3, 100, 'g', 'Fruit']
    ];

    const [existingFoods] = await connection.query('SELECT COUNT(*) as count FROM food_items');
    if (existingFoods[0].count === 0) {
      await connection.query(
        'INSERT INTO food_items (name, brand, calories, protein_g, carbs_g, fat_g, serving_size, serving_unit, category) VALUES ?',
        [foods]
      );
      console.log('✅ Food items (including Chapati) seeded.');
    }

    // Seed 7-Day Meal Plans
    const plans = [
      [1, 'Day 1 (Mon)', 'Breakfast', 'Power Oatmeal', 'Oatmeal with Chia & Blueberries', 350, 12, 55, 8, 'Cook 1 cup oats in almond milk. Top with chia seeds and fresh blueberries.'],
      [1, 'Day 1 (Mon)', 'Lunch', 'Chapati & Chicken Curry', '2 Chapatis + Grilled Chicken Curry & Cucumber', 510, 42, 48, 14, 'Serve 2 whole wheat chapatis with lean chicken curry and sliced cucumber.'],
      [1, 'Day 1 (Mon)', 'Dinner', 'Omega Salmon Plate', 'Pan-seared Salmon & Asparagus', 480, 38, 15, 24, 'Sear salmon in olive oil. Serve with asparagus.'],
      [1, 'Day 1 (Mon)', 'Snack', 'Protein Boost', 'Greek Yogurt & Almonds', 220, 18, 12, 10, 'Mix plain greek yogurt with raw almonds.'],
      [2, 'Day 2 (Tue)', 'Breakfast', 'Avocado Toast & Eggs', 'Whole Grain Toast, Poached Eggs & Avocado', 400, 18, 35, 20, 'Toast bread, mash avocado, add poached eggs.'],
      [2, 'Day 2 (Tue)', 'Lunch', 'Turkey Spinach Wrap', 'Sliced Turkey, Spinach & Hummus Wrap', 450, 35, 40, 14, 'Spread hummus on whole wheat tortilla, layer turkey and spinach.'],
      [2, 'Day 2 (Tue)', 'Dinner', 'Veggie Tofu Stir-Fry', 'Crispy Tofu & Brown Rice Stir-Fry', 460, 25, 58, 15, 'Sauté tofu with bell peppers. Serve over brown rice.'],
      [2, 'Day 2 (Tue)', 'Snack', 'Energy Fruit', 'Apple Slices with Peanut Butter', 200, 5, 25, 10, 'Slice apple and dip in peanut butter.'],
      [3, 'Day 3 (Wed)', 'Breakfast', 'Berry Smoothie Bowl', 'Protein Berry Smoothie Bowl', 330, 22, 48, 6, 'Blend frozen berries, spinach, and protein powder.'],
      [3, 'Day 3 (Wed)', 'Lunch', 'Mediterranean Tuna Salad', 'Tuna, Chickpea & Olive Salad', 480, 40, 35, 18, 'Combine tuna, chickpeas, cherry tomatoes, cucumbers.'],
      [3, 'Day 3 (Wed)', 'Dinner', 'Lean Beef & Sweet Potato', 'Grilled Lean Sirloin & Baked Sweet Potato', 550, 42, 45, 18, 'Grill sirloin steak. Pair with sweet potato.'],
      [3, 'Day 3 (Wed)', 'Snack', 'Cottage Cheese Delight', 'Cottage Cheese & Pineapple', 180, 20, 15, 3, 'Top cottage cheese with pineapple.'],
      [4, 'Day 4 (Thu)', 'Breakfast', 'Egg White Omelet', 'Spinach & Mushroom Egg White Omelet', 280, 28, 10, 12, 'Whisk egg whites with spinach and mushrooms.'],
      [4, 'Day 4 (Thu)', 'Lunch', 'Shrimp Quinoa Salad', 'Grilled Shrimp, Avocado & Quinoa Bowl', 470, 36, 42, 16, 'Sauté shrimp. Combine with quinoa and avocado.'],
      [4, 'Day 4 (Thu)', 'Dinner', 'Baked Cod & Veggies', 'Wild Cod Fillet & Zucchini Ribbons', 410, 38, 20, 14, 'Bake cod with lemon. Serve with zucchini.'],
      [4, 'Day 4 (Thu)', 'Snack', 'Trail Mix', 'Walnut & Dark Chocolate Trail Mix', 210, 6, 18, 14, 'Mix walnuts and dark chocolate.'],
      [5, 'Day 5 (Fri)', 'Breakfast', 'Chia Seed Pudding', 'Overnight Chia Pudding with Mango', 310, 10, 42, 11, 'Soak chia seeds in coconut milk. Top with mango.'],
      [5, 'Day 5 (Fri)', 'Lunch', 'Chicken Caesar Salad', 'Grilled Chicken & Kale Caesar Bowl', 490, 42, 18, 24, 'Toss kale, grilled chicken, parmesan, caesar dressing.'],
      [5, 'Day 5 (Fri)', 'Dinner', 'Turkey Meatballs & Zoodles', 'Lean Turkey Meatballs over Zoodles', 430, 40, 22, 18, 'Bake turkey meatballs, serve over zucchini noodles.'],
      [5, 'Day 5 (Fri)', 'Snack', 'Hard Boiled Eggs', '2 Hard Boiled Eggs', 140, 12, 1, 10, 'Boil 2 eggs, peel and serve.'],
      [6, 'Day 6 (Sat)', 'Breakfast', 'Protein Pancakes', 'Banana Oat Protein Pancakes', 380, 25, 50, 7, 'Blend oats, banana, egg, protein powder. Cook.'],
      [6, 'Day 6 (Sat)', 'Lunch', 'Lentil Soup', 'Hearty Lentil Soup with Crusty Bread', 440, 22, 65, 8, 'Simmer brown lentils with veggies. Serve with bread.'],
      [6, 'Day 6 (Sat)', 'Dinner', 'Steak Fajita Bowl', 'Flank Steak, Bell Peppers & Black Beans', 530, 44, 42, 18, 'Sauté steak with peppers. Serve over black beans.'],
      [6, 'Day 6 (Sat)', 'Snack', 'Edamame', 'Steamed Edamame in Pods', 160, 14, 12, 6, 'Steam edamame pods for 5 mins.'],
      [7, 'Day 7 (Sun)', 'Breakfast', 'Veggie Hash', 'Sweet Potato, Egg & Kale Hash', 360, 16, 40, 14, 'Dice sweet potato, sauté with kale and eggs.'],
      [7, 'Day 7 (Sun)', 'Lunch', 'Salmon Spring Rolls', 'Fresh Salmon & Cucumber Spring Rolls', 420, 28, 38, 16, 'Roll smoked salmon, cucumber, avocado in rice paper.'],
      [7, 'Day 7 (Sun)', 'Dinner', 'Roast Herb Chicken', 'Roasted Chicken Thighs & Veggies', 510, 42, 25, 24, 'Roast chicken thighs with rosemary and veggies.'],
      [7, 'Day 7 (Sun)', 'Snack', 'Dark Chocolate & Berries', '70% Dark Chocolate & Strawberries', 170, 3, 20, 10, 'Enjoy dark chocolate with fresh strawberries.']
    ];

    const [existingPlans] = await connection.query('SELECT COUNT(*) as count FROM meal_plans');
    if (existingPlans[0].count === 0) {
      await connection.query(
        'INSERT INTO meal_plans (day_number, day_name, meal_type, title, food_name, calories, protein_g, carbs_g, fat_g, recipe_instructions) VALUES ?',
        [plans]
      );
      console.log('✅ 7-Day Meal plans seeded.');
    }

    await connection.end();
    console.log('🎉 Seeding completed successfully!');
  } catch (err) {
    console.error('❌ Seeding error:', err.message);
  }
}

seed();
