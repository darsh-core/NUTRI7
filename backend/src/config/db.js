const mysql = require('mysql2/promise');
require('dotenv').config();

const poolConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306', 10),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'nutri7_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
};

let dbPool = null;
let isConnectedToMySQL = false;

// Comprehensive Local Food Reference Library (including Chapati / Roti, Rice, Dal, Paneer, Chicken, Eggs, etc.)
const inMemoryStore = {
  users: [],
  food_items: [
    // Breads & Indian Staples
    { id: 101, name: 'Whole Wheat Chapati / Roti', brand: 'Home / Traditional', calories: 290, protein_g: 9.5, carbs_g: 55, fat_g: 3.5, serving_size: 100, serving_unit: 'g', category: 'Indian Breads' },
    { id: 102, name: 'Multi-grain Roti', brand: 'Home / Traditional', calories: 275, protein_g: 11, carbs_g: 52, fat_g: 3, serving_size: 100, serving_unit: 'g', category: 'Indian Breads' },
    { id: 103, name: 'Plain Paratha', brand: 'Home / Traditional', calories: 340, protein_g: 8, carbs_g: 50, fat_g: 12, serving_size: 100, serving_unit: 'g', category: 'Indian Breads' },
    { id: 104, name: 'Aloo Paratha', brand: 'Home / Traditional', calories: 310, protein_g: 7, carbs_g: 52, fat_g: 9, serving_size: 100, serving_unit: 'g', category: 'Indian Breads' },
    { id: 105, name: 'Plain Naan', brand: 'Restaurant', calories: 315, protein_g: 9, carbs_g: 56, fat_g: 6, serving_size: 100, serving_unit: 'g', category: 'Indian Breads' },
    { id: 106, name: 'Idli (Steamed Rice Cake)', brand: 'South Indian', calories: 140, protein_g: 4.5, carbs_g: 28, fat_g: 0.8, serving_size: 100, serving_unit: 'g', category: 'Breakfast' },
    { id: 107, name: 'Plain Dosa', brand: 'South Indian', calories: 220, protein_g: 5, carbs_g: 38, fat_g: 6, serving_size: 100, serving_unit: 'g', category: 'Breakfast' },
    { id: 108, name: 'Masala Dosa', brand: 'South Indian', calories: 260, protein_g: 6, carbs_g: 42, fat_g: 8, serving_size: 100, serving_unit: 'g', category: 'Breakfast' },

    // Pulses, Lentils & Mains
    { id: 109, name: 'Yellow Dal Tadka', brand: 'Home / Cooked', calories: 130, protein_g: 7, carbs_g: 20, fat_g: 3, serving_size: 100, serving_unit: 'g', category: 'Lentils' },
    { id: 110, name: 'Dal Makhani', brand: 'Home / Cooked', calories: 175, protein_g: 6.5, carbs_g: 18, fat_g: 9, serving_size: 100, serving_unit: 'g', category: 'Lentils' },
    { id: 111, name: 'Paneer Butter Masala', brand: 'Home / Cooked', calories: 240, protein_g: 10, carbs_g: 8, fat_g: 19, serving_size: 100, serving_unit: 'g', category: 'Curry' },
    { id: 112, name: 'Fresh Cottage Cheese (Paneer)', brand: 'Dairy', calories: 265, protein_g: 18, carbs_g: 3, fat_g: 20, serving_size: 100, serving_unit: 'g', category: 'Dairy' },
    { id: 113, name: 'Chicken Curry', brand: 'Home / Cooked', calories: 185, protein_g: 22, carbs_g: 5, fat_g: 9, serving_size: 100, serving_unit: 'g', category: 'Curry' },
    { id: 114, name: 'Chicken Biryani', brand: 'Classic', calories: 210, protein_g: 14, carbs_g: 28, fat_g: 6, serving_size: 100, serving_unit: 'g', category: 'Rice Dishes' },

    // Grains, Eggs & Snacks
    { id: 1, name: 'Oatmeal with Berries', brand: 'Quaker', calories: 250, protein_g: 8, carbs_g: 45, fat_g: 4, serving_size: 100, serving_unit: 'g', category: 'Breakfast' },
    { id: 2, name: 'Grilled Chicken Breast', brand: 'Fresh', calories: 165, protein_g: 31, carbs_g: 0, fat_g: 3.6, serving_size: 100, serving_unit: 'g', category: 'Poultry' },
    { id: 3, name: 'Steamed White Rice', brand: 'Basmati', calories: 130, protein_g: 2.7, carbs_g: 28, fat_g: 0.3, serving_size: 100, serving_unit: 'g', category: 'Grains' },
    { id: 115, name: 'Steamed Brown Rice', brand: 'Whole Grain', calories: 112, protein_g: 2.6, carbs_g: 24, fat_g: 0.9, serving_size: 100, serving_unit: 'g', category: 'Grains' },
    { id: 4, name: 'Avocado Salad', brand: 'Homemade', calories: 160, protein_g: 2, carbs_g: 9, fat_g: 15, serving_size: 100, serving_unit: 'g', category: 'Salad' },
    { id: 5, name: 'Greek Yogurt', brand: 'Plain Low Fat', calories: 73, protein_g: 10, carbs_g: 3.8, fat_g: 1.9, serving_size: 100, serving_unit: 'g', category: 'Dairy' },
    { id: 6, name: 'Salmon Fillet', brand: 'Atlantic', calories: 208, protein_g: 20, carbs_g: 0, fat_g: 13, serving_size: 100, serving_unit: 'g', category: 'Fish' },
    { id: 7, name: 'Boiled Egg', brand: 'Whole Large', calories: 155, protein_g: 13, carbs_g: 1.1, fat_g: 11, serving_size: 100, serving_unit: 'g', category: 'Eggs' },
    { id: 8, name: 'Banana', brand: 'Fresh', calories: 89, protein_g: 1.1, carbs_g: 23, fat_g: 0.3, serving_size: 100, serving_unit: 'g', category: 'Fruit' },
  ],
  meals: [],
  meal_plans: [
    // Day 1
    { id: 1, day_number: 1, day_name: 'Day 1 (Mon)', meal_type: 'Breakfast', title: 'Power Oatmeal', food_name: 'Oatmeal with Chia & Blueberries', calories: 350, protein_g: 12, carbs_g: 55, fat_g: 8, recipe_instructions: 'Cook 1 cup oats in almond milk. Top with 1 tbsp chia seeds and fresh blueberries.' },
    { id: 2, day_number: 1, day_name: 'Day 1 (Mon)', meal_type: 'Lunch', title: 'Chapati & Chicken Curry', food_name: '2 Chapatis + Grilled Chicken Curry & Cucumber', calories: 510, protein_g: 42, carbs_g: 48, fat_g: 14, recipe_instructions: 'Serve 2 whole wheat chapatis with lean chicken curry and sliced cucumber salad.' },
    { id: 3, day_number: 1, day_name: 'Day 1 (Mon)', meal_type: 'Dinner', title: 'Omega Salmon Plate', food_name: 'Pan-seared Salmon & Asparagus', calories: 480, protein_g: 38, carbs_g: 15, fat_g: 24, recipe_instructions: 'Sear 150g salmon fillet in olive oil with garlic. Serve with grilled asparagus.' },
    { id: 4, day_number: 1, day_name: 'Day 1 (Mon)', meal_type: 'Snack', title: 'Protein Boost', food_name: 'Greek Yogurt & Almonds', calories: 220, protein_g: 18, carbs_g: 12, fat_g: 10, recipe_instructions: 'Mix 150g plain greek yogurt with a handful of raw almonds.' },
  ],
  water_logs: [],
  weight_logs: []
};

async function initDB() {
  try {
    dbPool = mysql.createPool(poolConfig);
    const connection = await dbPool.getConnection();
    console.log(`✅ Successfully connected to MySQL at ${poolConfig.host}:${poolConfig.port}/${poolConfig.database}`);
    connection.release();
    isConnectedToMySQL = true;
  } catch (err) {
    console.warn(`⚠️ MySQL connection notice: ${err.message}`);
    console.warn(`ℹ️ Operating in fallback storage mode for local development. Full MySQL scripts ready for production EC2.`);
    isConnectedToMySQL = false;
  }
}

initDB();

module.exports = {
  getPool: () => dbPool,
  isMySQLConnected: () => isConnectedToMySQL,
  inMemoryStore,
};
