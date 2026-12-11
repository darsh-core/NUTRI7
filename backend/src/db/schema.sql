-- Nutri7 Database Schema for MySQL

CREATE DATABASE IF NOT EXISTS nutri7_db;
USE nutri7_db;

-- Users Table
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  height_cm FLOAT DEFAULT 170,
  weight_kg FLOAT DEFAULT 70,
  calorie_target INT DEFAULT 2000,
  goal VARCHAR(50) DEFAULT 'Weight Maintenance',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Food Items Table (Reference Database)
CREATE TABLE IF NOT EXISTS food_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  brand VARCHAR(100) DEFAULT 'Generic',
  calories FLOAT NOT NULL,
  protein_g FLOAT NOT NULL DEFAULT 0,
  carbs_g FLOAT NOT NULL DEFAULT 0,
  fat_g FLOAT NOT NULL DEFAULT 0,
  serving_size FLOAT NOT NULL DEFAULT 100,
  serving_unit VARCHAR(50) NOT NULL DEFAULT 'g',
  category VARCHAR(50) DEFAULT 'General',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- User Logged Meals Table
CREATE TABLE IF NOT EXISTS meals (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  meal_type ENUM('Breakfast', 'Lunch', 'Dinner', 'Snack') NOT NULL,
  food_name VARCHAR(150) NOT NULL,
  calories FLOAT NOT NULL,
  protein_g FLOAT DEFAULT 0,
  carbs_g FLOAT DEFAULT 0,
  fat_g FLOAT DEFAULT 0,
  servings FLOAT DEFAULT 1.0,
  logged_at DATE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 7-Day Meal Plans Table
CREATE TABLE IF NOT EXISTS meal_plans (
  id INT AUTO_INCREMENT PRIMARY KEY,
  day_number INT NOT NULL, -- 1 to 7
  day_name VARCHAR(20) NOT NULL, -- Monday - Sunday / Day 1 - Day 7
  meal_type ENUM('Breakfast', 'Lunch', 'Dinner', 'Snack') NOT NULL,
  title VARCHAR(150) NOT NULL,
  food_name VARCHAR(150) NOT NULL,
  calories FLOAT NOT NULL,
  protein_g FLOAT DEFAULT 0,
  carbs_g FLOAT DEFAULT 0,
  fat_g FLOAT DEFAULT 0,
  recipe_instructions TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Water Tracking Logs
CREATE TABLE IF NOT EXISTS water_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  amount_ml INT NOT NULL,
  logged_at DATE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Weight Tracking Logs
CREATE TABLE IF NOT EXISTS weight_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  weight_kg FLOAT NOT NULL,
  logged_at DATE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
